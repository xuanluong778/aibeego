import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  approveAndSendQuoteFollowUpDraft,
  cancelPendingQuoteFollowUpRecords,
  MessageChannel,
  MessagingChannelAccountStatus,
  MessagingProviderKind,
  Prisma,
  type QuoteFollowUpChannel,
  type QuoteFollowUpChannelEligibilityResult,
  type QuoteFollowUpJobPayload,
  type QuoteFollowUpSendResult,
} from '@marketingspa/database';
import {
  analyzeVietnameseCustomerMessage,
  buildQuoteFollowUpIdempotencyKey,
  classifyTransactionDomain,
  detectComplaintSignal,
  isQuoteOutboundText,
  normalizeFinanceOrderEvents,
  normalizeQuoteFollowUpConfig,
  normalizeSalesOrderEvents,
  QUOTE_FOLLOWUP_SCENARIO_CODE,
  reconstructCustomerOrdersFromEvents,
  sanitizeBullJobId,
  sendMessengerHttp,
  sendZaloOaHttp,
  type QuoteEventFact,
  type QuoteFollowUpStopReason,
  type StandardizedTransactionEvent,
  type TransactionSourceModel,
} from '@marketingspa/shared';
import type { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MessagingEligibilityService } from '../messaging/messaging-eligibility.service';
import { ChannelConnectionsService } from '../messaging/channel-connections.service';
import { QueueEnqueueService } from '../common/services/queue-enqueue.service';
import { AUTOMATION_MESSAGE_QUEUE } from '../queue/queue.constants';
import { redactForAudit } from '../common/utils/token-security.util';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

@Injectable()
export class QuoteFollowUpService {
  private readonly logger = new Logger(QuoteFollowUpService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly eligibility: MessagingEligibilityService,
    private readonly channelConnections: ChannelConnectionsService,
    private readonly queueEnqueue: QueueEnqueueService,
    @Inject(AUTOMATION_MESSAGE_QUEUE) private readonly queue: Queue,
  ) {}

  /**
   * Khi có tin nhắn outbound mới: kiểm tra có phải báo giá không và lập lịch theo dõi
   * chỉ cho các flow hỏi giá đã duyệt (KHÔNG backfill khách cũ trước activatedAt).
   */
  async handleOutboundMessageForQuoteTrigger(params: {
    organizationId: string;
    quoteId: string;
    text: string;
    quotedAt?: Date;
    channel?: string | null;
    conversationId?: string | null;
    quoteMessageId?: string | null;
    customerId?: string | null;
    leadId?: string | null;
    productRef?: string | null;
    quotedAmount?: number | null;
    forceQuoteEvent?: boolean;
  }) {
    if (!params.forceQuoteEvent && !isQuoteOutboundText(params.text)) {
      return { scheduled: 0, reason: 'not_a_quote' };
    }

    const quotedAt = params.quotedAt ?? new Date();
    const quotedAtIso = quotedAt.toISOString();

    let customerId = params.customerId ?? null;
    let leadId = params.leadId ?? null;
    let conversationTakeover = false;

    if (params.conversationId) {
      const conv = await this.prisma.chatbotConversation.findFirst({
        where: { id: params.conversationId, organizationId: params.organizationId },
        select: {
          id: true,
          humanTakeover: true,
          status: true,
          linkedLeadId: true,
          messagingIdentities: {
            where: { mergedIntoId: null },
            select: { customerId: true, leadId: true },
            take: 1,
          },
        },
      });
      if (conv) {
        conversationTakeover = Boolean(conv.humanTakeover) || conv.status === 'NEEDS_STAFF';
        leadId = leadId ?? conv.linkedLeadId ?? conv.messagingIdentities[0]?.leadId ?? null;
        customerId = customerId ?? conv.messagingIdentities[0]?.customerId ?? null;
      }
    }

    if (leadId && !customerId) {
      const lead = await this.prisma.lead.findFirst({
        where: { id: leadId, organizationId: params.organizationId },
        select: { customerId: true },
      });
      customerId = lead?.customerId ?? null;
    }

    if (conversationTakeover) {
      return { scheduled: 0, reason: 'human_takeover' };
    }

    const flows = await this.prisma.automationFlow.findMany({
      where: {
        organizationId: params.organizationId,
        triggerType: 'NO_REPLY',
        isActive: true,
        isPaused: false,
      },
    });

    const quoteEvent: QuoteEventFact = {
      quoteId: params.quoteId,
      conversationId: params.conversationId ?? null,
      quoteMessageId: params.quoteMessageId ?? null,
      productRef: params.productRef ?? null,
      quotedAmount: params.quotedAmount ?? null,
      quotedAt: quotedAtIso,
      channel: params.channel ?? null,
    };

    let scheduled = 0;
    for (const flow of flows) {
      const rawCfg = asRecord(flow.triggerConfig);
      if (rawCfg.scenario !== QUOTE_FOLLOWUP_SCENARIO_CODE && !rawCfg.quoteFollowUp) {
        continue;
      }

      const activatedAtIso =
        typeof rawCfg.activatedAt === 'string'
          ? rawCfg.activatedAt
          : flow.createdAt.toISOString();
      if (quotedAt.getTime() < Date.parse(activatedAtIso)) {
        continue;
      }

      const config = normalizeQuoteFollowUpConfig({
        ...asRecord(rawCfg.quoteFollowUp),
        waitMinutes: asRecord(rawCfg.quoteFollowUp).waitMinutes ?? flow.delayMinutes,
      });

      const idempotencyKey = buildQuoteFollowUpIdempotencyKey(flow.id, quoteEvent.quoteId, 1);
      const jobPayload: QuoteFollowUpJobPayload = {
        organizationId: params.organizationId,
        flowId: flow.id,
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        quoteEvent,
        customerId,
        leadId,
        attemptNumber: 1,
        idempotencyKey,
      };

      await this.queueEnqueue.add(this.queue, 'run-automation', jobPayload, {
        jobId: sanitizeBullJobId(idempotencyKey),
        delay: Math.max(1, config.waitMinutes) * 60_000,
        attempts: 3,
        backoff: { type: 'exponential', delay: 15_000 },
        removeOnComplete: 200,
        removeOnFail: 100,
      });
      scheduled += 1;
    }

    return { scheduled, quoteId: params.quoteId };
  }

  /** Xử lý tin nhắn inbound mới từ khách để hủy tác vụ nhắc hỏi giá đang chờ. */
  async handleInboundCustomerMessageStopCheck(params: {
    organizationId: string;
    text: string;
    conversationId?: string | null;
    customerId?: string | null;
    leadId?: string | null;
  }) {
    const complaint = detectComplaintSignal([{ text: params.text }]);
    const signal = analyzeVietnameseCustomerMessage(params.text, 'inbound');
    const reason: QuoteFollowUpStopReason = complaint.isComplaint
      ? 'CUSTOMER_COMPLAINT'
      : signal.isDeclined
        ? 'CUSTOMER_OPTED_OUT'
        : 'CUSTOMER_REPLIED';

    return this.cancelPendingForStopCondition({
      organizationId: params.organizationId,
      conversationId: params.conversationId,
      customerId: params.customerId,
      leadId: params.leadId,
      reason,
      detail: params.text.slice(0, 160),
    });
  }

  /** Hủy các delayed job, bản nháp PENDING và CrmTask hỏi giá phù hợp khi gặp điều kiện dừng. */
  async cancelPendingForStopCondition(params: {
    organizationId: string;
    customerId?: string | null;
    leadId?: string | null;
    conversationId?: string | null;
    quoteId?: string | null;
    reason: QuoteFollowUpStopReason | string;
    detail?: string;
    events?: StandardizedTransactionEvent[];
    purchaseStopScope?: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
    productRefs?: string[];
    targetLeadId?: string | null;
    eventIdempotencyKey?: string | null;
    sourceModel?: string | null;
    sourceEntityId?: string | null;
    cancellationReasonVi?: string | null;
  }) {
    let customerId = params.customerId ?? null;
    let leadId = params.leadId ?? null;

    if (params.conversationId && (!customerId || !leadId)) {
      const conv = await this.prisma.chatbotConversation.findFirst({
        where: { id: params.conversationId, organizationId: params.organizationId },
        select: {
          linkedLeadId: true,
          messagingIdentities: {
            where: { mergedIntoId: null },
            select: { customerId: true, leadId: true },
            take: 1,
          },
        },
      });
      if (conv) {
        leadId = leadId ?? conv.linkedLeadId ?? conv.messagingIdentities[0]?.leadId ?? null;
        customerId = customerId ?? conv.messagingIdentities[0]?.customerId ?? null;
      }
    }

    if (leadId && !customerId) {
      const lead = await this.prisma.lead.findFirst({
        where: { id: leadId, organizationId: params.organizationId },
        select: { customerId: true },
      });
      customerId = lead?.customerId ?? null;
    }

    return cancelPendingQuoteFollowUpRecords(this.prisma, {
      organizationId: params.organizationId,
      customerId,
      leadId,
      conversationId: params.conversationId,
      quoteId: params.quoteId,
      reason: params.reason,
      detail: params.detail,
      events: params.events,
      purchaseStopScope: params.purchaseStopScope,
      productRefs: params.productRefs,
      targetLeadId: params.targetLeadId,
      eventIdempotencyKey: params.eventIdempotencyKey,
      sourceModel: params.sourceModel,
      sourceEntityId: params.sourceEntityId,
      cancellationReasonVi: params.cancellationReasonVi,
      queue: this.queue,
    });
  }

  /**
   * Prompt 10.2 — Xử lý sự kiện giao dịch chuẩn hóa 10.1 để dừng đúng chuỗi thúc chốt
   * cho cơ hội/sản phẩm tương ứng; bỏ qua thanh toán Aibeego, COD chưa thu, đơn hủy/hoàn toàn phần,
   * chống lặp theo idempotencyKey và lưu lý do hủy tác vụ.
   */
  async handleTransactionEventForStop(params: {
    organizationId: string;
    sourceModel: TransactionSourceModel;
    entityId: string;
    events?: StandardizedTransactionEvent[];
    purchaseStopScope?: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
    userId?: string;
  }) {
    const domainInfo = classifyTransactionDomain(params.sourceModel);
    if (!domainInfo.isCustomerTransaction || domainInfo.domain !== 'CUSTOMER_COMMERCE') {
      return {
        stopped: false,
        reasonCode: 'IGNORED_PLATFORM_BILLING',
        cancelledJobs: 0,
        cancelledDraftLogs: 0,
        cancelledTasks: 0,
        preservedUnrelatedDrafts: 0,
        preservedUnrelatedTasks: 0,
      };
    }

    let events = params.events ?? [];
    if (!events.length) {
      if (params.sourceModel === 'SALES_ORDER') {
        const order = await this.prisma.salesOrder.findFirst({
          where: { id: params.entityId, organizationId: params.organizationId },
          include: {
            items: true,
            payments: { orderBy: { paidAt: 'asc' } },
            returns: { orderBy: { createdAt: 'asc' } },
          },
        });
        if (!order) {
          return {
            stopped: false,
            reasonCode: 'ORDER_NOT_FOUND',
            cancelledJobs: 0,
            cancelledDraftLogs: 0,
            cancelledTasks: 0,
            preservedUnrelatedDrafts: 0,
            preservedUnrelatedTasks: 0,
          };
        }
        events = normalizeSalesOrderEvents({
          id: order.id,
          organizationId: order.organizationId,
          customerId: order.customerId,
          branchId: order.branchId,
          code: order.code,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          source: order.source,
          note: order.note,
          subtotal: Number(order.subtotal ?? 0),
          discount: Number(order.discount ?? 0),
          shippingFee: Number(order.shippingFee ?? 0),
          total: Number(order.total ?? 0),
          amountPaid: Number(order.amountPaid ?? 0),
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
          confirmedAt: order.confirmedAt,
          shippedAt: order.shippedAt,
          completedAt: order.completedAt,
          cancelledAt: order.cancelledAt,
          returnedAt: order.returnedAt,
          items: order.items.map((it) => ({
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
          payments: order.payments.map((p) => ({
            id: p.id,
            kind: p.kind,
            amount: Number(p.amount ?? 0),
            method: p.method,
            transactionRef: p.transactionRef,
            paidAt: p.paidAt,
          })),
          returns: order.returns.map((r) => ({
            id: r.id,
            status: r.status,
            refundAmount: Number(r.refundAmount ?? 0),
            reason: r.reason,
            confirmedAt: r.confirmedAt,
            createdAt: r.createdAt,
          })),
        });
      } else {
        const order = await this.prisma.order.findFirst({
          where: { id: params.entityId, organizationId: params.organizationId },
          include: { items: true, payments: { orderBy: { createdAt: 'asc' } } },
        });
        if (!order) {
          return {
            stopped: false,
            reasonCode: 'ORDER_NOT_FOUND',
            cancelledJobs: 0,
            cancelledDraftLogs: 0,
            cancelledTasks: 0,
            preservedUnrelatedDrafts: 0,
            preservedUnrelatedTasks: 0,
          };
        }
        events = normalizeFinanceOrderEvents({
          id: order.id,
          organizationId: order.organizationId,
          customerId: order.customerId,
          leadId: order.leadId,
          branchId: order.branchId,
          orderNumber: order.orderNumber,
          status: order.status,
          subtotal: Number(order.subtotal ?? 0),
          discount: Number(order.discount ?? 0),
          total: Number(order.total ?? 0),
          note: order.note,
          orderedAt: order.orderedAt,
          items: order.items.map((it) => ({
            id: it.id,
            serviceId: it.serviceId,
            name: it.name,
            quantity: it.quantity,
            unitPrice: Number(it.unitPrice ?? 0),
            totalPrice: Number(it.totalPrice ?? 0),
          })),
          payments: order.payments.map((p) => ({
            id: p.id,
            amount: Number(p.amount ?? 0),
            method: p.method,
            status: p.status,
            reference: p.reference,
            paidAt: p.paidAt,
            createdAt: p.createdAt,
          })),
        });
      }
    }

    const { orders, ignoredPlatformBillingCount, duplicateEventsSkippedCount } =
      reconstructCustomerOrdersFromEvents(events);
    const qualifying = orders.filter((o) => o.qualifiesAsPurchase);

    if (qualifying.length === 0) {
      const firstNonQualifying = orders[0];
      return {
        stopped: false,
        reasonCode:
          firstNonQualifying?.disqualifyReason ??
          (ignoredPlatformBillingCount > 0 ? 'IGNORED_PLATFORM_BILLING' : 'NO_QUALIFYING_PURCHASE'),
        ignoredPlatformBillingCount,
        duplicateEventsSkippedCount,
        cancelledJobs: 0,
        cancelledDraftLogs: 0,
        cancelledTasks: 0,
        preservedUnrelatedDrafts: 0,
        preservedUnrelatedTasks: 0,
      };
    }

    const orderState = qualifying[0]!;
    const reasonVi = `Dừng thúc chốt theo sự kiện ${orderState.qualifyingEventType} của đơn ${orderState.entityCode || orderState.entityId}; thu ròng ${orderState.netPaidAfter}đ.`;

    const cancelRes = await this.cancelPendingForStopCondition({
      organizationId: params.organizationId,
      customerId: orderState.customerId,
      leadId: orderState.leadId,
      reason: 'CUSTOMER_PURCHASED',
      detail: reasonVi,
      events,
      purchaseStopScope: params.purchaseStopScope ?? 'MATCHING_PRODUCT_OR_UNKNOWN',
      productRefs: orderState.productRefsNormalized,
      targetLeadId: orderState.leadId,
      eventIdempotencyKey: orderState.qualifyingEventKey,
      sourceModel: orderState.sourceModel,
      sourceEntityId: orderState.entityId,
      cancellationReasonVi: reasonVi,
    });

    await this.audit.log({
      organizationId: params.organizationId,
      userId: params.userId,
      action: 'QUOTE_FOLLOWUP_STOPPED_BY_TRANSACTION',
      entityType: orderState.sourceModel,
      entityId: orderState.entityId,
      metadata: redactForAudit({
        eventIdempotencyKey: orderState.qualifyingEventKey,
        eventType: orderState.qualifyingEventType,
        productRefs: orderState.productRefsNormalized,
        duplicateEventsSkippedCount,
        ...cancelRes,
      }) as Prisma.InputJsonValue,
    });

    return {
      stopped: true,
      reasonCode: 'CUSTOMER_PURCHASED',
      eventIdempotencyKey: orderState.qualifyingEventKey,
      cancellationReasonVi: reasonVi,
      duplicateEventsSkippedCount,
      ...cancelRes,
    };
  }

  /** Danh sách lịch sử lý do hủy tác vụ / bản nháp thúc chốt của tổ chức. */
  async listStopCancellationReasons(organizationId: string) {
    const rows = await this.prisma.automationLog.findMany({
      where: {
        organizationId,
        status: 'SKIPPED',
        stepName: { in: ['quote_followup_draft', 'quote_followup_stopped', 'quote_followup_send'] },
      },
      orderBy: { executedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        customerId: true,
        leadId: true,
        stepName: true,
        executedAt: true,
        result: true,
      },
    });
    return rows.map((r) => {
      const meta = asRecord(r.result);
      return {
        id: r.id,
        customerId: r.customerId,
        leadId: r.leadId,
        stepName: r.stepName,
        executedAt: r.executedAt,
        stopReason: meta.stopReason ?? (Array.isArray(meta.stopReasons) ? meta.stopReasons[0] : null) ?? null,
        cancellationReasonVi: meta.cancellationReasonVi ?? meta.detail ?? null,
        eventIdempotencyKey: meta.eventIdempotencyKey ?? null,
        abortedBeforeSend: Boolean(meta.abortedBeforeSend),
      };
    });
  }

  listPendingDrafts(organizationId: string) {
    return this.prisma.automationLog.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        stepName: 'quote_followup_draft',
      },
      include: {
        automationFlow: { select: { id: true, name: true, channel: true } },
        customer: { select: { id: true, name: true, phone: true } },
        lead: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async approveDraftAndSend(
    organizationId: string,
    draftLogId: string,
    userId?: string,
    customSender?: (input: {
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
    }) => Promise<QuoteFollowUpSendResult>,
  ) {
    const res = await approveAndSendQuoteFollowUpDraft(this.prisma, {
      organizationId,
      draftLogId,
      checkChannelEligibility: (input) => this.checkChannelEligibility(input),
      sendViaChannel: customSender ?? ((input) => this.sendViaLiveChannel(input)),
      queue: this.queue,
    });

    if (res.reason === 'draft_not_found') {
      throw new NotFoundException('Không tìm thấy bản nháp nhắc báo giá');
    }

    await this.audit.log({
      organizationId,
      userId,
      action: res.ok
        ? 'QUOTE_FOLLOWUP_DRAFT_APPROVED_SENT'
        : res.stopped
          ? 'QUOTE_FOLLOWUP_DRAFT_STOPPED'
          : 'QUOTE_FOLLOWUP_DRAFT_BLOCKED',
      entityType: 'AUTOMATION_LOG',
      entityId: draftLogId,
      metadata: redactForAudit(res) as Prisma.InputJsonValue,
    });

    return res;
  }

  async dismissDraft(organizationId: string, draftLogId: string, userId?: string, reason?: string) {
    const draft = await this.prisma.automationLog.findFirst({
      where: { id: draftLogId, organizationId, stepName: 'quote_followup_draft' },
    });
    if (!draft) throw new NotFoundException('Không tìm thấy bản nháp nhắc báo giá');
    const meta = asRecord(draft.result);
    if (draft.status === 'PENDING') {
      await this.prisma.automationLog.update({
        where: { id: draft.id },
        data: {
          status: 'SKIPPED',
          executedAt: new Date(),
          result: {
            ...meta,
            dismissed: true,
            dismissReason: reason ?? 'DISMISSED_BY_STAFF',
          } as unknown as Prisma.InputJsonValue,
        },
      });
      if (typeof meta.taskId === 'string') {
        await this.prisma.crmTask.updateMany({
          where: { id: meta.taskId, organizationId, status: 'OPEN' },
          data: { status: 'CANCELLED' },
        });
      }
    }
    await this.audit.log({
      organizationId,
      userId,
      action: 'QUOTE_FOLLOWUP_DRAFT_DISMISSED',
      entityType: 'AUTOMATION_LOG',
      entityId: draftLogId,
    });
    return { ok: true, id: draftLogId };
  }

  private async checkChannelEligibility(params: {
    organizationId: string;
    flowId: string;
    channel: QuoteFollowUpChannel;
    customerId?: string | null;
    leadId?: string | null;
    templateId?: string | null;
  }): Promise<QuoteFollowUpChannelEligibilityResult> {
    const res = await this.eligibility.checkBeforeSend({
      organizationId: params.organizationId,
      channel: params.channel as MessageChannel,
      campaignType: 'automation',
      flowId: params.flowId,
      customerId: params.customerId ?? undefined,
      leadId: params.leadId ?? undefined,
      templateId: params.templateId ?? undefined,
    });
    return {
      eligible: res.eligible,
      reasonCode: res.reasonCode,
      reasonMessage: res.reasonMessage,
      providerMode: res.providerMode,
    };
  }

  private async sendViaLiveChannel(params: {
    organizationId: string;
    channel: QuoteFollowUpChannel;
    customerId?: string | null;
    leadId?: string | null;
    renderedContent: string;
  }): Promise<QuoteFollowUpSendResult> {
    if (process.env.MESSAGING_LIVE_SEND !== 'true') {
      return {
        success: false,
        reasonCode: 'DRY_RUN_NO_PROVIDER',
        message: 'Chưa bật MESSAGING_LIVE_SEND=true — giữ bản ghi an toàn, không báo gửi giả.',
        retryable: false,
      };
    }

    const identity = await this.prisma.messagingContactIdentity.findFirst({
      where: {
        organizationId: params.organizationId,
        channel: params.channel as MessageChannel,
        mergedIntoId: null,
        optedOut: false,
        isBlocked: false,
        OR: [
          ...(params.customerId ? [{ customerId: params.customerId }] : []),
          ...(params.leadId ? [{ leadId: params.leadId }] : []),
        ],
      },
      orderBy: { lastInboundAt: 'desc' },
    });
    if (!identity) {
      return {
        success: false,
        reasonCode: 'IDENTITY_NOT_FOUND',
        message: 'Không tìm thấy định danh kênh hợp lệ',
        retryable: false,
      };
    }

    const connection = await this.prisma.messagingChannelConnection.findFirst({
      where: {
        organizationId: params.organizationId,
        channel: params.channel as MessageChannel,
        status: MessagingChannelAccountStatus.ACTIVE,
        isPaused: false,
      },
      orderBy: { lastSyncedAt: 'desc' },
    });
    if (!connection) {
      return {
        success: false,
        reasonCode: 'CONNECTION_INACTIVE',
        message: 'Kết nối kênh không khả dụng',
        retryable: false,
      };
    }

    const creds = this.channelConnections.decryptCredentials(connection.encryptedCredentials);
    if (params.channel === 'MESSENGER') {
      const token = creds.pageAccessToken || creds.accessToken || '';
      const out = await sendMessengerHttp({
        pageAccessToken: token,
        recipientId: identity.externalUserId,
        text: params.renderedContent,
      });
      return {
        success: out.success,
        messageId: out.messageId ?? null,
        reasonCode: out.reasonCode ?? null,
        message: out.message ?? null,
        retryable: out.retryable,
        providerMode: 'META_GRAPH',
      };
    }

    if (params.channel === 'ZALO') {
      let token = creds.accessToken || creds.oaAccessToken || '';
      if (connection.providerKind === MessagingProviderKind.ZALO_OA) {
        const refreshed = await this.channelConnections
          .ensureFreshZaloAccessToken(params.organizationId, connection.id)
          .catch(() => null);
        if (refreshed?.accessToken) token = refreshed.accessToken;
      }
      const out = await sendZaloOaHttp({
        accessToken: token,
        recipientId: identity.externalUserId,
        text: params.renderedContent,
      });
      return {
        success: out.success,
        messageId: out.messageId ?? null,
        reasonCode: out.reasonCode ?? null,
        message: out.message ?? null,
        retryable: out.retryable,
        providerMode: 'ZALO_OA',
      };
    }

    return {
      success: false,
      reasonCode: 'UNSUPPORTED_CHANNEL',
      message: `Kênh ${params.channel} chưa nối adapter gửi trực tiếp từ QuoteFollowUpService`,
      retryable: false,
    };
  }
}
