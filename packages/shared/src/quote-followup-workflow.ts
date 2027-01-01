/**
 * Prompt 7.1 — Định nghĩa kịch bản "hỏi giá rồi im" (Price-Quoted No-Reply Follow-Up).
 *
 * Nguyên tắc bắt buộc:
 * - Tận dụng workflow hiện có (`AutomationFlow` với `triggerType = NO_REPLY`).
 * - Mặc định chuẩn bị bản nháp chờ duyệt (`isActive = false`, `executionMode = 'DRAFT_FOR_APPROVAL'`).
 * - Không tự bật cho toàn bộ khách cũ (`backfillExistingCustomers = false`).
 * - Thời gian chờ, người phụ trách, kênh gửi và giới hạn liên hệ đều cấu hình được.
 * - Kiểm tra đủ 5 điều kiện dừng: khách phản hồi, mua, từ chối nhận tin, khiếu nại, người thật tiếp quản.
 */

import type {
  CurrentOpportunityState,
  CustomerIntentCode,
  PurchaseHistoryState,
  ReachabilityState,
} from './customer-classification';
import { analyzeVietnameseCustomerMessage } from './customer-classification-signals';

export const QUOTE_FOLLOWUP_SCENARIO_CODE = 'PRICE_QUOTED_NO_REPLY' as const;

export const QUOTE_FOLLOWUP_EXECUTION_MODES = [
  'DRAFT_FOR_APPROVAL',
  'AUTO_SEND_WHEN_ELIGIBLE',
  'CREATE_STAFF_TASK',
] as const;

export type QuoteFollowUpExecutionMode = (typeof QUOTE_FOLLOWUP_EXECUTION_MODES)[number];

export const QUOTE_FOLLOWUP_ASSIGNEE_POLICIES = [
  'LEAD_OWNER',
  'CONVERSATION_STAFF',
  'SPECIFIC_EMPLOYEE',
  'ROUND_ROBIN',
  'NONE',
] as const;

export type QuoteFollowUpAssigneePolicy = (typeof QUOTE_FOLLOWUP_ASSIGNEE_POLICIES)[number];

export const QUOTE_FOLLOWUP_CHANNEL_MODES = [
  'PREFERRED_OR_LAST_CHANNEL',
  'LAST_INTERACTED_CHANNEL',
  'STAFF_TASK_ONLY',
] as const;

export type QuoteFollowUpChannelMode = (typeof QUOTE_FOLLOWUP_CHANNEL_MODES)[number];

export const QUOTE_FOLLOWUP_STOP_REASONS = [
  'CUSTOMER_REPLIED',
  'CUSTOMER_PURCHASED',
  'CUSTOMER_OPTED_OUT',
  'CUSTOMER_COMPLAINT',
  'HUMAN_TAKEOVER',
] as const;

export type QuoteFollowUpStopReason = (typeof QUOTE_FOLLOWUP_STOP_REASONS)[number];

export interface QuoteFollowUpStopConditionSpec {
  code: QuoteFollowUpStopReason;
  labelVi: string;
  description: string;
  cancelsPendingTasks: boolean;
}

export const QUOTE_FOLLOWUP_STOP_CONDITION_SPECS: Record<
  QuoteFollowUpStopReason,
  QuoteFollowUpStopConditionSpec
> = {
  CUSTOMER_REPLIED: {
    code: 'CUSTOMER_REPLIED',
    labelVi: 'Khách đã phản hồi',
    description: 'Có tin nhắn inbound từ khách hàng phát sinh tại hoặc sau thời điểm gửi báo giá.',
    cancelsPendingTasks: true,
  },
  CUSTOMER_PURCHASED: {
    code: 'CUSTOMER_PURCHASED',
    labelVi: 'Khách đã mua hoặc đặt lịch/thanh toán',
    description:
      'Ghi nhận đơn hàng đã thanh toán/hoàn tất (hoặc đặt lịch hẹn nếu cấu hình dừng theo lịch hẹn) sau báo giá.',
    cancelsPendingTasks: true,
  },
  CUSTOMER_OPTED_OUT: {
    code: 'CUSTOMER_OPTED_OUT',
    labelVi: 'Khách từ chối nhận tin / bị chặn liên hệ',
    description:
      'Khách hàng opted-out, nằm trong danh sách chặn/suppression hoặc thể hiện rõ ý định từ chối.',
    cancelsPendingTasks: true,
  },
  CUSTOMER_COMPLAINT: {
    code: 'CUSTOMER_COMPLAINT',
    labelVi: 'Khách có khiếu nại hoặc vấn đề hỗ trợ',
    description:
      'Phát hiện dấu hiệu khiếu nại/bức xúc/yêu cầu hoàn tiền — dừng nhắc bán tự động để nhân viên xử lý.',
    cancelsPendingTasks: true,
  },
  HUMAN_TAKEOVER: {
    code: 'HUMAN_TAKEOVER',
    labelVi: 'Nhân viên thật đã tiếp quản',
    description:
      'Hội thoại bật humanTakeover=true, trạng thái NEEDS_STAFF, hoặc nhân viên thật đã nhắn trực tiếp sau báo giá.',
    cancelsPendingTasks: true,
  },
};

export interface QuoteFollowUpContactLimits {
  /** Số lần tối đa được nhắc cho cùng 1 sự kiện báo giá (mặc định 2, tối đa 5) */
  maxAttemptsPerQuote: number;
  /** Số lần tối đa được nhắc cho cùng 1 khách trong khoảng thời gian trượt */
  maxAttemptsPerCustomerWindow: number;
  /** Cửa sổ thời gian trượt (giờ) cho giới hạn theo khách */
  windowHours: number;
  /** Thời gian nghỉ tối thiểu giữa 2 lần liên hệ (phút) */
  cooldownMinutes: number;
  /** Giới hạn gửi/ngày trên flow */
  maxSendsPerDay: number;
}

export interface QuoteFollowUpScenarioConfig {
  scenario: typeof QUOTE_FOLLOWUP_SCENARIO_CODE;
  /** Thời gian chờ sau báo giá trước khi kích hoạt (phút, cấu hình được) */
  waitMinutes: number;
  /** Mặc định chuẩn bị bản nháp chờ duyệt */
  executionMode: QuoteFollowUpExecutionMode;
  requireApproval: boolean;
  /** Điều kiện chưa phản hồi / chưa mua / dừng khi đã đặt lịch */
  requireNoReplySinceQuote: boolean;
  requireNoPurchaseSinceQuote: boolean;
  stopOnAppointmentBooked: boolean;
  purchaseStopScope: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
  /** Người phụ trách */
  assigneePolicy: QuoteFollowUpAssigneePolicy;
  assigneeEmployeeId: string | null;
  /** Kênh ưu tiên và phương án dự phòng khi kênh bị chặn/quá cửa sổ */
  channelMode: QuoteFollowUpChannelMode;
  preferredChannel: 'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS' | null;
  fallbackToStaffTask: boolean;
  /** Giới hạn liên hệ */
  contactLimits: QuoteFollowUpContactLimits;
  /** Giờ yên tĩnh (HH:mm) */
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  /** Tuyệt đối không tự bật cho toàn bộ khách cũ */
  backfillExistingCustomers: false;
  /** Bật hủy tác vụ đang chờ khi điều kiện dừng xảy ra */
  cancelPendingOnStop: boolean;
}

export const DEFAULT_QUOTE_FOLLOWUP_CONFIG: QuoteFollowUpScenarioConfig = {
  scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
  waitMinutes: 120,
  executionMode: 'DRAFT_FOR_APPROVAL',
  requireApproval: true,
  requireNoReplySinceQuote: true,
  requireNoPurchaseSinceQuote: true,
  stopOnAppointmentBooked: true,
  purchaseStopScope: 'MATCHING_PRODUCT_OR_UNKNOWN',
  assigneePolicy: 'LEAD_OWNER',
  assigneeEmployeeId: null,
  channelMode: 'PREFERRED_OR_LAST_CHANNEL',
  preferredChannel: 'ZALO',
  fallbackToStaffTask: true,
  contactLimits: {
    maxAttemptsPerQuote: 2,
    maxAttemptsPerCustomerWindow: 3,
    windowHours: 72,
    cooldownMinutes: 1440,
    maxSendsPerDay: 50,
  },
  quietHoursStart: '21:30',
  quietHoursEnd: '08:00',
  backfillExistingCustomers: false,
  cancelPendingOnStop: true,
};

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function cleanHhmm(value: unknown, fallback: string | null): string | null {
  if (value === null || value === '') return null;
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return HHMM_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Chuẩn hóa cấu hình kịch bản hỏi giá từ dữ liệu đầu vào bất kỳ.
 */
export function normalizeQuoteFollowUpConfig(
  raw?: Partial<QuoteFollowUpScenarioConfig> | Record<string, unknown> | null,
): QuoteFollowUpScenarioConfig {
  const input = (raw ?? {}) as Record<string, unknown>;
  const rawLimits =
    input.contactLimits && typeof input.contactLimits === 'object'
      ? (input.contactLimits as Record<string, unknown>)
      : {};

  const executionMode = QUOTE_FOLLOWUP_EXECUTION_MODES.includes(
    input.executionMode as QuoteFollowUpExecutionMode,
  )
    ? (input.executionMode as QuoteFollowUpExecutionMode)
    : DEFAULT_QUOTE_FOLLOWUP_CONFIG.executionMode;

  const assigneePolicy = QUOTE_FOLLOWUP_ASSIGNEE_POLICIES.includes(
    input.assigneePolicy as QuoteFollowUpAssigneePolicy,
  )
    ? (input.assigneePolicy as QuoteFollowUpAssigneePolicy)
    : DEFAULT_QUOTE_FOLLOWUP_CONFIG.assigneePolicy;

  const channelMode = QUOTE_FOLLOWUP_CHANNEL_MODES.includes(
    input.channelMode as QuoteFollowUpChannelMode,
  )
    ? (input.channelMode as QuoteFollowUpChannelMode)
    : DEFAULT_QUOTE_FOLLOWUP_CONFIG.channelMode;

  const allowedChannels = ['ZALO', 'MESSENGER', 'EMAIL', 'SMS'] as const;
  const rawChannel =
    typeof input.preferredChannel === 'string' ? input.preferredChannel.toUpperCase() : null;
  const preferredChannel =
    input.preferredChannel === null
      ? null
      : allowedChannels.includes(rawChannel as (typeof allowedChannels)[number])
        ? (rawChannel as (typeof allowedChannels)[number])
        : DEFAULT_QUOTE_FOLLOWUP_CONFIG.preferredChannel;

  return {
    scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
    waitMinutes: clampInt(input.waitMinutes, DEFAULT_QUOTE_FOLLOWUP_CONFIG.waitMinutes, 1, 43200),
    executionMode,
    requireApproval:
      executionMode === 'DRAFT_FOR_APPROVAL'
        ? true
        : typeof input.requireApproval === 'boolean'
          ? input.requireApproval
          : true,
    requireNoReplySinceQuote:
      typeof input.requireNoReplySinceQuote === 'boolean' ? input.requireNoReplySinceQuote : true,
    requireNoPurchaseSinceQuote:
      typeof input.requireNoPurchaseSinceQuote === 'boolean'
        ? input.requireNoPurchaseSinceQuote
        : true,
    stopOnAppointmentBooked:
      typeof input.stopOnAppointmentBooked === 'boolean' ? input.stopOnAppointmentBooked : true,
    purchaseStopScope:
      input.purchaseStopScope === 'ANY_PURCHASE_AFTER_QUOTE'
        ? 'ANY_PURCHASE_AFTER_QUOTE'
        : 'MATCHING_PRODUCT_OR_UNKNOWN',
    assigneePolicy,
    assigneeEmployeeId:
      typeof input.assigneeEmployeeId === 'string' && input.assigneeEmployeeId.trim()
        ? input.assigneeEmployeeId.trim()
        : null,
    channelMode,
    preferredChannel,
    fallbackToStaffTask:
      typeof input.fallbackToStaffTask === 'boolean' ? input.fallbackToStaffTask : true,
    contactLimits: {
      maxAttemptsPerQuote: clampInt(
        rawLimits.maxAttemptsPerQuote,
        DEFAULT_QUOTE_FOLLOWUP_CONFIG.contactLimits.maxAttemptsPerQuote,
        1,
        5,
      ),
      maxAttemptsPerCustomerWindow: clampInt(
        rawLimits.maxAttemptsPerCustomerWindow,
        DEFAULT_QUOTE_FOLLOWUP_CONFIG.contactLimits.maxAttemptsPerCustomerWindow,
        1,
        10,
      ),
      windowHours: clampInt(
        rawLimits.windowHours,
        DEFAULT_QUOTE_FOLLOWUP_CONFIG.contactLimits.windowHours,
        1,
        720,
      ),
      cooldownMinutes: clampInt(
        rawLimits.cooldownMinutes,
        DEFAULT_QUOTE_FOLLOWUP_CONFIG.contactLimits.cooldownMinutes,
        15,
        43200,
      ),
      maxSendsPerDay: clampInt(
        rawLimits.maxSendsPerDay,
        DEFAULT_QUOTE_FOLLOWUP_CONFIG.contactLimits.maxSendsPerDay,
        1,
        500,
      ),
    },
    quietHoursStart: cleanHhmm(
      input.quietHoursStart,
      DEFAULT_QUOTE_FOLLOWUP_CONFIG.quietHoursStart,
    ),
    quietHoursEnd: cleanHhmm(input.quietHoursEnd, DEFAULT_QUOTE_FOLLOWUP_CONFIG.quietHoursEnd),
    // Bắt buộc false: không tự bật cho toàn bộ khách cũ
    backfillExistingCustomers: false,
    cancelPendingOnStop:
      typeof input.cancelPendingOnStop === 'boolean' ? input.cancelPendingOnStop : true,
  };
}

export const COMPLAINT_SIGNAL_RE =
  /(?:khiếu\s*nại|phản\s*ánh|bóc\s*phốt|lừa\s*đảo|đòi\s*(?:lại\s*)?tiền|hoàn\s*tiền|làm\s*ăn\s*(?:kiểu\s*gì|tệ|gian\s*dối)|thái\s*độ\s*(?:kém|tệ)|dị\s*ứng|bị\s*(?:hỏng|sưng|viêm|kích\s*ứng)|tệ\s*quá|quá\s*tệ|bực\s*mình|thất\s*vọng|gọi\s*(?:quản\s*lý|sếp)|không\s*chịu\s*trách\s*nhiệm)/i;

/** Phát hiện dấu hiệu khiếu nại/hỗ trợ khẩn từ nội dung hội thoại hoặc intent. */
export function detectComplaintSignal(
  messages: Array<{ text?: string | null; intent?: CustomerIntentCode | null }>,
): { isComplaint: boolean; matchedExcerpt: string | null } {
  for (const item of messages) {
    if (item.intent === 'COMPLAINT_OR_SUPPORT') {
      return { isComplaint: true, matchedExcerpt: item.text ?? 'COMPLAINT_OR_SUPPORT' };
    }
    const text = (item.text ?? '').trim();
    if (text && COMPLAINT_SIGNAL_RE.test(text)) {
      return { isComplaint: true, matchedExcerpt: text.slice(0, 180) };
    }
  }
  return { isComplaint: false, matchedExcerpt: null };
}

export interface QuoteEventFact {
  quoteId: string;
  conversationId?: string | null;
  quoteMessageId?: string | null;
  productRef?: string | null;
  quotedAmount?: number | null;
  quotedAt: string;
  channel?: string | null;
}

export interface QuoteFollowUpCustomerFacts {
  leadOwnerEmployeeId?: string | null;
  conversationStaffEmployeeId?: string | null;
  lastInboundAt?: string | null;
  inboundMessagesSinceQuote?: Array<{
    id?: string;
    text?: string | null;
    occurredAt: string;
    intent?: CustomerIntentCode | null;
    isDecline?: boolean;
  }>;
  hasPurchaseSinceQuote?: boolean;
  purchasedProductRefs?: string[];
  hasAppointmentBookedSinceQuote?: boolean;
  purchaseHistoryState?: PurchaseHistoryState;
  currentOpportunityState?: CurrentOpportunityState;
  intents?: CustomerIntentCode[];
  reachabilityState?: ReachabilityState;
  optedOut?: boolean;
  isBlocked?: boolean;
  eligibleChannels?: Array<'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS'>;
  lastInteractedChannel?: 'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS' | null;
  humanTakeover?: boolean;
  conversationStatus?: string | null;
  staffRepliedAfterQuoteAt?: string | null;
  attemptsForQuote?: number;
  attemptsInWindow?: number;
  sendsToday?: number;
  lastAttemptAt?: string | null;
}

export interface QuoteFollowUpReadinessResult {
  scenario: typeof QUOTE_FOLLOWUP_SCENARIO_CODE;
  decision:
    | 'READY_DRAFT'
    | 'READY_SEND'
    | 'CREATE_STAFF_TASK'
    | 'DEFER_WAIT'
    | 'DEFER_QUIET_HOURS'
    | 'STOP'
    | 'SKIP_LIMIT';
  eligibleToAct: boolean;
  stopReasons: QuoteFollowUpStopReason[];
  limitReason:
    | 'MAX_ATTEMPTS_PER_QUOTE'
    | 'MAX_ATTEMPTS_PER_WINDOW'
    | 'COOLDOWN_ACTIVE'
    | 'DAILY_LIMIT_REACHED'
    | null;
  recommendedAction:
    'PREPARE_DRAFT' | 'SEND_CHANNEL' | 'ASSIGN_STAFF_TASK' | 'CANCEL_PENDING' | 'WAIT' | 'NONE';
  resolvedChannel: 'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS' | null;
  resolvedAssigneeEmployeeId: string | null;
  nextEligibleAt: string | null;
  evidence: {
    quoteId: string;
    quotedAt: string;
    waitUntilAt: string;
    evaluatedAt: string;
    matchedDetails: string[];
  };
}

function isInQuietHoursWindow(now: Date, start: string | null, end: string | null): boolean {
  if (!start || !end) return false;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (start <= end) return hhmm >= start && hhmm < end;
  return hhmm >= start || hhmm < end;
}

function resolveAssignee(
  config: QuoteFollowUpScenarioConfig,
  facts: QuoteFollowUpCustomerFacts,
): string | null {
  if (config.assigneePolicy === 'NONE') return null;
  if (config.assigneePolicy === 'SPECIFIC_EMPLOYEE') {
    return config.assigneeEmployeeId ?? facts.leadOwnerEmployeeId ?? null;
  }
  if (config.assigneePolicy === 'CONVERSATION_STAFF') {
    return (
      facts.conversationStaffEmployeeId ??
      facts.leadOwnerEmployeeId ??
      config.assigneeEmployeeId ??
      null
    );
  }
  if (config.assigneePolicy === 'LEAD_OWNER') {
    return (
      facts.leadOwnerEmployeeId ??
      facts.conversationStaffEmployeeId ??
      config.assigneeEmployeeId ??
      null
    );
  }
  return (
    facts.leadOwnerEmployeeId ??
    facts.conversationStaffEmployeeId ??
    config.assigneeEmployeeId ??
    null
  );
}

function resolveChannel(
  config: QuoteFollowUpScenarioConfig,
  facts: QuoteFollowUpCustomerFacts,
): 'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS' | null {
  if (config.channelMode === 'STAFF_TASK_ONLY') return null;
  const eligible = facts.eligibleChannels ?? [];

  if (config.channelMode === 'LAST_INTERACTED_CHANNEL') {
    if (facts.lastInteractedChannel && eligible.includes(facts.lastInteractedChannel)) {
      return facts.lastInteractedChannel;
    }
    if (config.preferredChannel && eligible.includes(config.preferredChannel)) {
      return config.preferredChannel;
    }
    return eligible[0] ?? null;
  }

  if (config.preferredChannel && eligible.includes(config.preferredChannel)) {
    return config.preferredChannel;
  }
  if (facts.lastInteractedChannel && eligible.includes(facts.lastInteractedChannel)) {
    return facts.lastInteractedChannel;
  }
  return eligible[0] ?? null;
}

/**
 * Đánh giá toàn bộ điều kiện chạy / dừng / giới hạn / bản nháp của kịch bản "hỏi giá rồi im".
 */
export function evaluateQuoteFollowUpReadiness(params: {
  config: QuoteFollowUpScenarioConfig;
  quote: QuoteEventFact;
  facts: QuoteFollowUpCustomerFacts;
  now?: string | Date;
}): QuoteFollowUpReadinessResult {
  const { config, quote, facts } = params;
  const nowDate =
    params.now instanceof Date ? params.now : params.now ? new Date(params.now) : new Date();
  const nowMs = nowDate.getTime();
  const quotedMs = Date.parse(quote.quotedAt);
  const waitUntilMs = quotedMs + config.waitMinutes * 60_000;
  const matchedDetails: string[] = [];
  const stopReasons: QuoteFollowUpStopReason[] = [];

  // 1. Điều kiện dừng: Người thật tiếp quản
  const staffRepliedAfterQuote =
    Boolean(facts.staffRepliedAfterQuoteAt) &&
    Date.parse(facts.staffRepliedAfterQuoteAt!) >= quotedMs;
  if (
    facts.humanTakeover === true ||
    facts.conversationStatus === 'NEEDS_STAFF' ||
    staffRepliedAfterQuote
  ) {
    stopReasons.push('HUMAN_TAKEOVER');
    matchedDetails.push(
      facts.humanTakeover
        ? 'Hội thoại đang bật humanTakeover=true'
        : staffRepliedAfterQuote
          ? `Nhân viên đã phản hồi trực tiếp lúc ${facts.staffRepliedAfterQuoteAt}`
          : `Trạng thái hội thoại=${facts.conversationStatus}`,
    );
  }

  // 2. Điều kiện dừng: Khiếu nại (kiểm tra trước để chặn ngay nhắc bán hàng)
  const inboundAfterQuote = (facts.inboundMessagesSinceQuote ?? []).filter(
    (m) => Date.parse(m.occurredAt) >= quotedMs,
  );
  const complaint = detectComplaintSignal([
    ...inboundAfterQuote.map((m) => ({ text: m.text, intent: m.intent })),
    ...(facts.intents?.includes('COMPLAINT_OR_SUPPORT')
      ? [{ intent: 'COMPLAINT_OR_SUPPORT' as CustomerIntentCode }]
      : []),
  ]);
  if (complaint.isComplaint) {
    stopReasons.push('CUSTOMER_COMPLAINT');
    matchedDetails.push(`Phát hiện tín hiệu khiếu nại: ${complaint.matchedExcerpt}`);
  }

  // 3. Điều kiện dừng: Từ chối nhận tin / suppression / declined
  const declinedMsg = inboundAfterQuote.find((m) => m.isDecline || m.intent === 'DECLINED');
  if (
    facts.optedOut === true ||
    facts.isBlocked === true ||
    facts.reachabilityState === 'OPTED_OUT_OR_SUPPRESSED' ||
    Boolean(declinedMsg)
  ) {
    stopReasons.push('CUSTOMER_OPTED_OUT');
    matchedDetails.push(
      declinedMsg
        ? 'Khách đã từ chối nhận tin / từ chối dịch vụ sau báo giá'
        : 'Khách thuộc trạng thái opted-out / blocked / suppressed',
    );
  }

  // 4. Điều kiện dừng: Khách đã phản hồi sau báo giá
  const hasInboundByTimestamp =
    Boolean(facts.lastInboundAt) && Date.parse(facts.lastInboundAt!) > quotedMs;
  const hasInboundList = inboundAfterQuote.length > 0;
  if (config.requireNoReplySinceQuote && (hasInboundByTimestamp || hasInboundList)) {
    stopReasons.push('CUSTOMER_REPLIED');
    matchedDetails.push(
      `Khách có tin nhắn phản hồi sau mốc báo giá (${facts.lastInboundAt ?? inboundAfterQuote[0]?.occurredAt})`,
    );
  }

  // 5. Điều kiện dừng: Khách đã mua (hoặc đặt lịch nếu cấu hình)
  const quoteProduct = quote.productRef?.trim().toLowerCase() ?? null;
  const boughtRefs = (facts.purchasedProductRefs ?? []).map((p) => p.trim().toLowerCase());
  const purchaseMatchesQuote = !facts.hasPurchaseSinceQuote
    ? false
    : config.purchaseStopScope === 'ANY_PURCHASE_AFTER_QUOTE' ||
      !quoteProduct ||
      boughtRefs.length === 0 ||
      boughtRefs.includes(quoteProduct);

  const stoppedByBooking =
    config.stopOnAppointmentBooked && Boolean(facts.hasAppointmentBookedSinceQuote);

  if (config.requireNoPurchaseSinceQuote && (purchaseMatchesQuote || stoppedByBooking)) {
    stopReasons.push('CUSTOMER_PURCHASED');
    matchedDetails.push(
      stoppedByBooking
        ? 'Khách đã đặt lịch hẹn sau khi nhận báo giá'
        : quoteProduct && boughtRefs.length > 0
          ? `Khách đã mua sản phẩm khớp báo giá (${quoteProduct})`
          : 'Ghi nhận giao dịch mua/thanh toán sau báo giá',
    );
  }

  const resolvedAssigneeEmployeeId = resolveAssignee(config, facts);
  const resolvedChannel = resolveChannel(config, facts);

  if (stopReasons.length > 0) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'STOP',
      eligibleToAct: false,
      stopReasons,
      limitReason: null,
      recommendedAction: config.cancelPendingOnStop ? 'CANCEL_PENDING' : 'NONE',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails,
      },
    };
  }

  // 6. Kiểm tra thời gian chờ cấu hình được
  if (nowMs < waitUntilMs) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'DEFER_WAIT',
      eligibleToAct: false,
      stopReasons: [],
      limitReason: null,
      recommendedAction: 'WAIT',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: new Date(waitUntilMs).toISOString(),
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [`Chưa hết thời gian chờ ${config.waitMinutes} phút sau báo giá`],
      },
    };
  }

  // 7. Kiểm tra giới hạn liên hệ
  if ((facts.attemptsForQuote ?? 0) >= config.contactLimits.maxAttemptsPerQuote) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'SKIP_LIMIT',
      eligibleToAct: false,
      stopReasons: [],
      limitReason: 'MAX_ATTEMPTS_PER_QUOTE',
      recommendedAction: 'NONE',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [
          `Đạt giới hạn ${config.contactLimits.maxAttemptsPerQuote} lần nhắc cho báo giá này`,
        ],
      },
    };
  }

  if ((facts.attemptsInWindow ?? 0) >= config.contactLimits.maxAttemptsPerCustomerWindow) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'SKIP_LIMIT',
      eligibleToAct: false,
      stopReasons: [],
      limitReason: 'MAX_ATTEMPTS_PER_WINDOW',
      recommendedAction: 'NONE',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [
          `Đạt giới hạn ${config.contactLimits.maxAttemptsPerCustomerWindow} lần/${config.contactLimits.windowHours}h của khách hàng`,
        ],
      },
    };
  }

  if ((facts.sendsToday ?? 0) >= config.contactLimits.maxSendsPerDay) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'SKIP_LIMIT',
      eligibleToAct: false,
      stopReasons: [],
      limitReason: 'DAILY_LIMIT_REACHED',
      recommendedAction: 'NONE',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [`Đạt giới hạn ${config.contactLimits.maxSendsPerDay} lượt gửi/ngày`],
      },
    };
  }

  if (facts.lastAttemptAt) {
    const cooldownUntilMs =
      Date.parse(facts.lastAttemptAt) + config.contactLimits.cooldownMinutes * 60_000;
    if (nowMs < cooldownUntilMs) {
      return {
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        decision: 'SKIP_LIMIT',
        eligibleToAct: false,
        stopReasons: [],
        limitReason: 'COOLDOWN_ACTIVE',
        recommendedAction: 'WAIT',
        resolvedChannel,
        resolvedAssigneeEmployeeId,
        nextEligibleAt: new Date(cooldownUntilMs).toISOString(),
        evidence: {
          quoteId: quote.quoteId,
          quotedAt: quote.quotedAt,
          waitUntilAt: new Date(waitUntilMs).toISOString(),
          evaluatedAt: nowDate.toISOString(),
          matchedDetails: [`Đang trong cooldown ${config.contactLimits.cooldownMinutes} phút`],
        },
      };
    }
  }

  // 8. Giờ yên tĩnh (chỉ hoãn nếu cấu hình tự gửi; bản nháp chờ duyệt hoặc tạo task vẫn chuẩn bị được)
  if (
    config.executionMode === 'AUTO_SEND_WHEN_ELIGIBLE' &&
    isInQuietHoursWindow(nowDate, config.quietHoursStart, config.quietHoursEnd)
  ) {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'DEFER_QUIET_HOURS',
      eligibleToAct: false,
      stopReasons: [],
      limitReason: null,
      recommendedAction: 'WAIT',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: new Date(nowMs + 30 * 60_000).toISOString(),
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [
          `Đang trong giờ yên tĩnh (${config.quietHoursStart}–${config.quietHoursEnd})`,
        ],
      },
    };
  }

  // 9. Chế độ mặc định: chuẩn bị bản nháp chờ duyệt
  if (config.executionMode === 'DRAFT_FOR_APPROVAL') {
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'READY_DRAFT',
      eligibleToAct: true,
      stopReasons: [],
      limitReason: null,
      recommendedAction: 'PREPARE_DRAFT',
      resolvedChannel,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [
          'Đủ điều kiện hỏi giá rồi im — tạo bản nháp chờ duyệt theo mặc định an toàn',
        ],
      },
    };
  }

  // 10. Chỉ giao việc cho nhân viên hoặc fallback khi không có kênh hợp lệ
  if (config.executionMode === 'CREATE_STAFF_TASK' || !resolvedChannel) {
    if (!resolvedChannel && !config.fallbackToStaffTask) {
      return {
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        decision: 'STOP',
        eligibleToAct: false,
        stopReasons: ['CUSTOMER_OPTED_OUT'],
        limitReason: null,
        recommendedAction: 'NONE',
        resolvedChannel: null,
        resolvedAssigneeEmployeeId,
        nextEligibleAt: null,
        evidence: {
          quoteId: quote.quoteId,
          quotedAt: quote.quotedAt,
          waitUntilAt: new Date(waitUntilMs).toISOString(),
          evaluatedAt: nowDate.toISOString(),
          matchedDetails: ['Không có kênh khả dụng và không bật fallback tạo việc cho nhân viên'],
        },
      };
    }
    return {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      decision: 'CREATE_STAFF_TASK',
      eligibleToAct: true,
      stopReasons: [],
      limitReason: null,
      recommendedAction: 'ASSIGN_STAFF_TASK',
      resolvedChannel: null,
      resolvedAssigneeEmployeeId,
      nextEligibleAt: null,
      evidence: {
        quoteId: quote.quoteId,
        quotedAt: quote.quotedAt,
        waitUntilAt: new Date(waitUntilMs).toISOString(),
        evaluatedAt: nowDate.toISOString(),
        matchedDetails: [
          resolvedChannel
            ? 'Cấu hình giao việc trực tiếp cho nhân viên phụ trách'
            : 'Không có kênh gửi tin tự động hợp lệ — chuyển sang tạo việc cho nhân viên',
        ],
      },
    };
  }

  return {
    scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
    decision: 'READY_SEND',
    eligibleToAct: true,
    stopReasons: [],
    limitReason: null,
    recommendedAction: 'SEND_CHANNEL',
    resolvedChannel,
    resolvedAssigneeEmployeeId,
    nextEligibleAt: null,
    evidence: {
      quoteId: quote.quoteId,
      quotedAt: quote.quotedAt,
      waitUntilAt: new Date(waitUntilMs).toISOString(),
      evaluatedAt: nowDate.toISOString(),
      matchedDetails: [`Đủ điều kiện gửi qua kênh ${resolvedChannel}`],
    },
  };
}

export interface BuildQuoteFollowUpWorkflowDraftInput {
  name?: string;
  funnelId?: string | null;
  messageTemplateId?: string | null;
  config?: Partial<QuoteFollowUpScenarioConfig>;
}

/**
 * Tạo payload chuẩn cho `AutomationFlow` hiện có, luôn ở trạng thái bản nháp chờ duyệt (`isActive: false`).
 */
export function buildDefaultQuoteFollowUpWorkflowDraft(
  input: BuildQuoteFollowUpWorkflowDraftInput = {},
) {
  const normalized = normalizeQuoteFollowUpConfig(input.config);
  const actions: Array<Record<string, unknown>> = [];

  if (normalized.channelMode !== 'STAFF_TASK_ONLY') {
    actions.push({
      type: normalized.preferredChannel === 'EMAIL' ? 'SEND_EMAIL' : 'SEND_MESSAGE',
      ...(input.messageTemplateId ? { templateId: input.messageTemplateId } : {}),
      mode: normalized.executionMode,
      fallbackToStaffTask: normalized.fallbackToStaffTask,
    });
  }

  if (normalized.executionMode !== 'AUTO_SEND_WHEN_ELIGIBLE' || normalized.fallbackToStaffTask) {
    actions.push({
      type: 'CREATE_TASK',
      title: 'Theo sát khách hỏi giá rồi im ({{customer_name}})',
      dueInMinutes: 60,
      assigneePolicy: normalized.assigneePolicy,
      ...(normalized.assigneeEmployeeId ? { employeeId: normalized.assigneeEmployeeId } : {}),
    });
  }

  return {
    name: input.name?.trim() || 'Thu hồi khách hỏi giá rồi im (Nháp chờ duyệt)',
    triggerType: 'NO_REPLY' as const,
    funnelId: input.funnelId ?? undefined,
    messageTemplateId: input.messageTemplateId ?? undefined,
    channel: normalized.preferredChannel ?? 'ZALO',
    delayMinutes: normalized.waitMinutes,
    isActive: false,
    isPaused: false,
    quietHoursStart: normalized.quietHoursStart,
    quietHoursEnd: normalized.quietHoursEnd,
    maxSendsPerDay: normalized.contactLimits.maxSendsPerDay,
    cooldownMinutes: normalized.contactLimits.cooldownMinutes,
    triggerConfig: {
      scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
      quoteFollowUp: normalized,
      stopConditions: Object.keys(QUOTE_FOLLOWUP_STOP_CONDITION_SPECS),
    },
    actions,
  };
}

export function getQuoteFollowUpContractSpec() {
  return {
    scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
    triggerType: 'NO_REPLY',
    defaultDraftState: {
      flowIsActive: false,
      executionMode: 'DRAFT_FOR_APPROVAL',
      backfillExistingCustomers: false,
    },
    defaults: DEFAULT_QUOTE_FOLLOWUP_CONFIG,
    assigneePolicies: QUOTE_FOLLOWUP_ASSIGNEE_POLICIES,
    channelModes: QUOTE_FOLLOWUP_CHANNEL_MODES,
    executionModes: QUOTE_FOLLOWUP_EXECUTION_MODES,
    stopConditions: Object.values(QUOTE_FOLLOWUP_STOP_CONDITION_SPECS),
  };
}

/** Kiểm tra tin nhắn outbound có phải là báo giá hay không (dùng bộ trích xuất 6.2). */
export function isQuoteOutboundText(text: string): boolean {
  return analyzeVietnameseCustomerMessage(text, 'outbound').isQuoteReply;
}

/** Sinh idempotency key chuẩn chống gửi trùng cho từng sự kiện báo giá & số lần nhắc. */
export function buildQuoteFollowUpIdempotencyKey(
  flowId: string,
  quoteId: string,
  attemptNumber = 1,
): string {
  const safeFlow = String(flowId || '').trim();
  const safeQuote = String(quoteId || '').trim();
  const safeAttempt = Math.max(1, Math.round(attemptNumber));
  return `qfu:${safeFlow}:${safeQuote}:attempt:${safeAttempt}`;
}

export const DEFAULT_QUOTE_FOLLOWUP_MESSAGE_TEMPLATE =
  'Chào {{customer_name}}, bên em vừa gửi thông tin chi tiết & mức giá{{quoted_item_phrase}}. Không biết anh/chị còn băn khoăn điểm nào để em hỗ trợ thêm ạ?';

/** Render nội dung nhắc hỏi giá an toàn với fallback khi thiếu biến. */
export function renderQuoteFollowUpMessage(
  templateBody: string | null | undefined,
  vars: {
    customerName?: string | null;
    productRef?: string | null;
    branchName?: string | null;
  },
): string {
  const body = (templateBody || '').trim() || DEFAULT_QUOTE_FOLLOWUP_MESSAGE_TEMPLATE;
  const customerName = (vars.customerName || '').trim() || 'anh/chị';
  const productRef = (vars.productRef || '').trim();
  const quotedItemPhrase = productRef ? ` cho ${productRef}` : '';
  const map: Record<string, string> = {
    customer_name: customerName,
    quoted_item: productRef || 'dịch vụ',
    quoted_item_phrase: quotedItemPhrase,
    branch_name: (vars.branchName || '').trim(),
  };
  return body.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k: string) => map[k] ?? '');
}
