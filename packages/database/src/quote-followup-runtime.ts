import { Prisma, type PrismaClient } from '@prisma/client';
import {
  buildQuoteFollowUpIdempotencyKey,
  detectComplaintSignal,
  evaluateQuoteFollowUpReadiness,
  evaluateTransactionPurchaseStop,
  normalizeFinanceOrderEvents,
  normalizeQuoteFollowUpConfig,
  normalizeSalesOrderEvents,
  QUOTE_FOLLOWUP_SCENARIO_CODE,
  renderQuoteFollowUpMessage,
  type QuoteEventFact,
  type QuoteFollowUpCustomerFacts,
  type QuoteFollowUpReadinessResult,
  type QuoteFollowUpScenarioConfig,
  type QuoteFollowUpStopReason,
  type StandardizedTransactionEvent,
  type TransactionPurchaseStopDecision,
} from '@marketingspa/shared';

export type QuoteFollowUpRuntimeDb = Pick<
  PrismaClient,
  | 'automationFlow'
  | 'automationLog'
  | 'crmTask'
  | 'lead'
  | 'customer'
  | 'chatbotConversation'
  | 'chatbotMessage'
  | 'salesOrder'
  | 'order'
  | 'appointment'
  | 'messagingContactIdentity'
  | 'messagingSuppression'
  | 'emailContact'
  | 'emailSuppression'
  | 'employee'
  | 'leadAssignmentRule'
>;

export type QuoteFollowUpChannel = 'ZALO' | 'MESSENGER' | 'EMAIL' | 'SMS';

export interface QuoteFollowUpChannelEligibilityResult {
  eligible: boolean;
  reasonCode?: string;
  reasonMessage?: string;
  providerMode?: string;
}

export interface QuoteFollowUpSendResult {
  success: boolean;
  messageId?: string | null;
  reasonCode?: string | null;
  message?: string | null;
  retryable?: boolean;
  providerMode?: string;
}

export type QuoteFollowUpEligibilityChecker = (params: {
  organizationId: string;
  flowId: string;
  channel: QuoteFollowUpChannel;
  customerId?: string | null;
  leadId?: string | null;
  templateId?: string | null;
}) => Promise<QuoteFollowUpChannelEligibilityResult>;

export type QuoteFollowUpChannelSender = (params: {
  organizationId: string;
  flowId: string;
  channel: QuoteFollowUpChannel;
  customerId?: string | null;
  leadId?: string | null;
  conversationId?: string | null;
  renderedContent: string;
  templateId?: string | null;
  quoteId: string;
  idempotencyKey: string;
}) => Promise<QuoteFollowUpSendResult>;

export interface QuoteFollowUpJobPayload {
  organizationId: string;
  flowId: string;
  scenario: typeof QUOTE_FOLLOWUP_SCENARIO_CODE;
  quoteEvent: QuoteEventFact;
  customerId?: string | null;
  leadId?: string | null;
  attemptNumber?: number;
  idempotencyKey?: string;
  allowPreActivation?: boolean;
  overrideExecutionMode?: QuoteFollowUpScenarioConfig['executionMode'];
}

export interface PendingQueueLike {
  getJobs: (
    types?: Array<'delayed' | 'waiting'>,
    start?: number,
    end?: number,
  ) => Promise<
    Array<{
      id?: string;
      data?: unknown;
      remove: () => Promise<void>;
    }>
  >;
}

const QUOTE_TASK_SOURCES = ['quote_followup_draft', 'quote_followup_automation'] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function normalizeChannelName(raw?: string | null): QuoteFollowUpChannel | null {
  const up = (raw || '').trim().toUpperCase();
  if (up === 'ZALO' || up === 'ZALO_OA') return 'ZALO';
  if (up === 'MESSENGER' || up === 'FACEBOOK' || up === 'FB') return 'MESSENGER';
  if (up === 'EMAIL') return 'EMAIL';
  if (up === 'SMS') return 'SMS';
  return null;
}

function isStaffReplyMessage(m: { role: string; direction: string | null; senderType: string | null }) {
  return (
    m.senderType === 'STAFF' ||
    (m.direction === 'OUTBOUND' && m.senderType !== 'BOT' && m.senderType !== 'SYSTEM' && m.role === 'assistant')
  );
}

function isInboundChatbotMessage(m: { role: string; direction: string | null; senderType: string | null }) {
  return m.direction === 'INBOUND' || m.senderType === 'CUSTOMER' || m.role === 'user';
}

/** Tải trạng thái khách hàng trực tiếp từ DB tại thời điểm đánh giá / trước hành động. */
export async function loadLiveQuoteFollowUpFacts(
  db: QuoteFollowUpRuntimeDb,
  params: {
    organizationId: string;
    flowId: string;
    config: QuoteFollowUpScenarioConfig;
    quote: QuoteEventFact;
    customerId?: string | null;
    leadId?: string | null;
    checkChannelEligibility: QuoteFollowUpEligibilityChecker;
    templateId?: string | null;
    excludeLogId?: string | null;
    now?: Date;
  },
): Promise<{
  facts: QuoteFollowUpCustomerFacts;
  customerName: string | null;
  branchName: string | null;
  customerId: string | null;
  leadId: string | null;
  conversationId: string | null;
  transactionStopDecision?: TransactionPurchaseStopDecision;
}> {
  const now = params.now ?? new Date();
  const quotedAtDate = new Date(params.quote.quotedAt);
  let customerId = params.customerId ?? null;
  let leadId = params.leadId ?? null;
  let conversationId = params.quote.conversationId ?? null;

  const lead = leadId
    ? await db.lead.findFirst({
        where: { id: leadId, organizationId: params.organizationId },
        select: { id: true, customerId: true, assignedToId: true, name: true, branchId: true },
      })
    : customerId
      ? await db.lead.findFirst({
          where: { customerId, organizationId: params.organizationId },
          orderBy: { createdAt: 'desc' },
          select: { id: true, customerId: true, assignedToId: true, name: true, branchId: true },
        })
      : null;

  if (!leadId && lead) leadId = lead.id;
  if (!customerId && lead?.customerId) customerId = lead.customerId;

  const customer = customerId
    ? await db.customer.findFirst({
        where: { id: customerId, organizationId: params.organizationId },
        select: {
          id: true,
          name: true,
          phoneNormalized: true,
          emailNormalized: true,
          branch: { select: { name: true } },
        },
      })
    : null;

  const conversationWhereOr: Array<Record<string, unknown>> = [];
  if (conversationId) conversationWhereOr.push({ id: conversationId });
  if (leadId) conversationWhereOr.push({ linkedLeadId: leadId });
  if (customerId) {
    conversationWhereOr.push({ messagingIdentities: { some: { customerId, mergedIntoId: null } } });
  }

  const conversation =
    conversationWhereOr.length > 0
      ? await db.chatbotConversation.findFirst({
          where: { organizationId: params.organizationId, OR: conversationWhereOr as never },
          orderBy: { updatedAt: 'desc' },
          include: {
            messages: {
              where: { createdAt: { gte: quotedAtDate } },
              orderBy: { createdAt: 'asc' },
              take: 100,
            },
          },
        })
      : null;

  if (!conversationId && conversation) conversationId = conversation.id;

  const identityWhereOr: Array<Record<string, unknown>> = [];
  if (customerId) identityWhereOr.push({ customerId });
  if (leadId) identityWhereOr.push({ leadId });
  if (conversationId) identityWhereOr.push({ chatbotConversationId: conversationId });

  const identities =
    identityWhereOr.length > 0
      ? await db.messagingContactIdentity.findMany({
          where: {
            organizationId: params.organizationId,
            mergedIntoId: null,
            OR: identityWhereOr as never,
          },
          orderBy: { lastInboundAt: 'desc' },
        })
      : [];

  const identityIds = identities.map((i) => i.id);
  const externalUserIds = identities.map((i) => i.externalUserId).filter(Boolean);

  const [
    suppressions,
    emailSuppressed,
    salesOrders,
    legacyOrders,
    appointments,
    flowLogs,
  ] = await Promise.all([
    identityIds.length || externalUserIds.length || customer?.phoneNormalized
      ? db.messagingSuppression.findMany({
          where: {
            organizationId: params.organizationId,
            OR: [
              ...(identityIds.length ? [{ identityId: { in: identityIds } }] : []),
              ...(externalUserIds.length ? [{ externalUserId: { in: externalUserIds } }] : []),
              ...(customer?.phoneNormalized ? [{ phoneNormalized: customer.phoneNormalized }] : []),
            ],
          },
          select: { id: true, channel: true },
        })
      : Promise.resolve([]),
    customer?.emailNormalized
      ? db.emailSuppression.findFirst({
          where: { organizationId: params.organizationId, email: customer.emailNormalized },
          select: { id: true },
        })
      : Promise.resolve(null),
    customerId
      ? db.salesOrder.findMany({
          where: {
            organizationId: params.organizationId,
            customerId,
          },
          include: {
            items: true,
            payments: { orderBy: { paidAt: 'asc' } },
            returns: { orderBy: { createdAt: 'asc' } },
          },
        })
      : Promise.resolve([]),
    customerId
      ? db.order.findMany({
          where: {
            organizationId: params.organizationId,
            customerId,
          },
          include: {
            items: true,
            payments: { orderBy: { createdAt: 'asc' } },
          },
        })
      : Promise.resolve([]),
    customerId || leadId
      ? db.appointment.findMany({
          where: {
            organizationId: params.organizationId,
            createdAt: { gte: quotedAtDate },
            status: { in: ['SCHEDULED', 'CONFIRMED', 'COMPLETED'] },
            OR: [
              ...(customerId ? [{ customerId }] : []),
              ...(leadId ? [{ leadId }] : []),
            ],
          },
          select: { id: true, status: true, createdAt: true },
        })
      : Promise.resolve([]),
    db.automationLog.findMany({
      where: {
        organizationId: params.organizationId,
        automationFlowId: params.flowId,
        createdAt: {
          gte: new Date(now.getTime() - params.config.contactLimits.windowHours * 3600_000),
        },
        ...(customerId || leadId
          ? {
              OR: [
                ...(customerId ? [{ customerId }] : []),
                ...(leadId ? [{ leadId }] : []),
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        stepName: true,
        result: true,
        executedAt: true,
        createdAt: true,
      },
    }),
  ]);

  const inboundMessagesSinceQuote = (conversation?.messages ?? [])
    .filter((m) => isInboundChatbotMessage(m) && m.createdAt.getTime() > quotedAtDate.getTime())
    .map((m) => ({
      id: m.id,
      text: m.message,
      occurredAt: m.createdAt.toISOString(),
    }));

  const staffReplies = (conversation?.messages ?? []).filter(
    (m) => isStaffReplyMessage(m) && m.createdAt.getTime() >= quotedAtDate.getTime(),
  );

  let latestInboundMs = conversation?.lastUserMessageAt ? conversation.lastUserMessageAt.getTime() : 0;
  for (const ident of identities) {
    if (ident.lastInboundAt && ident.lastInboundAt.getTime() > latestInboundMs) {
      latestInboundMs = ident.lastInboundAt.getTime();
    }
  }
  for (const m of inboundMessagesSinceQuote) {
    const ms = Date.parse(m.occurredAt);
    if (ms > latestInboundMs) latestInboundMs = ms;
  }

  const txEvents101: StandardizedTransactionEvent[] = [
    ...salesOrders.flatMap((o) =>
      normalizeSalesOrderEvents({
        id: o.id,
        organizationId: o.organizationId,
        customerId: o.customerId,
        branchId: o.branchId,
        code: o.code,
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        source: o.source,
        note: o.note,
        subtotal: Number(o.subtotal ?? 0),
        discount: Number(o.discount ?? 0),
        shippingFee: Number(o.shippingFee ?? 0),
        total: Number(o.total ?? 0),
        amountPaid: Number(o.amountPaid ?? 0),
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
        confirmedAt: o.confirmedAt,
        shippedAt: o.shippedAt,
        completedAt: o.completedAt,
        cancelledAt: o.cancelledAt,
        returnedAt: o.returnedAt,
        items: o.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          productName: it.productName,
          sku: it.sku,
          quantity: it.quantity,
          returnedQty: it.returnedQty,
          unitPrice: Number(it.unitPrice ?? 0),
          lineDiscount: Number(it.lineDiscount ?? 0),
          totalPrice: Number(it.totalPrice ?? 0),
        })),
        payments: o.payments.map((p) => ({
          id: p.id,
          kind: p.kind,
          amount: Number(p.amount ?? 0),
          method: p.method,
          transactionRef: p.transactionRef,
          paidAt: p.paidAt,
        })),
        returns: o.returns.map((r) => ({
          id: r.id,
          status: r.status,
          refundAmount: Number(r.refundAmount ?? 0),
          reason: r.reason,
          confirmedAt: r.confirmedAt,
          createdAt: r.createdAt,
        })),
      }),
    ),
    ...legacyOrders.flatMap((o) =>
      normalizeFinanceOrderEvents({
        id: o.id,
        organizationId: o.organizationId,
        customerId: o.customerId,
        leadId: o.leadId,
        branchId: o.branchId,
        orderNumber: o.orderNumber,
        status: o.status,
        subtotal: Number(o.subtotal ?? 0),
        discount: Number(o.discount ?? 0),
        total: Number(o.total ?? 0),
        note: o.note,
        orderedAt: o.orderedAt,
        items: o.items.map((it) => ({
          id: it.id,
          serviceId: it.serviceId,
          name: it.name,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice ?? 0),
          totalPrice: Number(it.totalPrice ?? 0),
        })),
        payments: o.payments.map((p) => ({
          id: p.id,
          amount: Number(p.amount ?? 0),
          method: p.method,
          status: p.status,
          reference: p.reference,
          paidAt: p.paidAt,
          createdAt: p.createdAt,
        })),
      }),
    ),
  ];

  const txStopDecision: TransactionPurchaseStopDecision = evaluateTransactionPurchaseStop({
    target: {
      quoteId: params.quote.quoteId,
      productRef: params.quote.productRef,
      leadId,
      customerId,
      quotedAt: params.quote.quotedAt,
      purchaseStopScope: params.config.purchaseStopScope,
    },
    events: txEvents101,
    now,
  });

  const hasPurchaseSinceQuote = txStopDecision.shouldStop;
  const purchasedProductRefs = txStopDecision.shouldStop
    ? txStopDecision.matchedProductRefs
    : [];

  const anyIdentityOptedOut = identities.some(
    (i) => i.optedOut || i.isBlocked || i.consentStatus === 'OPTED_OUT',
  );
  const suppressedChannelSet = new Set(suppressions.map((s) => s.channel));

  const candidateChannels: QuoteFollowUpChannel[] = [];
  const preferred = params.config.preferredChannel;
  const convChannel = normalizeChannelName(params.quote.channel ?? conversation?.channel);
  for (const ch of [preferred, convChannel, 'ZALO', 'MESSENGER', 'EMAIL', 'SMS'] as const) {
    if (ch && !candidateChannels.includes(ch)) candidateChannels.push(ch);
  }

  const eligibleChannels: QuoteFollowUpChannel[] = [];
  for (const ch of candidateChannels) {
    if (ch === 'EMAIL' && emailSuppressed) continue;
    if (suppressedChannelSet.has(ch as never)) continue;
    const res = await params.checkChannelEligibility({
      organizationId: params.organizationId,
      flowId: params.flowId,
      channel: ch,
      customerId,
      leadId,
      templateId: params.templateId ?? undefined,
    });
    if (res.eligible) {
      eligibleChannels.push(ch);
    }
  }

  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const sendsToday = await db.automationLog.count({
    where: {
      organizationId: params.organizationId,
      automationFlowId: params.flowId,
      createdAt: { gte: dayStart },
      status: { in: ['SENT', 'SUCCESS'] },
    },
  });

  const activeAttemptStatuses = new Set(['SENT', 'SUCCESS', 'PENDING', 'RUNNING']);
  const executedAttemptStatuses = new Set(['SENT', 'SUCCESS']);
  const customerAttempts = flowLogs.filter(
    (l) => l.id !== params.excludeLogId && activeAttemptStatuses.has(l.status),
  );
  const executedAttempts = customerAttempts.filter((l) => executedAttemptStatuses.has(l.status));
  const attemptsForQuote = customerAttempts.filter(
    (l) => asRecord(l.result).quoteId === params.quote.quoteId,
  ).length;
  const attemptsInWindow = customerAttempts.length;
  const latestExec = executedAttempts[0];
  const lastAttemptAt =
    (latestExec?.executedAt ?? latestExec?.createdAt)?.toISOString() ?? null;

  const complaint = detectComplaintSignal(
    inboundMessagesSinceQuote.map((m) => ({ text: m.text })),
  );

  return {
    facts: {
      leadOwnerEmployeeId: lead?.assignedToId ?? null,
      conversationStaffEmployeeId: conversation?.assignedEmployeeId ?? null,
      lastInboundAt: latestInboundMs > 0 ? new Date(latestInboundMs).toISOString() : null,
      inboundMessagesSinceQuote,
      hasPurchaseSinceQuote,
      purchasedProductRefs,
      hasAppointmentBookedSinceQuote: appointments.length > 0,
      optedOut: anyIdentityOptedOut || suppressions.length > 0 || Boolean(emailSuppressed),
      isBlocked: identities.some((i) => i.isBlocked),
      intents: complaint.isComplaint ? ['COMPLAINT_OR_SUPPORT'] : undefined,
      eligibleChannels,
      lastInteractedChannel: convChannel ?? normalizeChannelName(identities[0]?.channel),
      humanTakeover: Boolean(conversation?.humanTakeover),
      conversationStatus: conversation?.status ?? null,
      staffRepliedAfterQuoteAt: staffReplies[staffReplies.length - 1]?.createdAt.toISOString() ?? null,
      attemptsForQuote,
      attemptsInWindow,
      sendsToday,
      lastAttemptAt,
    },
    customerName: customer?.name ?? lead?.name ?? conversation?.visitorName ?? null,
    branchName: customer?.branch?.name ?? null,
    customerId,
    leadId,
    conversationId,
    transactionStopDecision: txStopDecision,
  };
}

/**
 * Hủy đúng các bản nháp / tác vụ hỏi giá bị ảnh hưởng khi phát sinh điều kiện dừng.
 * Với CUSTOMER_PURCHASED theo sự kiện 10.1: CHỈ hủy đúng cơ hội/sản phẩm khớp điều kiện mua,
 * KHÔNG dừng toàn bộ chăm sóc khác của khách; luôn lưu lý do hủy rõ ràng.
 */
export async function cancelPendingQuoteFollowUpRecords(
  db: QuoteFollowUpRuntimeDb,
  params: {
    organizationId: string;
    customerId?: string | null;
    leadId?: string | null;
    conversationId?: string | null;
    quoteId?: string | null;
    reason: QuoteFollowUpStopReason | string;
    detail?: string;
    queue?: PendingQueueLike;
    events?: StandardizedTransactionEvent[];
    purchaseStopScope?: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
    productRefs?: string[];
    targetLeadId?: string | null;
    eventIdempotencyKey?: string | null;
    sourceModel?: string | null;
    sourceEntityId?: string | null;
    cancellationReasonVi?: string | null;
  },
): Promise<{
  cancelledJobs: number;
  cancelledDraftLogs: number;
  cancelledTasks: number;
  preservedUnrelatedJobs: number;
  preservedUnrelatedDrafts: number;
  preservedUnrelatedTasks: number;
  cancellationReasons: Array<{
    targetType: 'JOB' | 'AUTOMATION_LOG' | 'CRM_TASK';
    targetId: string;
    stopReason: string;
    reasonDetail: string;
    eventIdempotencyKey: string | null;
  }>;
}> {
  const { organizationId, customerId, leadId, conversationId, quoteId, reason, detail, queue } =
    params;
  let cancelledJobs = 0;
  let preservedUnrelatedJobs = 0;
  let cancelledDraftLogs = 0;
  let preservedUnrelatedDrafts = 0;
  let cancelledTasks = 0;
  let preservedUnrelatedTasks = 0;
  const cancellationReasons: Array<{
    targetType: 'JOB' | 'AUTOMATION_LOG' | 'CRM_TASK';
    targetId: string;
    stopReason: string;
    reasonDetail: string;
    eventIdempotencyKey: string | null;
  }> = [];

  const scopeEvents = params.events ?? [];
  const hasScopedPurchaseContext =
    reason === 'CUSTOMER_PURCHASED' &&
    !quoteId &&
    (scopeEvents.length > 0 ||
      Boolean(params.productRefs?.length) ||
      Boolean(params.targetLeadId));
  const effectiveScope = params.purchaseStopScope ?? 'MATCHING_PRODUCT_OR_UNKNOWN';

  const matchesScopedOpportunity = (cand: {
    quoteId?: string | null;
    productRef?: string | null;
    quotedAt?: string | null;
    leadId?: string | null;
    customerId?: string | null;
  }): { match: boolean; detailVi: string; eventKey: string | null } => {
    if (!hasScopedPurchaseContext) {
      return {
        match: true,
        detailVi: params.cancellationReasonVi ?? detail ?? String(reason),
        eventKey: params.eventIdempotencyKey ?? null,
      };
    }

    if (scopeEvents.length > 0) {
      const evalRes = evaluateTransactionPurchaseStop({
        target: {
          quoteId: cand.quoteId,
          productRef: cand.productRef,
          leadId: cand.leadId,
          customerId: cand.customerId ?? customerId,
          quotedAt: cand.quotedAt ?? new Date(0).toISOString(),
          purchaseStopScope: effectiveScope,
        },
        events: scopeEvents,
      });
      return {
        match: evalRes.shouldStop,
        detailVi:
          evalRes.cancellationReasonVi ??
          params.cancellationReasonVi ??
          detail ??
          String(reason),
        eventKey: evalRes.matchedEventIdempotencyKey ?? params.eventIdempotencyKey ?? null,
      };
    }

    if (
      effectiveScope !== 'ANY_PURCHASE_AFTER_QUOTE' &&
      params.targetLeadId &&
      cand.leadId &&
      cand.leadId !== params.targetLeadId
    ) {
      return { match: false, detailVi: '', eventKey: null };
    }

    if (
      effectiveScope !== 'ANY_PURCHASE_AFTER_QUOTE' &&
      params.productRefs?.length &&
      cand.productRef
    ) {
      const targetNorm = cand.productRef.trim().toLowerCase();
      const hit = params.productRefs.some((p) => {
        const clean = p.trim().toLowerCase();
        return clean === targetNorm || clean.includes(targetNorm) || targetNorm.includes(clean);
      });
      if (!hit) return { match: false, detailVi: '', eventKey: null };
    }

    return {
      match: true,
      detailVi: params.cancellationReasonVi ?? detail ?? String(reason),
      eventKey: params.eventIdempotencyKey ?? null,
    };
  };

  if (queue) {
    try {
      const pendingJobs = await queue.getJobs(['delayed', 'waiting'], 0, 200);
      for (const job of pendingJobs) {
        const d = asRecord(job.data);
        if (d.organizationId !== organizationId) continue;
        if (d.scenario !== QUOTE_FOLLOWUP_SCENARIO_CODE) continue;
        const jq = asRecord(d.quoteEvent);
        const matchesCustomer = Boolean(customerId) && d.customerId === customerId;
        const matchesLead = Boolean(leadId) && d.leadId === leadId;
        const matchesConv = Boolean(conversationId) && jq.conversationId === conversationId;
        const matchesQuote = Boolean(quoteId) && jq.quoteId === quoteId;
        if (!(matchesCustomer || matchesLead || matchesConv || matchesQuote)) continue;

        const scoped = matchesScopedOpportunity({
          quoteId: typeof jq.quoteId === 'string' ? jq.quoteId : null,
          productRef: typeof jq.productRef === 'string' ? jq.productRef : null,
          quotedAt: typeof jq.quotedAt === 'string' ? jq.quotedAt : null,
          leadId: typeof d.leadId === 'string' ? d.leadId : null,
          customerId: typeof d.customerId === 'string' ? d.customerId : null,
        });
        if (!scoped.match) {
          preservedUnrelatedJobs += 1;
          continue;
        }
        await job.remove();
        cancelledJobs += 1;
        cancellationReasons.push({
          targetType: 'JOB',
          targetId: String(job.id ?? d.idempotencyKey ?? 'job'),
          stopReason: String(reason),
          reasonDetail: scoped.detailVi,
          eventIdempotencyKey: scoped.eventKey,
        });
      }
    } catch {
      // Queue unavailable or job locked — runtime re-check before action still blocks execution
    }
  }

  const cancelledTaskIds = new Set<string>();
  const preservedTaskIds = new Set<string>();

  if (customerId || leadId || quoteId) {
    const pendingLogs = await db.automationLog.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        automationFlow: { triggerType: 'NO_REPLY' },
        ...(customerId || leadId
          ? {
              OR: [
                ...(customerId ? [{ customerId }] : []),
                ...(leadId ? [{ leadId }] : []),
              ],
            }
          : {}),
      },
      select: { id: true, customerId: true, leadId: true, result: true },
    });

    for (const log of pendingLogs) {
      const meta = asRecord(log.result);
      if (quoteId && meta.quoteId && meta.quoteId !== quoteId) continue;
      if (
        meta.scenario !== QUOTE_FOLLOWUP_SCENARIO_CODE &&
        meta.isDraft !== true &&
        !meta.quoteId
      ) {
        continue;
      }

      const qEv = asRecord(meta.quoteEvent);
      const taskId = typeof meta.taskId === 'string' ? meta.taskId : null;
      const scoped = matchesScopedOpportunity({
        quoteId:
          typeof meta.quoteId === 'string'
            ? meta.quoteId
            : typeof qEv.quoteId === 'string'
              ? qEv.quoteId
              : null,
        productRef: typeof qEv.productRef === 'string' ? qEv.productRef : null,
        quotedAt: typeof qEv.quotedAt === 'string' ? qEv.quotedAt : null,
        leadId: log.leadId,
        customerId: log.customerId,
      });

      if (!scoped.match) {
        preservedUnrelatedDrafts += 1;
        if (taskId) preservedTaskIds.add(taskId);
        continue;
      }

      const cancelledAt = new Date().toISOString();
      await db.automationLog.update({
        where: { id: log.id },
        data: {
          status: 'SKIPPED',
          executedAt: new Date(),
          result: {
            ...meta,
            cancelled: true,
            stopReason: reason,
            cancellationReasonVi: scoped.detailVi,
            detail: detail ?? scoped.detailVi ?? null,
            eventIdempotencyKey: scoped.eventKey,
            sourceModel: params.sourceModel ?? null,
            sourceEntityId: params.sourceEntityId ?? null,
            matchedProductRefs: params.productRefs ?? null,
            cancelledAt,
          } as Prisma.InputJsonValue,
        },
      });
      cancelledDraftLogs += 1;
      cancellationReasons.push({
        targetType: 'AUTOMATION_LOG',
        targetId: log.id,
        stopReason: String(reason),
        reasonDetail: scoped.detailVi,
        eventIdempotencyKey: scoped.eventKey,
      });

      if (taskId) cancelledTaskIds.add(taskId);
    }

    if (cancelledTaskIds.size > 0) {
      for (const tid of cancelledTaskIds) {
        const res = await db.crmTask.updateMany({
          where: { id: tid, organizationId, status: 'OPEN' },
          data: { status: 'CANCELLED' },
        });
        if (res.count > 0) {
          cancelledTasks += res.count;
          cancellationReasons.push({
            targetType: 'CRM_TASK',
            targetId: tid,
            stopReason: String(reason),
            reasonDetail: params.cancellationReasonVi ?? detail ?? String(reason),
            eventIdempotencyKey: params.eventIdempotencyKey ?? null,
          });
        }
      }
    }

    if (hasScopedPurchaseContext) {
      const openTasks = await db.crmTask.findMany({
        where: {
          organizationId,
          status: 'OPEN',
          source: { in: [...QUOTE_TASK_SOURCES] },
          OR: [
            ...(customerId ? [{ customerId }] : []),
            ...(leadId ? [{ leadId }] : []),
          ],
        },
        select: { id: true, leadId: true, customerId: true, title: true },
      });
      for (const task of openTasks) {
        if (cancelledTaskIds.has(task.id) || preservedTaskIds.has(task.id)) continue;
        const leadMatches = !params.targetLeadId || !task.leadId || task.leadId === params.targetLeadId;
        const prodMatch = params.productRefs?.some((p) =>
          task.title.toLowerCase().includes(p.trim().toLowerCase()),
        );
        if (leadMatches && (!params.productRefs?.length || prodMatch)) {
          await db.crmTask.updateMany({
            where: { id: task.id, organizationId, status: 'OPEN' },
            data: { status: 'CANCELLED' },
          });
          cancelledTasks += 1;
          cancellationReasons.push({
            targetType: 'CRM_TASK',
            targetId: task.id,
            stopReason: String(reason),
            reasonDetail: params.cancellationReasonVi ?? detail ?? String(reason),
            eventIdempotencyKey: params.eventIdempotencyKey ?? null,
          });
        } else {
          preservedUnrelatedTasks += 1;
        }
      }
    } else if (customerId || leadId) {
      const updatedTasks = await db.crmTask.updateMany({
        where: {
          organizationId,
          status: 'OPEN',
          source: { in: [...QUOTE_TASK_SOURCES] },
          id: { notIn: [...cancelledTaskIds, ...preservedTaskIds] },
          OR: [
            ...(customerId ? [{ customerId }] : []),
            ...(leadId ? [{ leadId }] : []),
          ],
        },
        data: { status: 'CANCELLED' },
      });
      cancelledTasks += updatedTasks.count;
    }
  }

  return {
    cancelledJobs,
    cancelledDraftLogs,
    cancelledTasks,
    preservedUnrelatedJobs,
    preservedUnrelatedDrafts,
    preservedUnrelatedTasks,
    cancellationReasons,
  };
}

async function resolveAssigneeForTask(
  db: QuoteFollowUpRuntimeDb,
  organizationId: string,
  config: QuoteFollowUpScenarioConfig,
  candidateEmployeeId: string | null,
): Promise<string | null> {
  if (candidateEmployeeId) return candidateEmployeeId;
  if (config.assigneePolicy !== 'ROUND_ROBIN') return null;

  const rule = await db.leadAssignmentRule.findFirst({
    where: { organizationId, isActive: true },
  });
  const pool = await db.employee.findMany({
    where: { organizationId, isActive: true },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (!pool.length) return null;
  const idx = rule ? (rule.lastIndex + 1) % pool.length : 0;
  const selected = pool[idx]!;
  if (rule) {
    await db.leadAssignmentRule.update({
      where: { id: rule.id },
      data: { lastIndex: idx },
    });
  }
  return selected.id;
}

async function createIdempotentQuoteCrmTask(
  db: QuoteFollowUpRuntimeDb,
  params: {
    organizationId: string;
    customerId: string | null;
    leadId: string | null;
    assigneeId: string | null;
    title: string;
    source: (typeof QUOTE_TASK_SOURCES)[number];
    dueInMinutes?: number;
  },
) {
  const existing = await db.crmTask.findFirst({
    where: {
      organizationId: params.organizationId,
      status: 'OPEN',
      source: params.source,
      ...(params.customerId ? { customerId: params.customerId } : {}),
      ...(params.leadId ? { leadId: params.leadId } : {}),
    },
    select: { id: true },
  });
  if (existing) {
    return { taskId: existing.id, reused: true };
  }
  const created = await db.crmTask.create({
    data: {
      organizationId: params.organizationId,
      customerId: params.customerId ?? undefined,
      leadId: params.leadId ?? undefined,
      assigneeId: params.assigneeId ?? undefined,
      title: params.title,
      dueAt: new Date(Date.now() + (params.dueInMinutes ?? 60) * 60_000),
      source: params.source,
    },
  });
  return { taskId: created.id, reused: false };
}

/**
 * Thực thi kịch bản "hỏi giá rồi im" ở thời điểm job chạy:
 * - Chống trùng bằng idempotencyKey + claim RUNNING.
 * - Kiểm tra lại điều kiện & quyền kênh trực tiếp ngay trước hành động.
 * - Tự hủy tác vụ chờ khi phát sinh điều kiện dừng.
 */
export async function executeQuoteFollowUpRun(
  db: QuoteFollowUpRuntimeDb,
  params: {
    job: QuoteFollowUpJobPayload;
    checkChannelEligibility: QuoteFollowUpEligibilityChecker;
    sendViaChannel: QuoteFollowUpChannelSender;
    rescheduleJob?: (nextEligibleAtIso: string) => Promise<void>;
    queue?: PendingQueueLike;
    now?: Date;
  },
) {
  const { job, checkChannelEligibility, sendViaChannel, rescheduleJob, queue } = params;
  const now = params.now ?? new Date();
  const attemptNumber = job.attemptNumber ?? 1;
  const idempotencyKey =
    job.idempotencyKey ?? buildQuoteFollowUpIdempotencyKey(job.flowId, job.quoteEvent.quoteId, attemptNumber);

  const existing = await db.automationLog.findUnique({
    where: {
      organizationId_idempotencyKey: {
        organizationId: job.organizationId,
        idempotencyKey,
      },
    },
  });
  if (existing && existing.status !== 'FAILED') {
    return { skipped: true, reason: 'idempotent', existingLogId: existing.id, status: existing.status };
  }

  const flow = await db.automationFlow.findFirst({
    where: { id: job.flowId, organizationId: job.organizationId },
    include: { messageTemplate: true },
  });
  if (!flow || !flow.isActive || flow.isPaused) {
    return { skipped: true, reason: 'flow_inactive' };
  }

  const rawCfg = asRecord(flow.triggerConfig);
  const config = normalizeQuoteFollowUpConfig({
    ...asRecord(rawCfg.quoteFollowUp),
    delayMinutes: flow.delayMinutes,
    waitMinutes: asRecord(rawCfg.quoteFollowUp).waitMinutes ?? flow.delayMinutes,
    quietHoursStart: flow.quietHoursStart,
    quietHoursEnd: flow.quietHoursEnd,
    ...(job.overrideExecutionMode ? { executionMode: job.overrideExecutionMode } : {}),
  });

  // Guard: Không tự bật cho khách cũ trước thời điểm kích hoạt flow
  const activatedAtStr =
    typeof rawCfg.activatedAt === 'string' ? rawCfg.activatedAt : flow.createdAt.toISOString();
  if (!job.allowPreActivation && Date.parse(job.quoteEvent.quotedAt) < Date.parse(activatedAtStr)) {
    return { skipped: true, reason: 'pre_activation_quote_excluded' };
  }

  const loaded = await loadLiveQuoteFollowUpFacts(db, {
    organizationId: job.organizationId,
    flowId: flow.id,
    config,
    quote: job.quoteEvent,
    customerId: job.customerId,
    leadId: job.leadId,
    checkChannelEligibility,
    templateId: flow.messageTemplateId,
    now,
  });

  const readiness = evaluateQuoteFollowUpReadiness({
    config,
    quote: job.quoteEvent,
    facts: loaded.facts,
    now,
  });

  if (readiness.decision === 'STOP') {
    const cancelSummary = await cancelPendingQuoteFollowUpRecords(db, {
      organizationId: job.organizationId,
      customerId: loaded.customerId,
      leadId: loaded.leadId,
      conversationId: loaded.conversationId,
      quoteId: job.quoteEvent.quoteId,
      reason: readiness.stopReasons[0] ?? 'CUSTOMER_REPLIED',
      detail: readiness.evidence.matchedDetails.join('; '),
      queue,
    });
    const log = await db.automationLog.upsert({
      where: {
        organizationId_idempotencyKey: {
          organizationId: job.organizationId,
          idempotencyKey,
        },
      },
      create: {
        organizationId: job.organizationId,
        automationFlowId: flow.id,
        customerId: loaded.customerId ?? undefined,
        leadId: loaded.leadId ?? undefined,
        channel: readiness.resolvedChannel ?? undefined,
        status: 'SKIPPED',
        stepName: 'quote_followup_stopped',
        idempotencyKey,
        executedAt: now,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          stopReasons: readiness.stopReasons,
          readiness,
          cancelSummary,
        } as unknown as Prisma.InputJsonValue,
      },
      update: {
        status: 'SKIPPED',
        executedAt: now,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          stopReasons: readiness.stopReasons,
          readiness,
          cancelSummary,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      stopped: true,
      stopReasons: readiness.stopReasons,
      logId: log.id,
      ...cancelSummary,
    };
  }

  if (readiness.decision === 'DEFER_WAIT' || readiness.decision === 'DEFER_QUIET_HOURS') {
    if (rescheduleJob && readiness.nextEligibleAt) {
      await rescheduleJob(readiness.nextEligibleAt);
    }
    return {
      deferred: true,
      decision: readiness.decision,
      nextEligibleAt: readiness.nextEligibleAt,
    };
  }

  if (readiness.decision === 'SKIP_LIMIT') {
    const log = await db.automationLog.upsert({
      where: {
        organizationId_idempotencyKey: {
          organizationId: job.organizationId,
          idempotencyKey,
        },
      },
      create: {
        organizationId: job.organizationId,
        automationFlowId: flow.id,
        customerId: loaded.customerId ?? undefined,
        leadId: loaded.leadId ?? undefined,
        channel: readiness.resolvedChannel ?? undefined,
        status: 'SKIPPED',
        stepName: 'quote_followup_limit',
        idempotencyKey,
        executedAt: now,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          limitReason: readiness.limitReason,
          readiness,
        } as unknown as Prisma.InputJsonValue,
      },
      update: {
        status: 'SKIPPED',
        executedAt: now,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          limitReason: readiness.limitReason,
          readiness,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return { skipped: true, reason: readiness.limitReason, logId: log.id };
  }

  const renderedContent = renderQuoteFollowUpMessage(flow.messageTemplate?.body, {
    customerName: loaded.customerName,
    productRef: job.quoteEvent.productRef,
    branchName: loaded.branchName,
  });

  const assigneeId = await resolveAssigneeForTask(
    db,
    job.organizationId,
    config,
    readiness.resolvedAssigneeEmployeeId,
  );

  // Chế độ mặc định an toàn: chuẩn bị bản nháp chờ duyệt
  if (readiness.decision === 'READY_DRAFT') {
    const taskRes = await createIdempotentQuoteCrmTask(db, {
      organizationId: job.organizationId,
      customerId: loaded.customerId,
      leadId: loaded.leadId,
      assigneeId,
      title: `Duyệt tin nhắn nhắc báo giá: ${loaded.customerName ?? 'Khách hàng'}`,
      source: 'quote_followup_draft',
      dueInMinutes: 60,
    });

    const draftLog = await db.automationLog.upsert({
      where: {
        organizationId_idempotencyKey: {
          organizationId: job.organizationId,
          idempotencyKey,
        },
      },
      create: {
        organizationId: job.organizationId,
        automationFlowId: flow.id,
        customerId: loaded.customerId ?? undefined,
        leadId: loaded.leadId ?? undefined,
        channel: (readiness.resolvedChannel ?? flow.channel ?? 'ZALO') as never,
        renderedContent,
        status: 'PENDING',
        stepName: 'quote_followup_draft',
        idempotencyKey,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          isDraft: true,
          awaitingApproval: true,
          quoteId: job.quoteEvent.quoteId,
          quoteEvent: job.quoteEvent,
          resolvedChannel: readiness.resolvedChannel,
          assigneeEmployeeId: assigneeId,
          taskId: taskRes.taskId,
          readiness,
        } as unknown as Prisma.InputJsonValue,
      },
      update: {
        renderedContent,
        status: 'PENDING',
      },
    });

    return {
      drafted: true,
      logId: draftLog.id,
      taskId: taskRes.taskId,
      assigneeEmployeeId: assigneeId,
      resolvedChannel: readiness.resolvedChannel,
    };
  }

  // Giao việc cho nhân viên khi cấu hình chỉ tạo task hoặc không có kênh gửi hợp lệ
  if (readiness.decision === 'CREATE_STAFF_TASK' || !readiness.resolvedChannel) {
    const taskRes = await createIdempotentQuoteCrmTask(db, {
      organizationId: job.organizationId,
      customerId: loaded.customerId,
      leadId: loaded.leadId,
      assigneeId,
      title: `Nhân viên chăm sóc khách hỏi giá rồi im: ${loaded.customerName ?? 'Khách hàng'}`,
      source: 'quote_followup_automation',
      dueInMinutes: 60,
    });

    const taskLog = await db.automationLog.upsert({
      where: {
        organizationId_idempotencyKey: {
          organizationId: job.organizationId,
          idempotencyKey,
        },
      },
      create: {
        organizationId: job.organizationId,
        automationFlowId: flow.id,
        customerId: loaded.customerId ?? undefined,
        leadId: loaded.leadId ?? undefined,
        status: 'SUCCESS',
        stepName: 'CREATE_TASK',
        idempotencyKey,
        executedAt: now,
        renderedContent,
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          taskId: taskRes.taskId,
          reusedTask: taskRes.reused,
          assigneeEmployeeId: assigneeId,
          fallbackFromIneligibleChannel: true,
          readiness,
        } as unknown as Prisma.InputJsonValue,
      },
      update: {
        status: 'SUCCESS',
        executedAt: now,
      },
    });

    return {
      taskCreated: true,
      logId: taskLog.id,
      taskId: taskRes.taskId,
      assigneeEmployeeId: assigneeId,
    };
  }

  // READY_SEND: Claim RUNNING trước khi gọi nhà cung cấp để chống gửi trùng song song
  let claimedLogId: string;
  try {
    const claimed = existing
      ? await db.automationLog.update({
          where: { id: existing.id },
          data: { status: 'RUNNING' },
        })
      : await db.automationLog.create({
          data: {
            organizationId: job.organizationId,
            automationFlowId: flow.id,
            customerId: loaded.customerId ?? undefined,
            leadId: loaded.leadId ?? undefined,
            channel: readiness.resolvedChannel as never,
            renderedContent,
            status: 'RUNNING',
            stepName: 'quote_followup_send',
            idempotencyKey,
            result: {
              scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
              quoteId: job.quoteEvent.quoteId,
              claimedAt: now.toISOString(),
            } as unknown as Prisma.InputJsonValue,
          },
        });
    claimedLogId = claimed.id;
  } catch {
    return { skipped: true, reason: 'concurrent_claim' };
  }

  // Kiểm tra lại điều kiện & quyền kênh NGAY TRƯỚC khi gửi
  const preSendNow = params.now ?? new Date();
  const preSendCheck = await loadLiveQuoteFollowUpFacts(db, {
    organizationId: job.organizationId,
    flowId: flow.id,
    config,
    quote: job.quoteEvent,
    customerId: loaded.customerId,
    leadId: loaded.leadId,
    checkChannelEligibility,
    templateId: flow.messageTemplateId,
    excludeLogId: claimedLogId,
    now: preSendNow,
  });
  const preSendReadiness = evaluateQuoteFollowUpReadiness({
    config,
    quote: job.quoteEvent,
    facts: preSendCheck.facts,
    now: preSendNow,
  });

  if (preSendReadiness.decision !== 'READY_SEND' || !preSendReadiness.resolvedChannel) {
    let cancelSummary: Awaited<ReturnType<typeof cancelPendingQuoteFollowUpRecords>> | null = null;
    if (preSendReadiness.decision === 'STOP') {
      cancelSummary = await cancelPendingQuoteFollowUpRecords(db, {
        organizationId: job.organizationId,
        customerId: loaded.customerId,
        leadId: loaded.leadId,
        conversationId: loaded.conversationId,
        quoteId: job.quoteEvent.quoteId,
        reason: preSendReadiness.stopReasons[0] ?? 'CUSTOMER_REPLIED',
        detail: preSendReadiness.evidence.matchedDetails.join('; '),
        eventIdempotencyKey: preSendCheck.transactionStopDecision?.matchedEventIdempotencyKey,
        cancellationReasonVi: preSendCheck.transactionStopDecision?.cancellationReasonVi,
        queue,
      });
    }
    await db.automationLog.update({
      where: { id: claimedLogId },
      data: {
        status: 'SKIPPED',
        executedAt: new Date(),
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          abortedBeforeSend: true,
          preSendDecision: preSendReadiness.decision,
          stopReasons: preSendReadiness.stopReasons,
          cancellationReasonVi:
            preSendCheck.transactionStopDecision?.cancellationReasonVi ??
            preSendReadiness.evidence.matchedDetails.join('; '),
          eventIdempotencyKey:
            preSendCheck.transactionStopDecision?.matchedEventIdempotencyKey ?? null,
          cancelSummary,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    if (preSendReadiness.decision === 'CREATE_STAFF_TASK') {
      const taskRes = await createIdempotentQuoteCrmTask(db, {
        organizationId: job.organizationId,
        customerId: loaded.customerId,
        leadId: loaded.leadId,
        assigneeId,
        title: `Nhân viên chăm sóc khách hỏi giá (kênh chuyển sang task): ${loaded.customerName ?? 'Khách hàng'}`,
        source: 'quote_followup_automation',
        dueInMinutes: 60,
      });
      return {
        abortedBeforeSend: true,
        fallbackTaskId: taskRes.taskId,
        decision: preSendReadiness.decision,
      };
    }
    return {
      abortedBeforeSend: true,
      stopped: preSendReadiness.decision === 'STOP',
      stopReasons: preSendReadiness.stopReasons,
      decision: preSendReadiness.decision,
    };
  }

  const targetChannel = preSendReadiness.resolvedChannel;
  const sendRes = await sendViaChannel({
    organizationId: job.organizationId,
    flowId: flow.id,
    channel: targetChannel,
    customerId: loaded.customerId,
    leadId: loaded.leadId,
    conversationId: loaded.conversationId,
    renderedContent,
    templateId: flow.messageTemplateId,
    quoteId: job.quoteEvent.quoteId,
    idempotencyKey,
  });

  if (!sendRes.success) {
    let fallbackTaskId: string | null = null;
    if (!sendRes.retryable && config.fallbackToStaffTask) {
      const taskRes = await createIdempotentQuoteCrmTask(db, {
        organizationId: job.organizationId,
        customerId: loaded.customerId,
        leadId: loaded.leadId,
        assigneeId,
        title: `Gửi nhắc báo giá thất bại (${sendRes.reasonCode ?? 'ERROR'}) — cần xử lý: ${loaded.customerName ?? 'Khách hàng'}`,
        source: 'quote_followup_automation',
        dueInMinutes: 60,
      });
      fallbackTaskId = taskRes.taskId;
    }
    await db.automationLog.update({
      where: { id: claimedLogId },
      data: {
        status: 'FAILED',
        executedAt: new Date(),
        result: {
          scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
          quoteId: job.quoteEvent.quoteId,
          channel: targetChannel,
          reasonCode: sendRes.reasonCode ?? 'SEND_FAILED',
          error: sendRes.message ?? 'Gửi thất bại',
          retryable: Boolean(sendRes.retryable),
          fallbackTaskId,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      sent: false,
      failed: true,
      logId: claimedLogId,
      reasonCode: sendRes.reasonCode,
      fallbackTaskId,
    };
  }

  const sentAt = new Date();
  await db.automationLog.update({
    where: { id: claimedLogId },
    data: {
      status: 'SENT',
      executedAt: sentAt,
      channel: targetChannel as never,
      renderedContent,
      result: {
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        quoteId: job.quoteEvent.quoteId,
        channel: targetChannel,
        providerMessageId: sendRes.messageId ?? null,
        providerMode: sendRes.providerMode ?? 'LIVE',
        sent: true,
        readiness: preSendReadiness,
      } as unknown as Prisma.InputJsonValue,
    },
  });

  if (loaded.customerId || loaded.leadId) {
    await db.messagingContactIdentity.updateMany({
      where: {
        organizationId: job.organizationId,
        channel: targetChannel as never,
        mergedIntoId: null,
        OR: [
          ...(loaded.customerId ? [{ customerId: loaded.customerId }] : []),
          ...(loaded.leadId ? [{ leadId: loaded.leadId }] : []),
        ],
      },
      data: { lastOutboundAt: sentAt },
    });
  }

  return {
    sent: true,
    logId: claimedLogId,
    channel: targetChannel,
    messageId: sendRes.messageId ?? null,
  };
}

/**
 * Duyệt và gửi một bản nháp `quote_followup_draft` đang ở trạng thái PENDING:
 * luôn kiểm tra lại 5 điều kiện dừng và quyền kênh ngay trước khi gửi.
 */
export async function approveAndSendQuoteFollowUpDraft(
  db: QuoteFollowUpRuntimeDb,
  params: {
    organizationId: string;
    draftLogId: string;
    checkChannelEligibility: QuoteFollowUpEligibilityChecker;
    sendViaChannel: QuoteFollowUpChannelSender;
    queue?: PendingQueueLike;
    now?: Date;
  },
) {
  const evalNow = params.now ?? new Date();
  const draft = await db.automationLog.findFirst({
    where: {
      id: params.draftLogId,
      organizationId: params.organizationId,
      stepName: 'quote_followup_draft',
    },
    include: { automationFlow: true },
  });
  if (!draft) {
    return { ok: false, reason: 'draft_not_found' };
  }
  if (draft.status !== 'PENDING') {
    return { ok: false, reason: 'draft_not_pending', status: draft.status };
  }

  const meta = asRecord(draft.result);
  const quoteEvent = asRecord(meta.quoteEvent) as unknown as QuoteEventFact;
  if (!quoteEvent || !quoteEvent.quotedAt) {
    return { ok: false, reason: 'missing_quote_event' };
  }

  const rawCfg = asRecord(draft.automationFlow.triggerConfig);
  const config = normalizeQuoteFollowUpConfig({
    ...asRecord(rawCfg.quoteFollowUp),
    executionMode: 'AUTO_SEND_WHEN_ELIGIBLE',
    quietHoursStart: draft.automationFlow.quietHoursStart,
    quietHoursEnd: draft.automationFlow.quietHoursEnd,
  });

  const loaded = await loadLiveQuoteFollowUpFacts(db, {
    organizationId: params.organizationId,
    flowId: draft.automationFlowId,
    config,
    quote: quoteEvent,
    customerId: draft.customerId,
    leadId: draft.leadId,
    checkChannelEligibility: params.checkChannelEligibility,
    templateId: draft.automationFlow.messageTemplateId,
    excludeLogId: draft.id,
    now: evalNow,
  });

  const readiness: QuoteFollowUpReadinessResult = evaluateQuoteFollowUpReadiness({
    config,
    quote: quoteEvent,
    facts: loaded.facts,
    now: evalNow,
  });

  if (readiness.decision === 'STOP') {
    const cancelSummary = await cancelPendingQuoteFollowUpRecords(db, {
      organizationId: params.organizationId,
      customerId: draft.customerId,
      leadId: draft.leadId,
      conversationId: loaded.conversationId,
      quoteId: quoteEvent.quoteId,
      reason: readiness.stopReasons[0] ?? 'CUSTOMER_REPLIED',
      detail: readiness.evidence.matchedDetails.join('; '),
      eventIdempotencyKey: loaded.transactionStopDecision?.matchedEventIdempotencyKey,
      cancellationReasonVi: loaded.transactionStopDecision?.cancellationReasonVi,
      queue: params.queue,
    });
    return { ok: false, stopped: true, stopReasons: readiness.stopReasons, cancelSummary };
  }

  if (readiness.decision !== 'READY_SEND' || !readiness.resolvedChannel) {
    return { ok: false, reason: readiness.decision, limitReason: readiness.limitReason };
  }

  // Kiểm tra lại ngay trước outbound (chống race khi khách mua sát thời điểm gửi)
  const immediateRecheckNow = new Date();
  const immediateLoaded = await loadLiveQuoteFollowUpFacts(db, {
    organizationId: params.organizationId,
    flowId: draft.automationFlowId,
    config,
    quote: quoteEvent,
    customerId: draft.customerId,
    leadId: draft.leadId,
    checkChannelEligibility: params.checkChannelEligibility,
    templateId: draft.automationFlow.messageTemplateId,
    excludeLogId: draft.id,
    now: immediateRecheckNow,
  });
  const immediateReadiness = evaluateQuoteFollowUpReadiness({
    config,
    quote: quoteEvent,
    facts: immediateLoaded.facts,
    now: immediateRecheckNow,
  });
  if (immediateReadiness.decision === 'STOP') {
    const cancelSummary = await cancelPendingQuoteFollowUpRecords(db, {
      organizationId: params.organizationId,
      customerId: draft.customerId,
      leadId: draft.leadId,
      conversationId: immediateLoaded.conversationId,
      quoteId: quoteEvent.quoteId,
      reason: immediateReadiness.stopReasons[0] ?? 'CUSTOMER_REPLIED',
      detail: immediateReadiness.evidence.matchedDetails.join('; '),
      eventIdempotencyKey: immediateLoaded.transactionStopDecision?.matchedEventIdempotencyKey,
      cancellationReasonVi: immediateLoaded.transactionStopDecision?.cancellationReasonVi,
      queue: params.queue,
    });
    return {
      ok: false,
      abortedBeforeSend: true,
      stopped: true,
      stopReasons: immediateReadiness.stopReasons,
      cancelSummary,
    };
  }

  const content = draft.renderedContent || 'Xin chào anh/chị';
  const sendRes = await params.sendViaChannel({
    organizationId: params.organizationId,
    flowId: draft.automationFlowId,
    channel: readiness.resolvedChannel,
    customerId: draft.customerId,
    leadId: draft.leadId,
    conversationId: loaded.conversationId,
    renderedContent: content,
    templateId: draft.automationFlow.messageTemplateId,
    quoteId: quoteEvent.quoteId,
    idempotencyKey: draft.idempotencyKey ?? `draft:${draft.id}`,
  });

  if (!sendRes.success) {
    return { ok: false, reason: sendRes.reasonCode ?? 'SEND_FAILED', message: sendRes.message };
  }

  const now = new Date();
  await db.automationLog.update({
    where: { id: draft.id },
    data: {
      status: 'SENT',
      executedAt: now,
      channel: readiness.resolvedChannel as never,
      result: {
        ...meta,
        awaitingApproval: false,
        approvedAndSentAt: now.toISOString(),
        providerMessageId: sendRes.messageId ?? null,
      } as unknown as Prisma.InputJsonValue,
    },
  });

  const taskId = typeof meta.taskId === 'string' ? meta.taskId : null;
  if (taskId) {
    await db.crmTask.updateMany({
      where: { id: taskId, organizationId: params.organizationId, status: 'OPEN' },
      data: { status: 'DONE' },
    });
  }

  return {
    ok: true,
    sent: true,
    logId: draft.id,
    channel: readiness.resolvedChannel,
    messageId: sendRes.messageId ?? null,
  };
}
