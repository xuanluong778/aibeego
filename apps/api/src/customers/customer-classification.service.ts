import { Injectable, NotFoundException } from '@nestjs/common';
import { resolveCustomerIdentityContract, type Prisma } from '@marketingspa/database';
import {
  CORE_CLASSIFICATION_CONTRACTS,
  CUSTOMER_BARRIER_CODES,
  CUSTOMER_INTENT_CODES,
  CURRENT_OPPORTUNITY_STATES,
  ENGAGEMENT_STATES,
  PURCHASE_HISTORY_STATES,
  REACHABILITY_STATES,
  evaluateCustomerClassification,
  extractConversationSignals,
  mergeAiInferenceIntoSignals,
  type AiInferenceSupplement,
  type AppointmentFactInput,
  type ClassificationPolicyConfig,
  type ContactChannelFact,
  type ConversationExtractionResult,
  type CurrentOpportunityState,
  type CustomerBarrierCode,
  type CustomerClassificationResult,
  type CustomerIntentCode,
  type DialogueMessageFact,
  type EngagementState,
  type ManualClassificationOverride,
  type ProductSignalSummary,
  type PurchaseHistoryState,
  type ReachabilityState,
  type TransactionFactInput,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

export interface CustomerClassificationView extends CustomerClassificationResult {
  productBreakdown: ProductSignalSummary[];
  conversationCount: number;
  activeOverrides: ManualClassificationOverride[];
}

export interface CustomerClassificationFilterCriteria {
  purchaseHistory?: PurchaseHistoryState;
  currentOpportunity?: CurrentOpportunityState;
  intent?: CustomerIntentCode;
  barrier?: CustomerBarrierCode;
  engagement?: EngagementState;
  reachability?: ReachabilityState;
}

const TAG_CLASSIFICATION_ALIASES: Record<string, CustomerClassificationFilterCriteria> = {
  no_purchase_recorded: { purchaseHistory: 'NO_PURCHASE_RECORDED' },
  'chưa ghi nhận mua': { purchaseHistory: 'NO_PURCHASE_RECORDED' },
  'chua ghi nhan mua': { purchaseHistory: 'NO_PURCHASE_RECORDED' },
  first_time_buyer: { purchaseHistory: 'FIRST_TIME_BUYER' },
  'đã mua lần đầu': { purchaseHistory: 'FIRST_TIME_BUYER' },
  'da mua lan dau': { purchaseHistory: 'FIRST_TIME_BUYER' },
  repeat_buyer: { purchaseHistory: 'REPEAT_BUYER' },
  'mua lặp lại': { purchaseHistory: 'REPEAT_BUYER' },
  'mua lap lai': { purchaseHistory: 'REPEAT_BUYER' },
  refunded_or_cancelled_only: { purchaseHistory: 'REFUNDED_OR_CANCELLED_ONLY' },
  price_quoted_silent: { currentOpportunity: 'PRICE_QUOTED_SILENT' },
  'hỏi giá rồi im': { currentOpportunity: 'PRICE_QUOTED_SILENT' },
  'hoi gia roi im': { currentOpportunity: 'PRICE_QUOTED_SILENT' },
  considering: { currentOpportunity: 'CONSIDERING' },
  'đang phân vân': { currentOpportunity: 'CONSIDERING' },
  'dang phan van': { currentOpportunity: 'CONSIDERING' },
  payment_pending: { currentOpportunity: 'PAYMENT_PENDING' },
  'chờ thanh toán': { currentOpportunity: 'PAYMENT_PENDING' },
  'cho thanh toan': { currentOpportunity: 'PAYMENT_PENDING' },
  appointment_booked: { currentOpportunity: 'APPOINTMENT_BOOKED' },
  'đã đặt lịch': { currentOpportunity: 'APPOINTMENT_BOOKED' },
  'da dat lich': { currentOpportunity: 'APPOINTMENT_BOOKED' },
  closed_won: { currentOpportunity: 'CLOSED_WON' },
  closed_lost: { currentOpportunity: 'CLOSED_LOST' },
};

export function resolveClassificationTagAlias(
  rawTag?: string | null,
): CustomerClassificationFilterCriteria | null {
  const key = (rawTag || '').trim().toLowerCase();
  if (!key) return null;
  return TAG_CLASSIFICATION_ALIASES[key] ?? null;
}

export function matchesClassificationFilters(
  view: CustomerClassificationView,
  criteria: CustomerClassificationFilterCriteria,
): boolean {
  if (
    criteria.purchaseHistory &&
    view.dimensions.purchaseHistory.state !== criteria.purchaseHistory
  ) {
    return false;
  }
  if (
    criteria.currentOpportunity &&
    view.dimensions.currentOpportunity.state !== criteria.currentOpportunity
  ) {
    return false;
  }
  if (criteria.intent && !view.dimensions.intentAndBarrier.intents.includes(criteria.intent)) {
    return false;
  }
  if (criteria.barrier && !view.dimensions.intentAndBarrier.barriers.includes(criteria.barrier)) {
    return false;
  }
  if (criteria.engagement && view.dimensions.engagement.state !== criteria.engagement) {
    return false;
  }
  if (criteria.reachability && view.dimensions.reachability.state !== criteria.reachability) {
    return false;
  }
  return true;
}

export function listClassificationFilterOptions() {
  return {
    purchaseHistory: PURCHASE_HISTORY_STATES,
    currentOpportunity: CURRENT_OPPORTUNITY_STATES,
    intent: CUSTOMER_INTENT_CODES,
    barrier: CUSTOMER_BARRIER_CODES,
    engagement: ENGAGEMENT_STATES,
    reachability: REACHABILITY_STATES,
    coreContracts: CORE_CLASSIFICATION_CONTRACTS,
    tagAliases: Object.keys(TAG_CLASSIFICATION_ALIASES),
  };
}

function mapSalesOrderStatusToFact(
  status: string,
  paymentStatus: string,
): TransactionFactInput['status'] | null {
  if (status === 'CANCELLED') return 'CANCELLED';
  if (status === 'RETURNED' || paymentStatus === 'REFUNDED') return 'RETURNED';
  if (paymentStatus === 'PAID' || (status === 'COMPLETED' && paymentStatus !== 'UNPAID')) {
    return 'COMPLETED';
  }
  if (paymentStatus === 'PARTIAL') return 'PARTIALLY_PAID';
  if (status === 'DRAFT') return null;
  return 'UNPAID';
}

function mapLegacyOrderStatusToFact(status: string): TransactionFactInput['status'] | null {
  if (status === 'PAID') return 'PAID';
  if (status === 'PARTIALLY_PAID') return 'PARTIALLY_PAID';
  if (status === 'PENDING') return 'PENDING';
  if (status === 'CANCELLED') return 'CANCELLED';
  if (status === 'REFUNDED') return 'RETURNED';
  return null;
}

function groupByKey<T>(
  items: T[],
  getKey: (item: T) => string | null | undefined,
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = getKey(item);
    if (!key) continue;
    const arr = map.get(key);
    if (arr) arr.push(item);
    else map.set(key, [item]);
  }
  return map;
}

@Injectable()
export class CustomerClassificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async resolveCanonicalCustomer(organizationId: string, customerId: string) {
    const resolved = await resolveCustomerIdentityContract(this.prisma, {
      organizationId,
      customerId,
    });
    const targetId =
      resolved.status === 'MATCHED' && resolved.customerId ? resolved.customerId : customerId;
    const customer = await this.prisma.customer.findFirst({
      where: { id: targetId, organizationId },
      select: {
        id: true,
        organizationId: true,
        phoneNormalized: true,
        emailNormalized: true,
      },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');
    return customer;
  }

  async classifyCustomersBatch(
    organizationId: string,
    customerIds: string[],
    options?: { evaluatedAt?: string; policy?: Partial<ClassificationPolicyConfig> },
  ): Promise<Map<string, CustomerClassificationView>> {
    const uniqueIds = Array.from(new Set(customerIds.filter(Boolean)));
    const resultMap = new Map<string, CustomerClassificationView>();
    if (uniqueIds.length === 0) return resultMap;

    const customers = await this.prisma.customer.findMany({
      where: { organizationId, id: { in: uniqueIds } },
      select: {
        id: true,
        organizationId: true,
        phoneNormalized: true,
        emailNormalized: true,
      },
    });
    if (customers.length === 0) return resultMap;

    const cids = customers.map((c) => c.id);
    const emails = Array.from(
      new Set(customers.map((c) => c.emailNormalized).filter((e): e is string => Boolean(e))),
    );

    const [
      salesOrders,
      legacyOrders,
      appointments,
      leads,
      messagingIdentities,
      emailContacts,
      emailSuppressions,
      overrideLogs,
    ] = await Promise.all([
      this.prisma.salesOrder.findMany({
        where: { organizationId, customerId: { in: cids } },
        select: {
          id: true,
          customerId: true,
          status: true,
          paymentStatus: true,
          total: true,
          amountPaid: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.findMany({
        where: { organizationId, customerId: { in: cids } },
        select: { id: true, customerId: true, status: true, total: true, orderedAt: true },
        orderBy: { orderedAt: 'desc' },
      }),
      this.prisma.appointment.findMany({
        where: { organizationId, customerId: { in: cids } },
        select: {
          id: true,
          customerId: true,
          status: true,
          scheduledAt: true,
          depositAmount: true,
          depositStatus: true,
        },
        orderBy: { scheduledAt: 'desc' },
      }),
      this.prisma.lead.findMany({
        where: { organizationId, customerId: { in: cids } },
        select: { id: true, customerId: true },
      }),
      this.prisma.messagingContactIdentity.findMany({
        where: { organizationId, customerId: { in: cids }, mergedIntoId: null },
        select: {
          id: true,
          customerId: true,
          channel: true,
          chatbotConversationId: true,
          externalUserId: true,
          lastInboundAt: true,
          lastOutboundAt: true,
          optedOut: true,
          isBlocked: true,
        },
      }),
      this.prisma.emailContact.findMany({
        where: { organizationId, customerId: { in: cids } },
        select: { id: true, customerId: true, email: true, status: true, updatedAt: true },
      }),
      emails.length
        ? this.prisma.emailSuppression.findMany({
            where: { organizationId, email: { in: emails } },
            select: { email: true },
          })
        : Promise.resolve([]),
      this.prisma.auditLog.findMany({
        where: {
          organizationId,
          entityType: 'CUSTOMER',
          entityId: { in: cids },
          action: {
            in: ['CUSTOMER_CLASSIFICATION_OVERRIDE', 'CUSTOMER_CLASSIFICATION_OVERRIDE_CLEARED'],
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const leadIds = leads.map((l) => l.id);
    const convIds = messagingIdentities
      .map((m) => m.chatbotConversationId)
      .filter((id): id is string => Boolean(id));

    const conversations =
      convIds.length > 0 || leadIds.length > 0
        ? await this.prisma.chatbotConversation.findMany({
            where: {
              organizationId,
              OR: [
                ...(convIds.length ? [{ id: { in: convIds } }] : []),
                ...(leadIds.length ? [{ linkedLeadId: { in: leadIds } }] : []),
              ],
            },
            select: {
              id: true,
              channel: true,
              linkedLeadId: true,
              conversationState: true,
              messages: {
                orderBy: { createdAt: 'asc' },
                take: 150,
                select: {
                  id: true,
                  role: true,
                  direction: true,
                  senderType: true,
                  message: true,
                  createdAt: true,
                },
              },
            },
          })
        : [];

    const soByCust = groupByKey(salesOrders, (r) => r.customerId);
    const ordByCust = groupByKey(legacyOrders, (r) => r.customerId);
    const apptByCust = groupByKey(appointments, (r) => r.customerId);
    const leadsByCust = groupByKey(leads, (r) => r.customerId);
    const msgByCust = groupByKey(messagingIdentities, (r) => r.customerId);
    const emailByCust = groupByKey(emailContacts, (r) => r.customerId);
    const logsByCust = groupByKey(overrideLogs, (r) => r.entityId);
    const suppressedSet = new Set(emailSuppressions.map((s) => s.email));

    const convById = new Map(conversations.map((c) => [c.id, c]));
    const convsByLeadId = groupByKey(conversations, (c) => c.linkedLeadId);

    for (const customer of customers) {
      const cid = customer.id;
      const txFacts: TransactionFactInput[] = [];
      for (const so of soByCust.get(cid) ?? []) {
        const mapped = mapSalesOrderStatusToFact(so.status, so.paymentStatus);
        if (!mapped) continue;
        txFacts.push({
          id: so.id,
          sourceModule: 'sales_order',
          status: mapped,
          amountTotal: Number(so.total) || 0,
          amountPaid: Number(so.amountPaid) || 0,
          occurredAt: so.createdAt.toISOString(),
        });
      }
      for (const ord of ordByCust.get(cid) ?? []) {
        const mapped = mapLegacyOrderStatusToFact(ord.status);
        if (!mapped) continue;
        txFacts.push({
          id: ord.id,
          sourceModule: 'pos_order',
          status: mapped,
          amountTotal: Number(ord.total) || 0,
          amountPaid: mapped === 'PAID' ? Number(ord.total) || 0 : 0,
          occurredAt: ord.orderedAt.toISOString(),
        });
      }

      const apptFacts: AppointmentFactInput[] = (apptByCust.get(cid) ?? []).map((a) => ({
        id: a.id,
        status: a.status as AppointmentFactInput['status'],
        scheduledAt: a.scheduledAt.toISOString(),
        depositRequired: Number(a.depositAmount) || 0,
        depositStatus: a.depositStatus as AppointmentFactInput['depositStatus'],
      }));

      const custConvMap = new Map<string, (typeof conversations)[number]>();
      for (const m of msgByCust.get(cid) ?? []) {
        if (m.chatbotConversationId) {
          const found = convById.get(m.chatbotConversationId);
          if (found) custConvMap.set(found.id, found);
        }
      }
      for (const l of leadsByCust.get(cid) ?? []) {
        for (const found of convsByLeadId.get(l.id) ?? []) {
          custConvMap.set(found.id, found);
        }
      }

      const extractions: ConversationExtractionResult[] = [];
      for (const conv of custConvMap.values()) {
        const msgFacts: DialogueMessageFact[] = conv.messages.map((m) => ({
          id: m.id,
          conversationId: conv.id,
          channel: conv.channel,
          senderRole: m.role === 'user' || m.senderType === 'CUSTOMER' ? 'user' : 'assistant',
          direction:
            m.direction === 'INBOUND' || m.direction === 'OUTBOUND' ? m.direction : undefined,
          message: m.message,
          occurredAt: m.createdAt.toISOString(),
        }));
        let extracted = extractConversationSignals(msgFacts, {
          conversationId: conv.id,
          channel: conv.channel,
        });
        const stateObj =
          conv.conversationState && typeof conv.conversationState === 'object'
            ? (conv.conversationState as { aiClassificationInference?: AiInferenceSupplement[] })
            : null;
        if (
          Array.isArray(stateObj?.aiClassificationInference) &&
          stateObj.aiClassificationInference.length > 0
        ) {
          extracted = mergeAiInferenceIntoSignals(extracted, stateObj.aiClassificationInference);
        }
        extractions.push(extracted);
      }

      const channels: ContactChannelFact[] = [];
      for (const m of msgByCust.get(cid) ?? []) {
        if (m.channel === 'ZALO' || m.channel === 'MESSENGER') {
          const suppressed = Boolean(m.optedOut || m.isBlocked);
          channels.push({
            channel: m.channel,
            reachable: !suppressed,
            optedOut: suppressed,
            lastContactableAt: (m.lastInboundAt ?? m.lastOutboundAt)?.toISOString() ?? null,
          });
        }
      }
      const custEmails = emailByCust.get(cid) ?? [];
      const emailSuppressed =
        (customer.emailNormalized ? suppressedSet.has(customer.emailNormalized) : false) ||
        custEmails.some((e) => e.status === 'UNSUBSCRIBED' || e.status === 'BOUNCED');
      if (customer.emailNormalized) {
        channels.push({
          channel: 'EMAIL',
          reachable: !emailSuppressed,
          optedOut: emailSuppressed,
          lastContactableAt: custEmails[0]?.updatedAt?.toISOString() ?? null,
        });
      }
      if (customer.phoneNormalized) {
        channels.push({ channel: 'PHONE', reachable: true });
      }

      const activeOverridesMap = new Map<
        ManualClassificationOverride['dimension'],
        ManualClassificationOverride
      >();
      for (const log of logsByCust.get(cid) ?? []) {
        if (log.action === 'CUSTOMER_CLASSIFICATION_OVERRIDE_CLEARED') {
          const meta = (log.metadata || {}) as {
            dimension?: ManualClassificationOverride['dimension'];
          };
          if (meta.dimension) activeOverridesMap.delete(meta.dimension);
          else activeOverridesMap.clear();
          continue;
        }
        const meta = (log.metadata || {}) as Partial<ManualClassificationOverride>;
        if (meta.dimension && meta.value && meta.reason && meta.actorUserId && meta.overriddenAt) {
          activeOverridesMap.set(meta.dimension, {
            dimension: meta.dimension,
            value: meta.value,
            barrier: meta.barrier,
            reason: meta.reason,
            actorUserId: meta.actorUserId,
            overriddenAt: meta.overriddenAt,
            validUntil: meta.validUntil ?? null,
          });
        }
      }
      const activeOverrides = Array.from(activeOverridesMap.values());

      const evaluated = evaluateCustomerClassification(
        {
          customerId: cid,
          organizationId,
          evaluatedAt: options?.evaluatedAt,
          transactions: txFacts,
          appointments: apptFacts,
          conversations: extractions.map((e) => e.conversationSignal),
          channels,
          manualOverrides: activeOverrides,
          extraEvidence: extractions.flatMap((e) => e.evidence),
        },
        options?.policy,
      );

      resultMap.set(cid, {
        ...evaluated,
        productBreakdown: extractions.flatMap((e) => e.productBreakdown),
        conversationCount: custConvMap.size,
        activeOverrides,
      });
    }

    return resultMap;
  }

  async classifyCustomer(
    organizationId: string,
    customerId: string,
    options?: { evaluatedAt?: string; policy?: Partial<ClassificationPolicyConfig> },
  ): Promise<CustomerClassificationView> {
    const customer = await this.resolveCanonicalCustomer(organizationId, customerId);
    const batch = await this.classifyCustomersBatch(organizationId, [customer.id], options);
    const view = batch.get(customer.id);
    if (!view) throw new NotFoundException('Khách hàng không tồn tại');
    return view;
  }

  async overrideClassification(
    organizationId: string,
    customerId: string,
    userId: string,
    input: {
      dimension: 'currentOpportunity' | 'intentAndBarrier';
      value: CurrentOpportunityState | CustomerIntentCode;
      barrier?: CustomerBarrierCode;
      reason: string;
      validUntil?: string | null;
      addCustomerNote?: boolean;
    },
  ) {
    const customer = await this.resolveCanonicalCustomer(organizationId, customerId);
    const overriddenAt = new Date().toISOString();
    const overrideRecord: ManualClassificationOverride = {
      dimension: input.dimension,
      value: input.value,
      barrier: input.barrier,
      reason: input.reason.trim(),
      actorUserId: userId,
      overriddenAt,
      validUntil: input.validUntil ?? null,
    };

    await this.audit.log({
      organizationId,
      userId,
      action: 'CUSTOMER_CLASSIFICATION_OVERRIDE',
      entityType: 'CUSTOMER',
      entityId: customer.id,
      metadata: overrideRecord as unknown as Prisma.InputJsonValue,
    });

    if (input.addCustomerNote !== false) {
      await this.audit.log({
        organizationId,
        userId,
        action: 'CONSULTATION_NOTE',
        entityType: 'CUSTOMER',
        entityId: customer.id,
        metadata: {
          content: `[Hiệu chỉnh phân loại ${input.dimension}] → ${input.value}${input.barrier ? ` (${input.barrier})` : ''}: ${input.reason.trim()}`,
          source: 'classification_override',
        },
      });
    }

    return this.classifyCustomer(organizationId, customer.id);
  }

  async clearClassificationOverride(
    organizationId: string,
    customerId: string,
    userId: string,
    dimension?: 'currentOpportunity' | 'intentAndBarrier',
  ) {
    const customer = await this.resolveCanonicalCustomer(organizationId, customerId);
    await this.audit.log({
      organizationId,
      userId,
      action: 'CUSTOMER_CLASSIFICATION_OVERRIDE_CLEARED',
      entityType: 'CUSTOMER',
      entityId: customer.id,
      metadata: { dimension: dimension ?? null, clearedAt: new Date().toISOString() },
    });
    return this.classifyCustomer(organizationId, customer.id);
  }
}
