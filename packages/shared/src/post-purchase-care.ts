/**
 * Prompt 10.3 — Chuyển sang chăm sóc sau mua.
 *
 * Nguyên tắc bắt buộc:
 * 1. Tạo bản nháp quy trình sau mua trên automation hiện có (`isActive = false`, chờ duyệt):
 *    - ORDER_CONFIRMATION (xác nhận đơn / lịch)
 *    - USAGE_GUIDE (hướng dẫn sử dụng / chăm sóc sau làm)
 *    - USAGE_REMINDER (nhắc lịch sử dụng / liệu trình)
 *    - REPURCHASE_TIMING (đề xuất thời điểm mua lại phù hợp)
 * 2. Dùng đúng loại tin, quyền liên hệ (consent/opt-out/eligibility) và nội dung đã duyệt (APPROVED template).
 * 3. Khi đơn hủy / hoàn (toàn phần hoặc một phần) hoặc có khiếu nại → điều chỉnh luồng tương ứng.
 * 4. NGHIÊM CẤM tự tạo ưu đãi, hoàn tiền tự động hoặc bật bán thêm (upsell/cross-sell).
 */

import type { CustomerIntentCode } from './customer-classification';
import type { MessagingCampaignType, MessagingProviderMode } from './messaging-eligibility';
import { detectComplaintSignal } from './quote-followup-workflow';
import type {
  StandardizedTransactionEvent,
  StandardizedTransactionItem,
} from './transaction-events';
import {
  reconstructCustomerOrdersFromEvents,
  type ReconstructedOrderPurchaseState,
} from './transaction-stop-followup';

export const POST_PURCHASE_SCENARIO_CODE = 'POST_PURCHASE_CARE' as const;

export const POST_PURCHASE_STAGES = [
  'ORDER_CONFIRMATION',
  'USAGE_GUIDE',
  'USAGE_REMINDER',
  'REPURCHASE_TIMING',
] as const;
export type PostPurchaseStage = (typeof POST_PURCHASE_STAGES)[number];

export const POST_PURCHASE_SAFETY_POLICY = {
  allowAutoCreatePromotion: false,
  allowAutoRefund: false,
  allowAutoUpsell: false,
  requiresApprovedContent: true,
  draftOnlyByDefault: true,
} as const;

export interface PostPurchaseStageMessageSpec {
  stage: PostPurchaseStage;
  labelVi: string;
  campaignType: MessagingCampaignType;
  messageCategory: 'TRANSACTIONAL_UTILITY' | 'CARE_GUIDE' | 'CARE_REMINDER' | 'REPURCHASE_CARE';
  preferredProviderModes: MessagingProviderMode[];
  requiresExplicitMarketingOptIn: boolean;
  defaultDelayMinutes: number;
  suspendOnPartialRefund: boolean;
  cancelOnCancelOrFullRefund: boolean;
  cancelOnComplaint: boolean;
}

export const POST_PURCHASE_STAGE_SPECS: Record<PostPurchaseStage, PostPurchaseStageMessageSpec> = {
  ORDER_CONFIRMATION: {
    stage: 'ORDER_CONFIRMATION',
    labelVi: 'Xác nhận đơn hàng / dịch vụ',
    campaignType: 'transactional',
    messageCategory: 'TRANSACTIONAL_UTILITY',
    preferredProviderModes: ['MESSENGER_UTILITY', 'ZBS_TEMPLATE', 'ZALO_OA_CONSULT'],
    requiresExplicitMarketingOptIn: false,
    defaultDelayMinutes: 5,
    suspendOnPartialRefund: false,
    cancelOnCancelOrFullRefund: true,
    cancelOnComplaint: true,
  },
  USAGE_GUIDE: {
    stage: 'USAGE_GUIDE',
    labelVi: 'Hướng dẫn sử dụng & chăm sóc sau mua',
    campaignType: 'automation',
    messageCategory: 'CARE_GUIDE',
    preferredProviderModes: ['MESSENGER_STANDARD', 'MESSENGER_UTILITY', 'ZALO_OA_CONSULT'],
    requiresExplicitMarketingOptIn: false,
    defaultDelayMinutes: 60,
    suspendOnPartialRefund: false,
    cancelOnCancelOrFullRefund: true,
    cancelOnComplaint: true,
  },
  USAGE_REMINDER: {
    stage: 'USAGE_REMINDER',
    labelVi: 'Nhắc lịch sử dụng / bảo dưỡng / gia hạn định kỳ',
    campaignType: 'automation',
    messageCategory: 'CARE_REMINDER',
    preferredProviderModes: ['MESSENGER_STANDARD', 'ZALO_OA_CONSULT', 'ZBS_TEMPLATE'],
    requiresExplicitMarketingOptIn: false,
    defaultDelayMinutes: 3 * 24 * 60,
    suspendOnPartialRefund: false,
    cancelOnCancelOrFullRefund: true,
    cancelOnComplaint: true,
  },
  REPURCHASE_TIMING: {
    stage: 'REPURCHASE_TIMING',
    labelVi: 'Đề xuất thời điểm mua lại phù hợp',
    campaignType: 'template',
    messageCategory: 'REPURCHASE_CARE',
    preferredProviderModes: ['ZBS_TEMPLATE', 'ZALO_OA_CONSULT', 'MESSENGER_STANDARD'],
    requiresExplicitMarketingOptIn: true,
    defaultDelayMinutes: 25 * 24 * 60,
    suspendOnPartialRefund: true,
    cancelOnCancelOrFullRefund: true,
    cancelOnComplaint: true,
  },
};

export interface PostPurchaseGuardrailInput {
  autoCreatePromotion?: boolean;
  autoIssueRefund?: boolean;
  enableUpsell?: boolean;
  autoActivate?: boolean;
  templateApprovalStatus?: string | null;
  templateBody?: string | null;
}

export interface PostPurchaseGuardrailResult {
  allowed: boolean;
  violations: Array<{
    code:
      | 'AUTO_PROMOTION_FORBIDDEN'
      | 'AUTO_REFUND_FORBIDDEN'
      | 'AUTO_UPSELL_FORBIDDEN'
      | 'AUTO_ACTIVATE_FORBIDDEN'
      | 'TEMPLATE_NOT_APPROVED'
      | 'PROHIBITED_DYNAMIC_OFFER_TEXT';
    message: string;
  }>;
}

const PROHIBITED_DYNAMIC_OFFER_RE =
  /(?:mã\s*giảm\s*giá\s*tự\s*động|tự\s*tạo\s*ưu\s*đãi|hoàn\s*tiền\s*ngay\s*\d+|giảm\s*thêm\s*\d+%|tặng\s*voucher\s*bất\s*ngờ|bán\s*kèm\s*nâng\s*cấp)/i;

/** Enforce strict Prompt 10.3 policy: no auto-promo, no auto-refund, no auto-upsell, approved templates only. */
export function validatePostPurchaseGuardrails(
  input: PostPurchaseGuardrailInput,
): PostPurchaseGuardrailResult {
  const violations: PostPurchaseGuardrailResult['violations'] = [];

  if (input.autoCreatePromotion === true) {
    violations.push({
      code: 'AUTO_PROMOTION_FORBIDDEN',
      message: 'Quy trình chăm sóc sau mua không được tự tạo ưu đãi hoặc mã giảm giá.',
    });
  }
  if (input.autoIssueRefund === true) {
    violations.push({
      code: 'AUTO_REFUND_FORBIDDEN',
      message: 'Quy trình chăm sóc sau mua không được tự phát hành hoàn tiền.',
    });
  }
  if (input.enableUpsell === true) {
    violations.push({
      code: 'AUTO_UPSELL_FORBIDDEN',
      message: 'Quy trình chăm sóc sau mua không được tự bật bán thêm / bán chéo.',
    });
  }
  if (input.autoActivate === true) {
    violations.push({
      code: 'AUTO_ACTIVATE_FORBIDDEN',
      message: 'Quy trình sau mua phải tạo ở dạng bản nháp chờ duyệt (isActive=false).',
    });
  }
  if (
    input.templateApprovalStatus !== undefined &&
    input.templateApprovalStatus !== null &&
    String(input.templateApprovalStatus).toUpperCase() !== 'APPROVED'
  ) {
    violations.push({
      code: 'TEMPLATE_NOT_APPROVED',
      message: `Chỉ được dùng mẫu nội dung đã duyệt (APPROVED); trạng thái hiện tại: ${input.templateApprovalStatus}.`,
    });
  }
  if (input.templateBody && PROHIBITED_DYNAMIC_OFFER_RE.test(input.templateBody)) {
    violations.push({
      code: 'PROHIBITED_DYNAMIC_OFFER_TEXT',
      message:
        'Nội dung chứa cụm từ tự tạo ưu đãi / hoàn tiền / bán thêm bị cấm theo chính sách 10.3.',
    });
  }

  return {
    allowed: violations.length === 0,
    violations,
  };
}

export interface PostPurchaseScheduleSlot {
  stage: PostPurchaseStage;
  scheduledAt: string;
  campaignType: MessagingCampaignType;
  messageCategory: PostPurchaseStageMessageSpec['messageCategory'];
  activeItems: StandardizedTransactionItem[];
}

export function computePostPurchaseSchedulePlan(input: {
  anchorIso: string;
  stages?: PostPurchaseStage[];
  items: StandardizedTransactionItem[];
  guideDelayMinutes?: number;
  reminderDelayDays?: number;
  repurchaseCycleDays?: number;
}): PostPurchaseScheduleSlot[] {
  const anchorMs = Date.parse(input.anchorIso);
  const safeAnchor = Number.isFinite(anchorMs) ? anchorMs : Date.now();
  const activeItems = (input.items ?? []).filter((it) => it.netQuantity > 0);
  const requested = input.stages?.length ? input.stages : [...POST_PURCHASE_STAGES];

  const guideMin = Math.max(5, Math.min(10080, Math.round(input.guideDelayMinutes ?? 60)));
  const reminderDays = Math.max(1, Math.min(90, Math.round(input.reminderDelayDays ?? 3)));
  const cycleDays = Math.max(3, Math.min(365, Math.round(input.repurchaseCycleDays ?? 25)));

  return requested.map((stage) => {
    const spec = POST_PURCHASE_STAGE_SPECS[stage];
    let delayMs = spec.defaultDelayMinutes * 60_000;
    if (stage === 'USAGE_GUIDE') delayMs = guideMin * 60_000;
    else if (stage === 'USAGE_REMINDER') delayMs = reminderDays * 86_400_000;
    else if (stage === 'REPURCHASE_TIMING') delayMs = cycleDays * 86_400_000;

    return {
      stage,
      scheduledAt: new Date(safeAnchor + delayMs).toISOString(),
      campaignType: spec.campaignType,
      messageCategory: spec.messageCategory,
      activeItems,
    };
  });
}

export type PostPurchaseAdjustmentAction =
  | 'PROCEED_NORMAL_CARE'
  | 'PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS'
  | 'CANCEL_CARE_ON_CANCEL_OR_REFUND'
  | 'CANCEL_CARE_AND_HANDOFF_COMPLAINT'
  | 'BLOCKED_NON_CUSTOMER_TRANSACTION';

export interface PostPurchaseAdjustmentDecision {
  action: PostPurchaseAdjustmentAction;
  reasonCode: string;
  reasonVi: string;
  allowedStages: PostPurchaseStage[];
  cancelledStages: PostPurchaseStage[];
  requiresStaffHandoff: boolean;
  activeItems: StandardizedTransactionItem[];
  orderState: ReconstructedOrderPurchaseState | null;
}

/**
 * Evaluate how post-purchase automation should react to transaction state + complaint signals:
 * - Platform billing -> BLOCKED_NON_CUSTOMER_TRANSACTION
 * - Complaint / humanTakeover -> CANCEL_CARE_AND_HANDOFF_COMPLAINT
 * - Order cancelled or full refund -> CANCEL_CARE_ON_CANCEL_OR_REFUND
 * - Partial refund -> PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS (keeps USAGE_GUIDE/REMINDER for remaining unreturned items only)
 * - Active customer commerce order -> PROCEED_NORMAL_CARE
 */
export function evaluatePostPurchaseAdjustment(input: {
  events: StandardizedTransactionEvent[];
  inboundMessages?: Array<{ text?: string | null; intent?: CustomerIntentCode | null }>;
  humanTakeover?: boolean;
  conversationStatus?: string | null;
}): PostPurchaseAdjustmentDecision {
  const { orders, ignoredPlatformBillingCount } = reconstructCustomerOrdersFromEvents(
    input.events ?? [],
  );

  if (orders.length === 0) {
    return {
      action: 'BLOCKED_NON_CUSTOMER_TRANSACTION',
      reasonCode:
        ignoredPlatformBillingCount > 0 ? 'IGNORED_PLATFORM_BILLING' : 'NO_CUSTOMER_ORDER',
      reasonVi:
        ignoredPlatformBillingCount > 0
          ? 'Giao dịch thanh toán gói/credit Aibeego không kích hoạt chăm sóc sau mua của khách.'
          : 'Không tìm thấy đơn hàng khách doanh nghiệp hợp lệ.',
      allowedStages: [],
      cancelledStages: [...POST_PURCHASE_STAGES],
      requiresStaffHandoff: false,
      activeItems: [],
      orderState: null,
    };
  }

  const orderState = orders[0]!;
  const complaint = detectComplaintSignal(input.inboundMessages ?? []);
  if (complaint.isComplaint) {
    return {
      action: 'CANCEL_CARE_AND_HANDOFF_COMPLAINT',
      reasonCode: 'COMPLAINT_DETECTED',
      reasonVi: `Phát hiện khiếu nại ("${complaint.matchedExcerpt ?? ''}") — hủy tin chăm sóc tự động và chuyển nhân viên xử lý.`,
      allowedStages: [],
      cancelledStages: [...POST_PURCHASE_STAGES],
      requiresStaffHandoff: true,
      activeItems: [],
      orderState,
    };
  }

  if (orderState.isCancelled || orderState.isFullyRefunded) {
    return {
      action: 'CANCEL_CARE_ON_CANCEL_OR_REFUND',
      reasonCode: orderState.isCancelled ? 'ORDER_CANCELLED' : 'ORDER_FULLY_REFUNDED',
      reasonVi: orderState.isCancelled
        ? `Đơn ${orderState.entityCode ?? orderState.entityId} đã hủy — dừng toàn bộ nhắc sử dụng và đề xuất mua lại.`
        : `Đơn ${orderState.entityCode ?? orderState.entityId} đã hoàn tiền toàn phần — dừng toàn bộ chuỗi chăm sóc sau mua.`,
      allowedStages: [],
      cancelledStages: [...POST_PURCHASE_STAGES],
      requiresStaffHandoff: false,
      activeItems: [],
      orderState,
    };
  }

  const hasPartialRefund = input.events.some(
    (e) => e.domain === 'CUSTOMER_COMMERCE' && e.eventType === 'PAYMENT_REFUNDED',
  );
  const remainingItems = orderState.items.filter((it) => it.netQuantity > 0);
  const hasReturnedQty = orderState.items.some((it) => it.returnedQty > 0);

  if (hasPartialRefund || hasReturnedQty) {
    const allowed: PostPurchaseStage[] =
      remainingItems.length > 0 ? ['ORDER_CONFIRMATION', 'USAGE_GUIDE', 'USAGE_REMINDER'] : [];
    const cancelled: PostPurchaseStage[] =
      remainingItems.length > 0 ? ['REPURCHASE_TIMING'] : [...POST_PURCHASE_STAGES];
    return {
      action:
        remainingItems.length > 0
          ? 'PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS'
          : 'CANCEL_CARE_ON_CANCEL_OR_REFUND',
      reasonCode: remainingItems.length > 0 ? 'PARTIAL_REFUND_OR_RETURN' : 'ALL_ITEMS_RETURNED',
      reasonVi:
        remainingItems.length > 0
          ? `Đơn ${orderState.entityCode ?? orderState.entityId} có hoàn/trả một phần — tạm dừng đề xuất mua lại và chỉ giữ hướng dẫn cho ${remainingItems.length} sản phẩm còn lại.`
          : `Toàn bộ sản phẩm đơn ${orderState.entityCode ?? orderState.entityId} đã trả — dừng chuỗi chăm sóc sau mua.`,
      allowedStages: allowed,
      cancelledStages: cancelled,
      requiresStaffHandoff: true,
      activeItems: remainingItems,
      orderState,
    };
  }

  if (input.humanTakeover || input.conversationStatus === 'NEEDS_STAFF') {
    return {
      action: 'CANCEL_CARE_AND_HANDOFF_COMPLAINT',
      reasonCode: 'HUMAN_TAKEOVER_ACTIVE',
      reasonVi:
        'Hội thoại đang do nhân viên trực tiếp tiếp quản — tạm dừng kịch bản sau mua tự động.',
      allowedStages: [],
      cancelledStages: [...POST_PURCHASE_STAGES],
      requiresStaffHandoff: true,
      activeItems: remainingItems,
      orderState,
    };
  }

  return {
    action: 'PROCEED_NORMAL_CARE',
    reasonCode: 'CUSTOMER_COMMERCE_ELIGIBLE',
    reasonVi: `Đủ điều kiện chuẩn bị bản nháp chăm sóc sau mua cho đơn ${orderState.entityCode ?? orderState.entityId}.`,
    allowedStages: [...POST_PURCHASE_STAGES],
    cancelledStages: [],
    requiresStaffHandoff: false,
    activeItems: remainingItems,
    orderState,
  };
}
