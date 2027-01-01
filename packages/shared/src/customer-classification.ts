/**
 * Prompt 6.1 — Contract phân loại khách hàng đa chiều độc lập.
 *
 * 5 chiều độc lập:
 * 1. purchaseHistory   — Lịch sử mua (chỉ căn cứ giao dịch, không suy từ hội thoại)
 * 2. currentOpportunity — Cơ hội hiện tại (khách đã mua vẫn có thể cân nhắc giao dịch mới)
 * 3. intentAndBarrier  — Ý định và trở ngại (kèm bằng chứng & mức tin cậy)
 * 4. engagement        — Tương tác (phản hồi, chờ khách, chờ nhân viên, im lặng)
 * 5. reachability      — Khả năng liên hệ (đa kênh, 1 kênh, cửa sổ hẹp, từ chối, không liên hệ được)
 */

export const PURCHASE_HISTORY_STATES = [
  'NO_PURCHASE_RECORDED',
  'FIRST_TIME_BUYER',
  'REPEAT_BUYER',
  'REFUNDED_OR_CANCELLED_ONLY',
  'UNKNOWN',
] as const;

export type PurchaseHistoryState = (typeof PURCHASE_HISTORY_STATES)[number];

export const CURRENT_OPPORTUNITY_STATES = [
  'NONE',
  'INQUIRY_OPEN',
  'PRICE_QUOTED_SILENT',
  'CONSIDERING',
  'APPOINTMENT_BOOKED',
  'PAYMENT_PENDING',
  'CLOSED_WON',
  'CLOSED_LOST',
] as const;

export type CurrentOpportunityState = (typeof CURRENT_OPPORTUNITY_STATES)[number];

export const CUSTOMER_INTENT_CODES = [
  'PRODUCT_INQUIRY',
  'PRICE_INQUIRY',
  'BOOKING_INTENT',
  'READY_TO_PAY',
  'REPEAT_PURCHASE_INTENT',
  'COMPLAINT_OR_SUPPORT',
  'DECLINED',
  'UNKNOWN',
] as const;

export type CustomerIntentCode = (typeof CUSTOMER_INTENT_CODES)[number];

export const CUSTOMER_BARRIER_CODES = [
  'NONE',
  'PRICE_CONCERN',
  'TIME_CONSTRAINT',
  'TRUST_OR_SAFETY',
  'COMPARING_OPTIONS',
  'NEEDS_CONSULTATION',
  'PAYMENT_FRICTION',
  'OTHER',
] as const;

export type CustomerBarrierCode = (typeof CUSTOMER_BARRIER_CODES)[number];

export const ENGAGEMENT_STATES = [
  'ACTIVE_RECENT',
  'AWAITING_CUSTOMER_REPLY',
  'AWAITING_STAFF_REPLY',
  'SILENT',
  'DORMANT',
  'UNKNOWN',
] as const;

export type EngagementState = (typeof ENGAGEMENT_STATES)[number];

export const REACHABILITY_STATES = [
  'REACHABLE_MULTI_CHANNEL',
  'REACHABLE_SINGLE_CHANNEL',
  'LIMITED_WINDOW',
  'OPTED_OUT_OR_SUPPRESSED',
  'UNREACHABLE',
] as const;

export type ReachabilityState = (typeof REACHABILITY_STATES)[number];

export type ClassificationDimension =
  'purchaseHistory' | 'currentOpportunity' | 'intentAndBarrier' | 'engagement' | 'reachability';

export type EvidenceSourceModule =
  | 'sales_order'
  | 'pos_order'
  | 'payment'
  | 'appointment'
  | 'chatbot'
  | 'messaging'
  | 'email'
  | 'crm_note'
  | 'manual_override';

export type CustomerEvidenceKind =
  | 'TRANSACTION_NONE'
  | 'TRANSACTION_COMPLETED'
  | 'TRANSACTION_CANCELLED_OR_REFUNDED'
  | 'OPEN_ORDER_UNPAID'
  | 'DEPOSIT_PENDING'
  | 'APPOINTMENT_SCHEDULED'
  | 'PRICE_INQUIRY'
  | 'QUOTE_SENT'
  | 'HESITATION_SIGNAL'
  | 'BARRIER_EXPRESSED'
  | 'DECLINE_SIGNAL'
  | 'BUYING_INTENT_NEW_DEAL'
  | 'INBOUND_MESSAGE'
  | 'OUTBOUND_MESSAGE'
  | 'NO_REPLY_TIMEOUT'
  | 'CHANNEL_AVAILABLE'
  | 'CHANNEL_SUPPRESSED'
  | 'MANUAL_OVERRIDE';

export interface CustomerClassificationEvidence {
  id: string;
  dimension: ClassificationDimension;
  kind: CustomerEvidenceKind;
  sourceModule: EvidenceSourceModule;
  sourceId: string;
  occurredAt: string;
  conversationId?: string | null;
  messageId?: string | null;
  excerpt?: string | null;
  productRef?: string | null;
  amount?: number | null;
  confidence?: number | null;
}

export interface ClassificationValidity {
  evaluatedAt: string;
  validFrom: string | null;
  validUntil: string | null;
  ttlHours: number | null;
  isExpired: boolean;
}

export interface ClassificationTransitionSpec {
  to: string;
  trigger: string;
  requiredEvidenceKinds: CustomerEvidenceKind[];
  description: string;
}

export interface CoreClassificationContractSpec {
  code: 'NO_PURCHASE_RECORDED' | 'PRICE_QUOTED_SILENT' | 'CONSIDERING' | 'PAYMENT_PENDING';
  dimension: ClassificationDimension;
  labelVi: string;
  definition: string;
  requiredEvidence: string;
  forbiddenInferences: string[];
  defaultValidityHours: number | null;
  independentOfPurchaseHistory: boolean;
  transitions: ClassificationTransitionSpec[];
}

/**
 * Đặc tả chuẩn cho 4 trạng thái cốt lõi bắt buộc của Prompt 6.1.
 */
export const CORE_CLASSIFICATION_CONTRACTS: Record<
  CoreClassificationContractSpec['code'],
  CoreClassificationContractSpec
> = {
  NO_PURCHASE_RECORDED: {
    code: 'NO_PURCHASE_RECORDED',
    dimension: 'purchaseHistory',
    labelVi: 'Chưa ghi nhận mua',
    definition:
      'Khách hàng chưa có bất kỳ đơn hàng hoặc hóa đơn thanh toán hợp lệ nào ở trạng thái hoàn tất/đã thu tiền (không bị hủy hoặc hoàn toàn bộ) trong tổ chức.',
    requiredEvidence:
      'Tổng số giao dịch hoàn tất hợp lệ thuộc customerId bằng 0 (hoặc chưa từng phát sinh đơn/thanh toán giữ lại).',
    forbiddenInferences: [
      'Không suy ra đã mua chỉ từ câu chat như "đã chuyển khoản" nếu chưa có bản ghi đơn/thanh toán xác nhận.',
      'Không suy ra không có nhu cầu mới chỉ vì chưa có lịch sử mua.',
    ],
    defaultValidityHours: null,
    independentOfPurchaseHistory: false,
    transitions: [
      {
        to: 'FIRST_TIME_BUYER',
        trigger: 'PAYMENT_CONFIRMED_OR_ORDER_COMPLETED',
        requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
        description: 'Chuyển khi phát sinh ít nhất 1 giao dịch hoàn tất/thanh toán hợp lệ.',
      },
      {
        to: 'REFUNDED_OR_CANCELLED_ONLY',
        trigger: 'ORDER_CANCELLED_OR_RETURNED',
        requiredEvidenceKinds: ['TRANSACTION_CANCELLED_OR_REFUNDED'],
        description: 'Ghi nhận từng tạo đơn nhưng toàn bộ đã hủy hoặc hoàn hàng.',
      },
    ],
  },
  PRICE_QUOTED_SILENT: {
    code: 'PRICE_QUOTED_SILENT',
    dimension: 'currentOpportunity',
    labelVi: 'Hỏi giá rồi im',
    definition:
      'Khách đã hỏi giá hoặc nhận báo giá cho một cơ hội hiện tại, phía doanh nghiệp đã phản hồi báo giá nhưng khách chưa trả lời lại vượt ngưỡng im lặng cấu hình và chưa chốt lịch/đơn mới.',
    requiredEvidence:
      'Có ít nhất 1 bằng chứng hỏi giá/báo giá (PRICE_INQUIRY hoặc QUOTE_SENT) + tin nhắn outbound báo giá sau lần hỏi của khách + thời gian im lặng >= silentAfterQuoteHours trong cửa sổ hiệu lực.',
    forbiddenInferences: [
      'Không gắn "Hỏi giá rồi im" nếu nhân viên/bot CHƯA trả lời báo giá cho khách (trạng thái đúng là chờ nhân viên phản hồi).',
      'Không gắn nếu khách mới hỏi giá chưa quá ngưỡng chờ silentAfterQuoteHours.',
      'Không tự suy thành "Đang phân vân" nếu không có bằng chứng do dự.',
    ],
    defaultValidityHours: 336, // 14 ngày từ thời điểm báo giá
    independentOfPurchaseHistory: true,
    transitions: [
      {
        to: 'INQUIRY_OPEN',
        trigger: 'CUSTOMER_REPLIED',
        requiredEvidenceKinds: ['INBOUND_MESSAGE'],
        description: 'Khách nhắn phản hồi mới mà không nêu do dự hay từ chối.',
      },
      {
        to: 'CONSIDERING',
        trigger: 'HESITATION_OR_BARRIER_DETECTED',
        requiredEvidenceKinds: ['HESITATION_SIGNAL', 'BARRIER_EXPRESSED'],
        description: 'Khách phản hồi thể hiện băn khoăn, so sánh hoặc trở ngại.',
      },
      {
        to: 'APPOINTMENT_BOOKED',
        trigger: 'APPOINTMENT_CREATED',
        requiredEvidenceKinds: ['APPOINTMENT_SCHEDULED'],
        description: 'Khách đặt lịch hẹn cho giao dịch mới.',
      },
      {
        to: 'PAYMENT_PENDING',
        trigger: 'ORDER_OR_DEPOSIT_CREATED',
        requiredEvidenceKinds: ['OPEN_ORDER_UNPAID', 'DEPOSIT_PENDING'],
        description: 'Khách tạo đơn hoặc yêu cầu đặt cọc chờ thanh toán.',
      },
      {
        to: 'CLOSED_WON',
        trigger: 'NEW_TRANSACTION_COMPLETED',
        requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
        description: 'Khách hoàn tất thanh toán giao dịch mới.',
      },
      {
        to: 'CLOSED_LOST',
        trigger: 'DECLINED_OR_QUOTE_EXPIRED_OR_OPTED_OUT',
        requiredEvidenceKinds: ['DECLINE_SIGNAL', 'NO_REPLY_TIMEOUT', 'CHANNEL_SUPPRESSED'],
        description: 'Khách từ chối mua, chặn liên hệ hoặc quá hạn hiệu lực báo giá.',
      },
    ],
  },
  CONSIDERING: {
    code: 'CONSIDERING',
    dimension: 'currentOpportunity',
    labelVi: 'Đang phân vân',
    definition:
      'Khách có bằng chứng chủ động thể hiện ý định quan tâm kèm sự lưỡng lự hoặc trở ngại cụ thể (giá, thời gian, độ tin cậy, đang so sánh, hỏi người thân) trong cửa sổ hiệu lực.',
    requiredEvidence:
      'Bắt buộc có ít nhất 1 bằng chứng HESITATION_SIGNAL hoặc BARRIER_EXPRESSED kèm nguồn hội thoại/ghi chú và thời điểm phát sinh còn hiệu lực.',
    forbiddenInferences: [
      'TUYỆT ĐỐI KHÔNG suy ra "Đang phân vân" chỉ từ việc khách im lặng không trả lời.',
      'Không xếp vào "Đang phân vân" nếu khách đã phủ định dứt khoát ("thôi không mua", "không có nhu cầu").',
      'Không loại trừ khách đã từng mua — khách cũ hỏi sản phẩm/dịch vụ mới vẫn có thể ở trạng thái này.',
    ],
    defaultValidityHours: 168, // 7 ngày từ bằng chứng phân vân gần nhất
    independentOfPurchaseHistory: true,
    transitions: [
      {
        to: 'APPOINTMENT_BOOKED',
        trigger: 'APPOINTMENT_CREATED',
        requiredEvidenceKinds: ['APPOINTMENT_SCHEDULED'],
        description: 'Khách vượt qua trở ngại và đặt lịch hẹn.',
      },
      {
        to: 'PAYMENT_PENDING',
        trigger: 'ORDER_OR_DEPOSIT_CREATED',
        requiredEvidenceKinds: ['OPEN_ORDER_UNPAID', 'DEPOSIT_PENDING'],
        description: 'Khách đồng ý chốt đơn hoặc đặt cọc chờ thanh toán.',
      },
      {
        to: 'CLOSED_WON',
        trigger: 'NEW_TRANSACTION_COMPLETED',
        requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
        description: 'Khách thanh toán hoàn tất giao dịch mới.',
      },
      {
        to: 'CLOSED_LOST',
        trigger: 'DECLINED_OR_VALIDITY_EXPIRED',
        requiredEvidenceKinds: ['DECLINE_SIGNAL', 'NO_REPLY_TIMEOUT'],
        description: 'Khách từ chối mua hoặc bằng chứng phân vân hết hiệu lực.',
      },
    ],
  },
  PAYMENT_PENDING: {
    code: 'PAYMENT_PENDING',
    dimension: 'currentOpportunity',
    labelVi: 'Chờ thanh toán',
    definition:
      'Khách đã phát sinh đơn hàng chưa tất toán (UNPAID/PARTIALLY_PAID/PENDING) hoặc lịch hẹn có khoản đặt cọc chờ thanh toán còn trong thời hạn hiệu lực.',
    requiredEvidence:
      'Có bản ghi đơn hàng mở (OPEN_ORDER_UNPAID) hoặc lịch hẹn chờ cọc (DEPOSIT_PENDING) với số tiền còn phải thu > 0.',
    forbiddenInferences: [
      'Không coi khách ở trạng thái "Chờ thanh toán" là đã mua xong nếu chưa có khoản thanh toán hoàn tất thực tế.',
      'Không tự chuyển sang "Chờ thanh toán" chỉ vì khách nói miệng sẽ mua khi chưa có đơn/cọc mở.',
    ],
    defaultValidityHours: 72, // 3 ngày hoặc theo paymentExpiresAt của đơn
    independentOfPurchaseHistory: true,
    transitions: [
      {
        to: 'CLOSED_WON',
        trigger: 'PAYMENT_SETTLED',
        requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
        description: 'Đơn/cọc được thanh toán đủ; đồng thời cập nhật lịch sử mua.',
      },
      {
        to: 'CLOSED_LOST',
        trigger: 'ORDER_CANCELLED_REFUNDED_OR_EXPIRED',
        requiredEvidenceKinds: ['TRANSACTION_CANCELLED_OR_REFUNDED', 'NO_REPLY_TIMEOUT'],
        description: 'Đơn bị hủy, hoàn tiền hoặc quá hạn thanh toán.',
      },
    ],
  },
};

export interface ClassificationPolicyConfig {
  silentAfterQuoteHours: number;
  priceSilentValidityHours: number;
  consideringValidityHours: number;
  paymentPendingValidityHours: number;
  dormantAfterHours: number;
  recentInteractionHours: number;
}

export const DEFAULT_CLASSIFICATION_POLICY: ClassificationPolicyConfig = {
  silentAfterQuoteHours: 24,
  priceSilentValidityHours: 336,
  consideringValidityHours: 168,
  paymentPendingValidityHours: 72,
  dormantAfterHours: 720,
  recentInteractionHours: 48,
};

export interface ManualClassificationOverride {
  dimension: 'currentOpportunity' | 'intentAndBarrier';
  value: CurrentOpportunityState | CustomerIntentCode;
  barrier?: CustomerBarrierCode;
  reason: string;
  actorUserId: string;
  overriddenAt: string;
  validUntil?: string | null;
}

export interface TransactionFactInput {
  id: string;
  sourceModule: 'sales_order' | 'pos_order' | 'payment' | 'appointment';
  status: 'COMPLETED' | 'PAID' | 'PARTIALLY_PAID' | 'PENDING' | 'UNPAID' | 'CANCELLED' | 'RETURNED';
  amountTotal: number;
  amountPaid: number;
  occurredAt: string;
  expiresAt?: string | null;
}

export interface AppointmentFactInput {
  id: string;
  status: 'SCHEDULED' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  scheduledAt: string;
  depositRequired?: number;
  depositStatus?: 'NONE' | 'PENDING' | 'PAID' | 'REFUNDED';
}

export interface ConversationSignalInput {
  conversationId: string;
  channel: string;
  lastInboundAt?: string | null;
  lastOutboundAt?: string | null;
  lastPriceInquiryAt?: string | null;
  lastQuoteSentAt?: string | null;
  lastQuoteMessageId?: string | null;
  lastHesitationAt?: string | null;
  lastHesitationMessageId?: string | null;
  lastHesitationExcerpt?: string | null;
  hesitationConfidence?: number | null;
  lastDeclinedAt?: string | null;
  lastDeclinedMessageId?: string | null;
  lastDeclinedExcerpt?: string | null;
  detectedIntents?: CustomerIntentCode[];
  detectedBarriers?: CustomerBarrierCode[];
  /** Tín hiệu đã kết thúc hoặc phủ định mọi nhu cầu hiện tại sau báo giá/phân vân */
  productRefs?: string[];
}

export interface ContactChannelFact {
  channel: 'ZALO' | 'MESSENGER' | 'EMAIL' | 'PHONE';
  reachable: boolean;
  optedOut?: boolean;
  limitedWindow?: boolean;
  lastContactableAt?: string | null;
}

export interface CustomerClassificationInput {
  customerId: string;
  organizationId: string;
  evaluatedAt?: string;
  transactions?: TransactionFactInput[];
  appointments?: AppointmentFactInput[];
  conversations?: ConversationSignalInput[];
  channels?: ContactChannelFact[];
  manualOverrides?: ManualClassificationOverride[];
  extraEvidence?: CustomerClassificationEvidence[];
}

export interface DimensionClassification<TState extends string> {
  state: TState;
  evidence: CustomerClassificationEvidence[];
  validity: ClassificationValidity;
  allowedNextTransitions: ClassificationTransitionSpec[];
  rationale: string;
}

export interface IntentBarrierClassification {
  primaryIntent: CustomerIntentCode;
  intents: CustomerIntentCode[];
  primaryBarrier: CustomerBarrierCode;
  barriers: CustomerBarrierCode[];
  confidence: number | null;
  evidence: CustomerClassificationEvidence[];
  validity: ClassificationValidity;
}

export interface CustomerClassificationResult {
  customerId: string;
  organizationId: string;
  evaluatedAt: string;
  dimensions: {
    purchaseHistory: DimensionClassification<PurchaseHistoryState>;
    currentOpportunity: DimensionClassification<CurrentOpportunityState>;
    intentAndBarrier: IntentBarrierClassification;
    engagement: DimensionClassification<EngagementState>;
    reachability: DimensionClassification<ReachabilityState>;
  };
  /** Nhãn tóm tắt phục vụ bộ lọc nhanh (có thể nhiều nhãn đồng thời, vd REPEAT_BUYER + CONSIDERING) */
  flags: {
    hasPurchasedBefore: boolean;
    noPurchaseRecorded: boolean;
    hasOpenNewOpportunity: boolean;
    isPriceQuotedSilent: boolean;
    isConsidering: boolean;
    isPaymentPending: boolean;
    needsAttention: boolean;
  };
}

function parseMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function addHoursIso(baseIso: string, hours: number): string {
  const ms = Date.parse(baseIso);
  return new Date(ms + hours * 3600_000).toISOString();
}

function latestByTime<T>(items: T[], getIso: (item: T) => string | null | undefined): T | null {
  let best: T | null = null;
  let bestMs = -Infinity;
  for (const item of items) {
    const ms = parseMs(getIso(item));
    if (ms !== null && ms > bestMs) {
      bestMs = ms;
      best = item;
    }
  }
  return best;
}

function maxIso(values: Array<string | null | undefined>): string | null {
  let bestIso: string | null = null;
  let bestMs = -Infinity;
  for (const v of values) {
    const ms = parseMs(v);
    if (ms !== null && ms > bestMs) {
      bestMs = ms;
      bestIso = new Date(ms).toISOString();
    }
  }
  return bestIso;
}

function evaluatePurchaseHistory(
  transactions: TransactionFactInput[],
  appointments: AppointmentFactInput[],
  evaluatedAt: string,
): DimensionClassification<PurchaseHistoryState> {
  const completedTx = transactions.filter(
    (t) =>
      t.status === 'COMPLETED' ||
      t.status === 'PAID' ||
      (t.status === 'PARTIALLY_PAID' && t.amountPaid > 0),
  );
  const refundedOrCancelled = transactions.filter(
    (t) => t.status === 'CANCELLED' || t.status === 'RETURNED',
  );
  const completedAppts = appointments.filter(
    (a) => a.status === 'COMPLETED' && (a.depositRequired ?? 0) > 0 && a.depositStatus === 'PAID',
  );

  const totalSuccessful = completedTx.length + completedAppts.length;
  const validity: ClassificationValidity = {
    evaluatedAt,
    validFrom: evaluatedAt,
    validUntil: null,
    ttlHours: null,
    isExpired: false,
  };

  if (totalSuccessful >= 2) {
    return {
      state: 'REPEAT_BUYER',
      evidence: [
        ...completedTx.map((t) => ({
          id: `tx:${t.id}`,
          dimension: 'purchaseHistory' as const,
          kind: 'TRANSACTION_COMPLETED' as const,
          sourceModule: t.sourceModule,
          sourceId: t.id,
          occurredAt: t.occurredAt,
          amount: t.amountPaid || t.amountTotal,
        })),
      ],
      validity,
      allowedNextTransitions: [],
      rationale: `Đã ghi nhận ${totalSuccessful} giao dịch hoàn tất/thanh toán hợp lệ.`,
    };
  }

  if (totalSuccessful === 1) {
    const tx = completedTx[0];
    return {
      state: 'FIRST_TIME_BUYER',
      evidence: tx
        ? [
            {
              id: `tx:${tx.id}`,
              dimension: 'purchaseHistory',
              kind: 'TRANSACTION_COMPLETED',
              sourceModule: tx.sourceModule,
              sourceId: tx.id,
              occurredAt: tx.occurredAt,
              amount: tx.amountPaid || tx.amountTotal,
            },
          ]
        : [],
      validity,
      allowedNextTransitions: [
        {
          to: 'REPEAT_BUYER',
          trigger: 'SECOND_TRANSACTION_COMPLETED',
          requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
          description: 'Chuyển thành khách mua lặp lại khi hoàn tất giao dịch thứ 2.',
        },
      ],
      rationale: 'Đã ghi nhận 1 giao dịch hoàn tất/thanh toán hợp lệ.',
    };
  }

  if (refundedOrCancelled.length > 0) {
    const latest = refundedOrCancelled[refundedOrCancelled.length - 1]!;
    return {
      state: 'REFUNDED_OR_CANCELLED_ONLY',
      evidence: refundedOrCancelled.map((t) => ({
        id: `tx-cancel:${t.id}`,
        dimension: 'purchaseHistory',
        kind: 'TRANSACTION_CANCELLED_OR_REFUNDED',
        sourceModule: t.sourceModule,
        sourceId: t.id,
        occurredAt: t.occurredAt,
        amount: t.amountTotal,
      })),
      validity: { ...validity, validFrom: latest.occurredAt },
      allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.NO_PURCHASE_RECORDED.transitions,
      rationale: `Từng có ${refundedOrCancelled.length} đơn nhưng đều đã hủy hoặc hoàn.`,
    };
  }

  return {
    state: 'NO_PURCHASE_RECORDED',
    evidence: [
      {
        id: 'tx:none',
        dimension: 'purchaseHistory',
        kind: 'TRANSACTION_NONE',
        sourceModule: 'sales_order',
        sourceId: 'none',
        occurredAt: evaluatedAt,
        excerpt: 'Chưa có đơn hàng/hóa đơn thanh toán thành công nào.',
      },
    ],
    validity,
    allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.NO_PURCHASE_RECORDED.transitions,
    rationale: 'Chưa ghi nhận giao dịch mua thành công nào.',
  };
}

function evaluateCurrentOpportunity(
  input: CustomerClassificationInput,
  policy: ClassificationPolicyConfig,
  evaluatedAt: string,
  nowMs: number,
  channels: ContactChannelFact[],
): DimensionClassification<CurrentOpportunityState> {
  const transactions = input.transactions ?? [];
  const appointments = input.appointments ?? [];
  const conversations = input.conversations ?? [];

  // Manual override còn hiệu lực được ưu tiên cao nhất (trừ bằng chứng giao dịch thanh toán thực tế)
  const validOverride = (input.manualOverrides ?? [])
    .filter((o) => o.dimension === 'currentOpportunity')
    .filter((o) => {
      const exp = parseMs(o.validUntil);
      return exp === null || exp > nowMs;
    })
    .pop();

  // 1. Chờ thanh toán (Payment Pending) dựa trên đơn/cọc mở thực tế — không phụ thuộc lịch sử mua cũ
  const openOrders = transactions.filter(
    (t) =>
      (t.status === 'PENDING' || t.status === 'UNPAID' || t.status === 'PARTIALLY_PAID') &&
      t.amountTotal - t.amountPaid > 0,
  );
  const pendingDeposits = appointments.filter(
    (a) =>
      (a.status === 'SCHEDULED' || a.status === 'CONFIRMED') &&
      (a.depositRequired ?? 0) > 0 &&
      a.depositStatus === 'PENDING',
  );

  if (openOrders.length > 0 || pendingDeposits.length > 0) {
    const latestOrder = latestByTime(openOrders, (o) => o.occurredAt);
    const validFrom = latestOrder?.occurredAt ?? pendingDeposits[0]?.scheduledAt ?? evaluatedAt;
    const explicitExp = latestOrder?.expiresAt ?? null;
    const validUntil = explicitExp ?? addHoursIso(validFrom, policy.paymentPendingValidityHours);
    const expMs = parseMs(validUntil)!;

    const evidence: CustomerClassificationEvidence[] = [
      ...openOrders.map((o) => ({
        id: `open-order:${o.id}`,
        dimension: 'currentOpportunity' as const,
        kind: 'OPEN_ORDER_UNPAID' as const,
        sourceModule: o.sourceModule,
        sourceId: o.id,
        occurredAt: o.occurredAt,
        amount: Math.max(0, o.amountTotal - o.amountPaid),
      })),
      ...pendingDeposits.map((a) => ({
        id: `deposit:${a.id}`,
        dimension: 'currentOpportunity' as const,
        kind: 'DEPOSIT_PENDING' as const,
        sourceModule: 'appointment' as const,
        sourceId: a.id,
        occurredAt: a.scheduledAt,
        amount: a.depositRequired ?? 0,
      })),
    ];

    if (nowMs > expMs) {
      return {
        state: 'CLOSED_LOST',
        evidence: [
          ...evidence,
          {
            id: 'payment-expired',
            dimension: 'currentOpportunity',
            kind: 'NO_REPLY_TIMEOUT',
            sourceModule: 'sales_order',
            sourceId: latestOrder?.id ?? pendingDeposits[0]!.id,
            occurredAt: validUntil,
            excerpt: 'Quá hạn hiệu lực chờ thanh toán.',
          },
        ],
        validity: {
          evaluatedAt,
          validFrom,
          validUntil,
          ttlHours: policy.paymentPendingValidityHours,
          isExpired: true,
        },
        allowedNextTransitions: [],
        rationale: 'Đơn/khoản cọc mở đã quá thời hạn chờ thanh toán.',
      };
    }

    return {
      state: 'PAYMENT_PENDING',
      evidence,
      validity: {
        evaluatedAt,
        validFrom,
        validUntil,
        ttlHours: policy.paymentPendingValidityHours,
        isExpired: false,
      },
      allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.PAYMENT_PENDING.transitions,
      rationale: 'Có đơn hàng hoặc khoản cọc đặt lịch đang chờ thanh toán.',
    };
  }

  if (
    validOverride &&
    CURRENT_OPPORTUNITY_STATES.includes(validOverride.value as CurrentOpportunityState)
  ) {
    return {
      state: validOverride.value as CurrentOpportunityState,
      evidence: [
        {
          id: `override:${validOverride.overriddenAt}`,
          dimension: 'currentOpportunity',
          kind: 'MANUAL_OVERRIDE',
          sourceModule: 'manual_override',
          sourceId: validOverride.actorUserId,
          occurredAt: validOverride.overriddenAt,
          excerpt: validOverride.reason,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: validOverride.overriddenAt,
        validUntil: validOverride.validUntil ?? null,
        ttlHours: null,
        isExpired: false,
      },
      allowedNextTransitions: [],
      rationale: `Phân loại thủ công bởi nhân sự: ${validOverride.reason}`,
    };
  }

  // 2. Lịch hẹn đang mở
  const activeAppointments = appointments.filter(
    (a) => a.status === 'SCHEDULED' || a.status === 'CONFIRMED' || a.status === 'CHECKED_IN',
  );
  if (activeAppointments.length > 0) {
    const nextAppt = activeAppointments[0]!;
    return {
      state: 'APPOINTMENT_BOOKED',
      evidence: activeAppointments.map((a) => ({
        id: `appt:${a.id}`,
        dimension: 'currentOpportunity',
        kind: 'APPOINTMENT_SCHEDULED',
        sourceModule: 'appointment',
        sourceId: a.id,
        occurredAt: a.scheduledAt,
      })),
      validity: {
        evaluatedAt,
        validFrom: nextAppt.scheduledAt,
        validUntil: addHoursIso(nextAppt.scheduledAt, 24),
        ttlHours: 24,
        isExpired: false,
      },
      allowedNextTransitions: [
        {
          to: 'CLOSED_WON',
          trigger: 'SERVICE_COMPLETED_AND_PAID',
          requiredEvidenceKinds: ['TRANSACTION_COMPLETED'],
          description: 'Khách đến sử dụng dịch vụ và thanh toán.',
        },
        {
          to: 'PAYMENT_PENDING',
          trigger: 'DEPOSIT_OR_ORDER_OPENED',
          requiredEvidenceKinds: ['OPEN_ORDER_UNPAID', 'DEPOSIT_PENDING'],
          description: 'Phát sinh hóa đơn/cọc chưa thanh toán.',
        },
      ],
      rationale: `Có ${activeAppointments.length} lịch hẹn đang chờ thực hiện.`,
    };
  }

  // 3. Từ chối rõ ràng hoặc chặn toàn bộ kênh sau tương tác gần nhất
  const latestDeclineConv = latestByTime(conversations, (c) => c.lastDeclinedAt);
  const latestInboundIso = maxIso(conversations.map((c) => c.lastInboundAt));
  const latestInboundMs = parseMs(latestInboundIso);
  const latestDeclineMs = parseMs(latestDeclineConv?.lastDeclinedAt);
  if (
    latestDeclineConv &&
    latestDeclineMs !== null &&
    (latestInboundMs === null || latestDeclineMs >= latestInboundMs)
  ) {
    return {
      state: 'CLOSED_LOST',
      evidence: [
        {
          id: `decline:${latestDeclineConv.conversationId}`,
          dimension: 'currentOpportunity',
          kind: 'DECLINE_SIGNAL',
          sourceModule: 'chatbot',
          sourceId: latestDeclineConv.conversationId,
          conversationId: latestDeclineConv.conversationId,
          messageId: latestDeclineConv.lastDeclinedMessageId ?? null,
          excerpt: latestDeclineConv.lastDeclinedExcerpt ?? null,
          occurredAt: latestDeclineConv.lastDeclinedAt!,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: latestDeclineConv.lastDeclinedAt!,
        validUntil: null,
        ttlHours: null,
        isExpired: false,
      },
      allowedNextTransitions: [
        {
          to: 'INQUIRY_OPEN',
          trigger: 'NEW_INBOUND_INTEREST',
          requiredEvidenceKinds: ['INBOUND_MESSAGE', 'BUYING_INTENT_NEW_DEAL'],
          description: 'Khách quay lại mở nhu cầu mới trong tương lai.',
        },
      ],
      rationale: 'Khách đã từ chối nhu cầu hiện tại trong hội thoại.',
    };
  }

  // 4. "Đang phân vân" — BẮT BUỘC có bằng chứng do dự/trở ngại rõ ràng trong cửa sổ hiệu lực; KHÔNG suy từ im lặng
  const hesitationConv = latestByTime(conversations, (c) => c.lastHesitationAt);
  const hesitationMs = parseMs(hesitationConv?.lastHesitationAt);
  if (hesitationConv && hesitationMs !== null) {
    const validUntil = addHoursIso(
      hesitationConv.lastHesitationAt!,
      policy.consideringValidityHours,
    );
    const expired = nowMs > Date.parse(validUntil);
    if (!expired) {
      return {
        state: 'CONSIDERING',
        evidence: [
          {
            id: `hesitation:${hesitationConv.conversationId}`,
            dimension: 'currentOpportunity',
            kind: 'HESITATION_SIGNAL',
            sourceModule: 'chatbot',
            sourceId: hesitationConv.conversationId,
            conversationId: hesitationConv.conversationId,
            messageId: hesitationConv.lastHesitationMessageId ?? null,
            excerpt: hesitationConv.lastHesitationExcerpt ?? null,
            confidence: hesitationConv.hesitationConfidence ?? null,
            occurredAt: hesitationConv.lastHesitationAt!,
          },
        ],
        validity: {
          evaluatedAt,
          validFrom: hesitationConv.lastHesitationAt!,
          validUntil,
          ttlHours: policy.consideringValidityHours,
          isExpired: false,
        },
        allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.CONSIDERING.transitions,
        rationale:
          'Có bằng chứng khách nêu băn khoăn/trở ngại cụ thể trong cửa sổ hiệu lực (không suy từ im lặng).',
      };
    }
  }

  // 5. "Hỏi giá rồi im" — Có hỏi giá + đã gửi báo giá + khách im lặng >= silentAfterQuoteHours
  const quotedConv = latestByTime(conversations, (c) => c.lastQuoteSentAt);
  const quoteSentMs = parseMs(quotedConv?.lastQuoteSentAt);
  const priceAskMs = parseMs(quotedConv?.lastPriceInquiryAt);
  if (
    quotedConv &&
    quoteSentMs !== null &&
    (priceAskMs !== null || (quotedConv.detectedIntents ?? []).includes('PRICE_INQUIRY'))
  ) {
    const convInboundMs = parseMs(quotedConv.lastInboundAt);
    const customerRepliedAfterQuote = convInboundMs !== null && convInboundMs > quoteSentMs;
    const silentHours = (nowMs - quoteSentMs) / 3600_000;
    const validFrom = addHoursIso(quotedConv.lastQuoteSentAt!, policy.silentAfterQuoteHours);
    const validUntil = addHoursIso(quotedConv.lastQuoteSentAt!, policy.priceSilentValidityHours);
    const quoteExpired = nowMs > Date.parse(validUntil);

    const anyOptOutOnly =
      channels.length > 0 && channels.every((ch) => ch.optedOut || !ch.reachable);

    if (!customerRepliedAfterQuote && silentHours >= policy.silentAfterQuoteHours) {
      if (anyOptOutOnly || quoteExpired) {
        return {
          state: 'CLOSED_LOST',
          evidence: [
            {
              id: `quote-expired:${quotedConv.conversationId}`,
              dimension: 'currentOpportunity',
              kind: anyOptOutOnly ? 'CHANNEL_SUPPRESSED' : 'NO_REPLY_TIMEOUT',
              sourceModule: 'chatbot',
              sourceId: quotedConv.conversationId,
              conversationId: quotedConv.conversationId,
              messageId: quotedConv.lastQuoteMessageId ?? null,
              occurredAt: validUntil,
              excerpt: anyOptOutOnly
                ? 'Khách đã từ chối nhận tin hoặc không còn kênh liên hệ hợp lệ.'
                : 'Báo giá đã hết hiệu lực mà khách không phản hồi.',
            },
          ],
          validity: {
            evaluatedAt,
            validFrom,
            validUntil,
            ttlHours: policy.priceSilentValidityHours,
            isExpired: true,
          },
          allowedNextTransitions: [],
          rationale: anyOptOutOnly
            ? 'Khách hỏi giá nhưng đã tắt nhận tin/không thể liên hệ.'
            : 'Đã quá thời hạn hiệu lực "Hỏi giá rồi im".',
        };
      }

      return {
        state: 'PRICE_QUOTED_SILENT',
        evidence: [
          ...(quotedConv.lastPriceInquiryAt
            ? [
                {
                  id: `price-ask:${quotedConv.conversationId}`,
                  dimension: 'currentOpportunity' as const,
                  kind: 'PRICE_INQUIRY' as const,
                  sourceModule: 'chatbot' as const,
                  sourceId: quotedConv.conversationId,
                  conversationId: quotedConv.conversationId,
                  occurredAt: quotedConv.lastPriceInquiryAt,
                },
              ]
            : []),
          {
            id: `quote-sent:${quotedConv.conversationId}`,
            dimension: 'currentOpportunity',
            kind: 'QUOTE_SENT',
            sourceModule: 'chatbot',
            sourceId: quotedConv.conversationId,
            conversationId: quotedConv.conversationId,
            messageId: quotedConv.lastQuoteMessageId ?? null,
            occurredAt: quotedConv.lastQuoteSentAt!,
          },
        ],
        validity: {
          evaluatedAt,
          validFrom,
          validUntil,
          ttlHours: policy.priceSilentValidityHours,
          isExpired: false,
        },
        allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.PRICE_QUOTED_SILENT.transitions,
        rationale: `Khách hỏi giá và chưa phản hồi sau ${Math.floor(silentHours)}h kể từ lúc gửi báo giá.`,
      };
    }

    if (customerRepliedAfterQuote || silentHours < policy.silentAfterQuoteHours) {
      return {
        state: 'INQUIRY_OPEN',
        evidence: [
          {
            id: `inquiry-quote:${quotedConv.conversationId}`,
            dimension: 'currentOpportunity',
            kind: customerRepliedAfterQuote ? 'INBOUND_MESSAGE' : 'QUOTE_SENT',
            sourceModule: 'chatbot',
            sourceId: quotedConv.conversationId,
            conversationId: quotedConv.conversationId,
            occurredAt: quotedConv.lastInboundAt ?? quotedConv.lastQuoteSentAt!,
          },
        ],
        validity: {
          evaluatedAt,
          validFrom: quotedConv.lastInboundAt ?? quotedConv.lastQuoteSentAt!,
          validUntil: addHoursIso(
            quotedConv.lastInboundAt ?? quotedConv.lastQuoteSentAt!,
            policy.consideringValidityHours,
          ),
          ttlHours: policy.consideringValidityHours,
          isExpired: false,
        },
        allowedNextTransitions: [...CORE_CLASSIFICATION_CONTRACTS.PRICE_QUOTED_SILENT.transitions],
        rationale: customerRepliedAfterQuote
          ? 'Khách đã phản hồi sau báo giá.'
          : 'Mới gửi báo giá, chưa vượt ngưỡng chờ phản hồi.',
      };
    }
  }

  // 6. Hội thoại hỏi thông tin đang mở trong cửa sổ hiệu lực
  if (latestInboundIso && latestInboundMs !== null) {
    const validUntil = addHoursIso(latestInboundIso, policy.consideringValidityHours);
    if (nowMs <= Date.parse(validUntil)) {
      const conv = latestByTime(conversations, (c) => c.lastInboundAt)!;
      return {
        state: 'INQUIRY_OPEN',
        evidence: [
          {
            id: `inbound:${conv.conversationId}`,
            dimension: 'currentOpportunity',
            kind: 'INBOUND_MESSAGE',
            sourceModule: 'chatbot',
            sourceId: conv.conversationId,
            conversationId: conv.conversationId,
            occurredAt: latestInboundIso,
          },
        ],
        validity: {
          evaluatedAt,
          validFrom: latestInboundIso,
          validUntil,
          ttlHours: policy.consideringValidityHours,
          isExpired: false,
        },
        allowedNextTransitions: CORE_CLASSIFICATION_CONTRACTS.PRICE_QUOTED_SILENT.transitions,
        rationale: 'Có tương tác chủ động từ khách trong cửa sổ hiệu lực.',
      };
    }
  }

  return {
    state: 'NONE',
    evidence: [],
    validity: {
      evaluatedAt,
      validFrom: null,
      validUntil: null,
      ttlHours: null,
      isExpired: false,
    },
    allowedNextTransitions: [
      {
        to: 'INQUIRY_OPEN',
        trigger: 'NEW_INBOUND_MESSAGE',
        requiredEvidenceKinds: ['INBOUND_MESSAGE'],
        description: 'Khách bắt đầu hỏi thông tin/tư vấn mới.',
      },
      {
        to: 'PAYMENT_PENDING',
        trigger: 'ORDER_CREATED',
        requiredEvidenceKinds: ['OPEN_ORDER_UNPAID', 'DEPOSIT_PENDING'],
        description: 'Phát sinh đơn hàng mới chờ thanh toán.',
      },
    ],
    rationale: 'Không có cơ hội mở còn hiệu lực tại thời điểm đánh giá.',
  };
}

function evaluateIntentAndBarrier(
  input: CustomerClassificationInput,
  policy: ClassificationPolicyConfig,
  evaluatedAt: string,
): IntentBarrierClassification {
  const conversations = input.conversations ?? [];
  const validOverride = (input.manualOverrides ?? []).find(
    (o) =>
      o.dimension === 'intentAndBarrier' &&
      (!o.validUntil || Date.parse(o.validUntil) > Date.parse(evaluatedAt)),
  );
  if (validOverride) {
    return {
      primaryIntent: validOverride.value as CustomerIntentCode,
      intents: [validOverride.value as CustomerIntentCode],
      primaryBarrier: validOverride.barrier ?? 'NONE',
      barriers: [validOverride.barrier ?? 'NONE'],
      confidence: 1,
      evidence: [
        {
          id: `override-intent:${validOverride.overriddenAt}`,
          dimension: 'intentAndBarrier',
          kind: 'MANUAL_OVERRIDE',
          sourceModule: 'manual_override',
          sourceId: validOverride.actorUserId,
          occurredAt: validOverride.overriddenAt,
          excerpt: validOverride.reason,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: validOverride.overriddenAt,
        validUntil: validOverride.validUntil ?? null,
        ttlHours: null,
        isExpired: false,
      },
    };
  }

  const intentsSet = new Set<CustomerIntentCode>();
  const barriersSet = new Set<CustomerBarrierCode>();
  const evidence: CustomerClassificationEvidence[] = [];
  let maxConfidence: number | null = null;
  let latestOccur: string | null = null;

  for (const c of conversations) {
    for (const i of c.detectedIntents ?? []) intentsSet.add(i);
    for (const b of c.detectedBarriers ?? []) {
      if (b !== 'NONE') barriersSet.add(b);
    }
    if (c.lastHesitationAt) {
      evidence.push({
        id: `barrier-conv:${c.conversationId}`,
        dimension: 'intentAndBarrier',
        kind: 'BARRIER_EXPRESSED',
        sourceModule: 'chatbot',
        sourceId: c.conversationId,
        conversationId: c.conversationId,
        messageId: c.lastHesitationMessageId ?? null,
        excerpt: c.lastHesitationExcerpt ?? null,
        confidence: c.hesitationConfidence ?? null,
        occurredAt: c.lastHesitationAt,
      });
      if (typeof c.hesitationConfidence === 'number') {
        maxConfidence = Math.max(maxConfidence ?? 0, c.hesitationConfidence);
      }
      latestOccur = maxIso([latestOccur, c.lastHesitationAt]);
    }
    if (c.lastPriceInquiryAt) {
      intentsSet.add('PRICE_INQUIRY');
      evidence.push({
        id: `intent-price:${c.conversationId}`,
        dimension: 'intentAndBarrier',
        kind: 'PRICE_INQUIRY',
        sourceModule: 'chatbot',
        sourceId: c.conversationId,
        conversationId: c.conversationId,
        occurredAt: c.lastPriceInquiryAt,
      });
      latestOccur = maxIso([latestOccur, c.lastPriceInquiryAt]);
    }
  }

  for (const ev of input.extraEvidence ?? []) {
    if (ev.dimension === 'intentAndBarrier') evidence.push(ev);
  }

  const intents =
    intentsSet.size > 0 ? Array.from(intentsSet) : (['UNKNOWN'] as CustomerIntentCode[]);
  const barriers =
    barriersSet.size > 0 ? Array.from(barriersSet) : (['NONE'] as CustomerBarrierCode[]);

  return {
    primaryIntent: intents[0]!,
    intents,
    primaryBarrier: barriers[0]!,
    barriers,
    confidence: maxConfidence,
    evidence,
    validity: {
      evaluatedAt,
      validFrom: latestOccur,
      validUntil: latestOccur ? addHoursIso(latestOccur, policy.consideringValidityHours) : null,
      ttlHours: latestOccur ? policy.consideringValidityHours : null,
      isExpired: false,
    },
  };
}

function evaluateEngagement(
  conversations: ConversationSignalInput[],
  policy: ClassificationPolicyConfig,
  evaluatedAt: string,
  nowMs: number,
): DimensionClassification<EngagementState> {
  const lastInIso = maxIso(conversations.map((c) => c.lastInboundAt));
  const lastOutIso = maxIso(conversations.map((c) => c.lastOutboundAt));
  const lastInMs = parseMs(lastInIso);
  const lastOutMs = parseMs(lastOutIso);
  const lastAnyMs = Math.max(lastInMs ?? -1, lastOutMs ?? -1);

  if (lastAnyMs < 0) {
    return {
      state: 'UNKNOWN',
      evidence: [],
      validity: {
        evaluatedAt,
        validFrom: null,
        validUntil: null,
        ttlHours: null,
        isExpired: false,
      },
      allowedNextTransitions: [],
      rationale: 'Chưa ghi nhận dữ liệu tương tác.',
    };
  }

  const lastAnyIso = new Date(lastAnyMs).toISOString();
  const hoursSinceAny = (nowMs - lastAnyMs) / 3600_000;
  if (hoursSinceAny >= policy.dormantAfterHours) {
    return {
      state: 'DORMANT',
      evidence: [
        {
          id: 'engage:dormant',
          dimension: 'engagement',
          kind: 'NO_REPLY_TIMEOUT',
          sourceModule: 'messaging',
          sourceId: 'timeline',
          occurredAt: lastAnyIso,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: lastAnyIso,
        validUntil: null,
        ttlHours: null,
        isExpired: false,
      },
      allowedNextTransitions: [],
      rationale: `Không phát sinh tương tác trong ${Math.floor(hoursSinceAny)}h (>= ${policy.dormantAfterHours}h).`,
    };
  }

  if (lastInMs !== null && (lastOutMs === null || lastInMs > lastOutMs)) {
    return {
      state: 'AWAITING_STAFF_REPLY',
      evidence: [
        {
          id: 'engage:await-staff',
          dimension: 'engagement',
          kind: 'INBOUND_MESSAGE',
          sourceModule: 'messaging',
          sourceId: 'timeline',
          occurredAt: lastInIso!,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: lastInIso!,
        validUntil: addHoursIso(lastInIso!, policy.recentInteractionHours),
        ttlHours: policy.recentInteractionHours,
        isExpired: false,
      },
      allowedNextTransitions: [],
      rationale: 'Tin nhắn gần nhất là từ khách, đang chờ nhân sự/bot phản hồi.',
    };
  }

  if (hoursSinceAny >= policy.silentAfterQuoteHours) {
    return {
      state: 'SILENT',
      evidence: [
        {
          id: 'engage:silent',
          dimension: 'engagement',
          kind: 'NO_REPLY_TIMEOUT',
          sourceModule: 'messaging',
          sourceId: 'timeline',
          occurredAt: lastOutIso ?? lastAnyIso,
        },
      ],
      validity: {
        evaluatedAt,
        validFrom: addHoursIso(lastOutIso ?? lastAnyIso, policy.silentAfterQuoteHours),
        validUntil: addHoursIso(lastAnyIso, policy.dormantAfterHours),
        ttlHours: policy.dormantAfterHours,
        isExpired: false,
      },
      allowedNextTransitions: [],
      rationale: `Doanh nghiệp nhắn gần nhất nhưng khách im lặng ${Math.floor(hoursSinceAny)}h.`,
    };
  }

  return {
    state:
      hoursSinceAny <= policy.recentInteractionHours ? 'ACTIVE_RECENT' : 'AWAITING_CUSTOMER_REPLY',
    evidence: [
      {
        id: 'engage:active',
        dimension: 'engagement',
        kind: lastOutIso ? 'OUTBOUND_MESSAGE' : 'INBOUND_MESSAGE',
        sourceModule: 'messaging',
        sourceId: 'timeline',
        occurredAt: lastAnyIso,
      },
    ],
    validity: {
      evaluatedAt,
      validFrom: lastAnyIso,
      validUntil: addHoursIso(lastAnyIso, policy.silentAfterQuoteHours),
      ttlHours: policy.silentAfterQuoteHours,
      isExpired: false,
    },
    allowedNextTransitions: [],
    rationale: 'Tương tác gần đây còn trong ngưỡng phản hồi bình thường.',
  };
}

function evaluateReachability(
  channels: ContactChannelFact[],
  evaluatedAt: string,
): DimensionClassification<ReachabilityState> {
  const usable = channels.filter((c) => c.reachable && !c.optedOut);
  const optedOut = channels.filter((c) => c.optedOut);
  const validity: ClassificationValidity = {
    evaluatedAt,
    validFrom: evaluatedAt,
    validUntil: null,
    ttlHours: null,
    isExpired: false,
  };

  if (usable.length >= 2) {
    return {
      state: 'REACHABLE_MULTI_CHANNEL',
      evidence: usable.map((c) => ({
        id: `chan:${c.channel}`,
        dimension: 'reachability',
        kind: 'CHANNEL_AVAILABLE',
        sourceModule: c.channel === 'EMAIL' ? 'email' : 'messaging',
        sourceId: c.channel,
        occurredAt: c.lastContactableAt ?? evaluatedAt,
      })),
      validity,
      allowedNextTransitions: [],
      rationale: `Có ${usable.length} kênh liên hệ hợp lệ.`,
    };
  }

  if (usable.length === 1) {
    const ch = usable[0]!;
    return {
      state: ch.limitedWindow ? 'LIMITED_WINDOW' : 'REACHABLE_SINGLE_CHANNEL',
      evidence: [
        {
          id: `chan:${ch.channel}`,
          dimension: 'reachability',
          kind: 'CHANNEL_AVAILABLE',
          sourceModule: ch.channel === 'EMAIL' ? 'email' : 'messaging',
          sourceId: ch.channel,
          occurredAt: ch.lastContactableAt ?? evaluatedAt,
        },
      ],
      validity,
      allowedNextTransitions: [],
      rationale: ch.limitedWindow
        ? `Chỉ có kênh ${ch.channel} với cửa sổ gửi tin bị giới hạn.`
        : `Liên hệ được qua kênh ${ch.channel}.`,
    };
  }

  if (optedOut.length > 0) {
    return {
      state: 'OPTED_OUT_OR_SUPPRESSED',
      evidence: optedOut.map((c) => ({
        id: `optout:${c.channel}`,
        dimension: 'reachability',
        kind: 'CHANNEL_SUPPRESSED',
        sourceModule: c.channel === 'EMAIL' ? 'email' : 'messaging',
        sourceId: c.channel,
        occurredAt: c.lastContactableAt ?? evaluatedAt,
      })),
      validity,
      allowedNextTransitions: [],
      rationale: 'Khách đã từ chối nhận tin hoặc bị khóa trên toàn bộ kênh đã có.',
    };
  }

  return {
    state: 'UNREACHABLE',
    evidence: [],
    validity,
    allowedNextTransitions: [],
    rationale: 'Chưa có kênh liên hệ hợp lệ nào.',
  };
}

/**
 * Đánh giá contract phân loại 5 chiều độc lập cho một hồ sơ khách hàng.
 */
export function evaluateCustomerClassification(
  input: CustomerClassificationInput,
  configOverrides?: Partial<ClassificationPolicyConfig>,
): CustomerClassificationResult {
  const policy: ClassificationPolicyConfig = {
    ...DEFAULT_CLASSIFICATION_POLICY,
    ...configOverrides,
  };
  const evaluatedAt = input.evaluatedAt
    ? new Date(input.evaluatedAt).toISOString()
    : new Date().toISOString();
  const nowMs = Date.parse(evaluatedAt);
  const transactions = input.transactions ?? [];
  const appointments = input.appointments ?? [];
  const conversations = input.conversations ?? [];
  const channels = input.channels ?? [];

  const purchaseHistory = evaluatePurchaseHistory(transactions, appointments, evaluatedAt);
  const currentOpportunity = evaluateCurrentOpportunity(
    input,
    policy,
    evaluatedAt,
    nowMs,
    channels,
  );
  const intentAndBarrier = evaluateIntentAndBarrier(input, policy, evaluatedAt);
  const engagement = evaluateEngagement(conversations, policy, evaluatedAt, nowMs);
  const reachability = evaluateReachability(channels, evaluatedAt);

  const hasPurchasedBefore =
    purchaseHistory.state === 'FIRST_TIME_BUYER' || purchaseHistory.state === 'REPEAT_BUYER';
  const openOppStates: ReadonlySet<CurrentOpportunityState> = new Set([
    'INQUIRY_OPEN',
    'PRICE_QUOTED_SILENT',
    'CONSIDERING',
    'APPOINTMENT_BOOKED',
    'PAYMENT_PENDING',
  ]);

  return {
    customerId: input.customerId,
    organizationId: input.organizationId,
    evaluatedAt,
    dimensions: {
      purchaseHistory,
      currentOpportunity,
      intentAndBarrier,
      engagement,
      reachability,
    },
    flags: {
      hasPurchasedBefore,
      noPurchaseRecorded:
        purchaseHistory.state === 'NO_PURCHASE_RECORDED' ||
        purchaseHistory.state === 'REFUNDED_OR_CANCELLED_ONLY',
      hasOpenNewOpportunity: openOppStates.has(currentOpportunity.state),
      isPriceQuotedSilent: currentOpportunity.state === 'PRICE_QUOTED_SILENT',
      isConsidering: currentOpportunity.state === 'CONSIDERING',
      isPaymentPending: currentOpportunity.state === 'PAYMENT_PENDING',
      needsAttention:
        engagement.state === 'AWAITING_STAFF_REPLY' ||
        currentOpportunity.state === 'PRICE_QUOTED_SILENT' ||
        currentOpportunity.state === 'PAYMENT_PENDING',
    },
  };
}

/**
 * Kiểm tra điều kiện chuyển trạng thái theo hợp đồng Prompt 6.1.
 */
export function validateClassificationTransition(params: {
  code: CoreClassificationContractSpec['code'];
  to: string;
  evidence: CustomerClassificationEvidence[];
}): { allowed: boolean; reason: string } {
  const spec = CORE_CLASSIFICATION_CONTRACTS[params.code];
  const rule = spec.transitions.find((t) => t.to === params.to);
  if (!rule) {
    return {
      allowed: false,
      reason: `Không hỗ trợ chuyển trực tiếp từ ${params.code} sang ${params.to}`,
    };
  }
  const hasEvidence = params.evidence.some((e) => rule.requiredEvidenceKinds.includes(e.kind));
  if (!hasEvidence) {
    return {
      allowed: false,
      reason: `Thiếu bằng chứng bắt buộc (${rule.requiredEvidenceKinds.join(' | ')}) để chuyển sang ${params.to}`,
    };
  }
  return { allowed: true, reason: rule.description };
}
