import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  MessageChannel,
  MessagingChannelAccountStatus,
  MessagingProviderKind,
  PlanPolicy,
  Prisma,
} from '@marketingspa/database';
import {
  classifyTransactionDomain,
  computePostPurchaseSchedulePlan,
  evaluatePostPurchaseAdjustment,
  normalizeFinanceOrderEvents,
  normalizeSalesOrderEvents,
  POST_PURCHASE_SAFETY_POLICY,
  POST_PURCHASE_SCENARIO_CODE,
  POST_PURCHASE_STAGE_SPECS,
  POST_PURCHASE_STAGES,
  sendMessengerHttp,
  sendZaloOaHttp,
  validatePostPurchaseGuardrails,
  type PostPurchaseStage,
  type StandardizedTransactionEvent,
  type TransactionSourceModel,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MessagingEligibilityService } from '../messaging/messaging-eligibility.service';
import { ChannelConnectionsService } from '../messaging/channel-connections.service';
import { redactForAudit } from '../common/utils/token-security.util';
import { renderTemplate } from './template-renderer.util';

const POST_PURCHASE_STEP = 'post_purchase_care_draft';

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export type PostPurchaseSendResult = {
  success: boolean;
  messageId?: string | null;
  reasonCode?: string | null;
  message?: string | null;
  providerMode?: string;
};

@Injectable()
export class PostPurchaseCareService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly eligibility: MessagingEligibilityService,
    @Optional() private readonly channelConnections?: ChannelConnectionsService,
  ) {}

  getContractSpec() {
    return {
      scenario: POST_PURCHASE_SCENARIO_CODE,
      stages: POST_PURCHASE_STAGES,
      stageSpecs: POST_PURCHASE_STAGE_SPECS,
      safetyPolicy: POST_PURCHASE_SAFETY_POLICY,
    };
  }

  private assertGuardrails(input: Parameters<typeof validatePostPurchaseGuardrails>[0]) {
    const check = validatePostPurchaseGuardrails(input);
    if (!check.allowed) {
      throw new ForbiddenException(check.violations.map((v) => v.message).join(' '));
    }
  }

  private async requireApprovedTemplate(organizationId: string, templateId: string) {
    const tpl = await this.prisma.messageTemplate.findFirst({
      where: { id: templateId, organizationId },
    });
    if (!tpl) {
      throw new NotFoundException('Không tìm thấy mẫu tin nhắn thuộc tổ chức');
    }
    this.assertGuardrails({
      templateApprovalStatus: tpl.approvalStatus,
      templateBody: tpl.body,
    });
    return tpl;
  }

  private async loadNormalizedTransaction(
    organizationId: string,
    sourceModel: TransactionSourceModel,
    entityId: string,
  ): Promise<{ events: StandardizedTransactionEvent[]; leadId: string | null }> {
    const cls = classifyTransactionDomain(sourceModel);
    if (!cls.isCustomerTransaction || cls.domain !== 'CUSTOMER_COMMERCE') {
      throw new ForbiddenException(
        'Thanh toán gói/AI Credit Aibeego không được tạo quy trình chăm sóc sau mua cho khách doanh nghiệp.',
      );
    }

    if (sourceModel === 'SALES_ORDER') {
      const order = await this.prisma.salesOrder.findFirst({
        where: { id: entityId, organizationId },
        include: {
          items: true,
          payments: { orderBy: { paidAt: 'asc' } },
          returns: { orderBy: { createdAt: 'asc' } },
        },
      });
      if (!order) throw new NotFoundException('Không tìm thấy đơn bán hàng trong tổ chức');
      return {
        leadId: null,
        events: normalizeSalesOrderEvents({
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
        }),
      };
    }

    const order = await this.prisma.order.findFirst({
      where: { id: entityId, organizationId },
      include: { items: true, payments: { orderBy: { createdAt: 'asc' } } },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng Finance trong tổ chức');
    return {
      leadId: order.leadId ?? null,
      events: normalizeFinanceOrderEvents({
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
      }),
    };
  }

  private async loadCustomerComplaintContext(
    organizationId: string,
    customerId: string | null,
    leadId: string | null,
    sinceIso?: string | null,
  ) {
    if (!customerId && !leadId) {
      return {
        inboundMessages: [],
        humanTakeover: false,
        conversationStatus: null as string | null,
      };
    }
    const identities = customerId
      ? await this.prisma.messagingContactIdentity.findMany({
          where: { organizationId, customerId, mergedIntoId: null },
          select: { leadId: true, externalUserId: true },
        })
      : [];
    const leadIds = [
      ...new Set([
        ...(leadId ? [leadId] : []),
        ...(identities.map((i) => i.leadId).filter(Boolean) as string[]),
      ]),
    ];
    const extIds = identities.map((i) => i.externalUserId).filter(Boolean);

    const conv =
      leadIds.length || extIds.length
        ? await this.prisma.chatbotConversation.findFirst({
            where: {
              organizationId,
              OR: [
                ...(leadIds.length ? [{ linkedLeadId: { in: leadIds } }] : []),
                ...(extIds.length ? [{ externalUserId: { in: extIds } }] : []),
              ],
            },
            orderBy: { updatedAt: 'desc' },
            include: {
              messages: {
                where: sinceIso ? { createdAt: { gte: new Date(sinceIso) } } : undefined,
                orderBy: { createdAt: 'asc' },
                take: 30,
              },
            },
          })
        : null;

    const inboundMessages = (conv?.messages ?? [])
      .filter((m) => m.direction === 'INBOUND' || m.senderType === 'CUSTOMER' || m.role === 'user')
      .map((m) => ({ text: m.message }));

    return {
      inboundMessages,
      humanTakeover: Boolean(conv?.humanTakeover),
      conversationStatus: conv?.status ?? null,
    };
  }

  /** Tạo bản nháp AutomationFlow chăm sóc sau mua (mặc định isActive = false chờ duyệt). */
  async createDraftFlow(
    organizationId: string,
    dto: {
      name?: string;
      funnelId?: string;
      messageTemplateId: string;
      channel?: MessageChannel;
      triggerType?: 'ORDER_COMPLETED' | 'PURCHASED';
      guideDelayMinutes?: number;
      reminderDelayDays?: number;
      repurchaseCycleDays?: number;
      autoCreatePromotion?: boolean;
      autoIssueRefund?: boolean;
      enableUpsell?: boolean;
      autoActivate?: boolean;
    },
    userId?: string,
  ) {
    this.assertGuardrails({
      autoCreatePromotion: dto.autoCreatePromotion,
      autoIssueRefund: dto.autoIssueRefund,
      enableUpsell: dto.enableUpsell,
      autoActivate: dto.autoActivate,
    });
    const tpl = await this.requireApprovedTemplate(organizationId, dto.messageTemplateId);

    const triggerType = dto.triggerType ?? 'ORDER_COMPLETED';
    const flowName = dto.name?.trim() || `Bản nháp chăm sóc sau mua (${tpl.channel}) — Chờ duyệt`;

    const flow = await new PlanPolicy(this.prisma).resource(
      organizationId,
      'flows',
      (tx) => tx.automationFlow.count({ where: { organizationId } }),
      (tx) =>
        tx.automationFlow.create({
          data: {
            organizationId,
            funnelId: dto.funnelId ?? null,
            name: flowName,
            triggerType,
            messageTemplateId: tpl.id,
            channel: dto.channel ?? tpl.channel,
            delayMinutes: Math.max(5, Math.round(dto.guideDelayMinutes ?? 60)),
            triggerConfig: {
              scenario: POST_PURCHASE_SCENARIO_CODE,
              draftOnly: true,
              templateApproved: true,
              safetyPolicy: POST_PURCHASE_SAFETY_POLICY,
              guideDelayMinutes: dto.guideDelayMinutes ?? 60,
              reminderDelayDays: dto.reminderDelayDays ?? 3,
              repurchaseCycleDays: dto.repurchaseCycleDays ?? 25,
            } as unknown as Prisma.InputJsonValue,
            actions: POST_PURCHASE_STAGES.map((stage) => ({
              stage,
              campaignType: POST_PURCHASE_STAGE_SPECS[stage].campaignType,
              messageCategory: POST_PURCHASE_STAGE_SPECS[stage].messageCategory,
              allowAutoPromo: false,
              allowAutoRefund: false,
              allowAutoUpsell: false,
            })) as unknown as Prisma.InputJsonValue,
            isActive: false,
            isPaused: false,
          },
          include: { messageTemplate: true },
        }),
    );

    await this.audit.log({
      organizationId,
      userId,
      action: 'POST_PURCHASE_FLOW_DRAFT_CREATED',
      entityType: 'AUTOMATION_FLOW',
      entityId: flow.id,
      metadata: redactForAudit({
        templateId: tpl.id,
        templateApprovalStatus: tpl.approvalStatus,
        isActive: false,
        safetyPolicy: POST_PURCHASE_SAFETY_POLICY,
      }) as Prisma.InputJsonValue,
    });

    return flow;
  }

  /**
   * Tạo chuỗi bản nháp sau mua từ giao dịch 10.1 hợp lệ:
   * - Kiểm tra mẫu đã duyệt, quyền liên hệ (consent/eligibility) và loại tin theo từng giai đoạn.
   * - Điều chỉnh ngay nếu đơn hủy/hoàn hoặc có khiếu nại.
   */
  async createDraftsFromTransaction(
    organizationId: string,
    dto: {
      flowId: string;
      sourceModel: TransactionSourceModel;
      entityId: string;
      stages?: PostPurchaseStage[];
      stageTemplateIds?: Partial<Record<PostPurchaseStage, string>>;
      guideDelayMinutes?: number;
      reminderDelayDays?: number;
      repurchaseCycleDays?: number;
      autoCreatePromotion?: boolean;
      autoIssueRefund?: boolean;
      enableUpsell?: boolean;
      autoActivate?: boolean;
    },
    userId?: string,
  ) {
    this.assertGuardrails({
      autoCreatePromotion: dto.autoCreatePromotion,
      autoIssueRefund: dto.autoIssueRefund,
      enableUpsell: dto.enableUpsell,
      autoActivate: dto.autoActivate,
    });

    const flow = await this.prisma.automationFlow.findFirst({
      where: { id: dto.flowId, organizationId },
      include: { messageTemplate: true },
    });
    if (!flow) throw new NotFoundException('Không tìm thấy quy trình automation thuộc tổ chức');

    const { events, leadId: orderLeadId } = await this.loadNormalizedTransaction(
      organizationId,
      dto.sourceModel,
      dto.entityId,
    );
    const createdEvent = events[0];
    const customerId = createdEvent?.customerId ?? null;
    const complaintCtx = await this.loadCustomerComplaintContext(
      organizationId,
      customerId,
      orderLeadId,
      createdEvent?.occurredAt,
    );

    const decision = evaluatePostPurchaseAdjustment({
      events,
      inboundMessages: complaintCtx.inboundMessages,
      humanTakeover: complaintCtx.humanTakeover,
      conversationStatus: complaintCtx.conversationStatus,
    });

    if (decision.action === 'BLOCKED_NON_CUSTOMER_TRANSACTION') {
      throw new ForbiddenException(decision.reasonVi);
    }

    if (
      decision.action === 'CANCEL_CARE_ON_CANCEL_OR_REFUND' ||
      decision.action === 'CANCEL_CARE_AND_HANDOFF_COMPLAINT'
    ) {
      const adj = await this.adjustExistingDraftsForDecision(organizationId, {
        entityId: dto.entityId,
        customerId,
        leadId: orderLeadId,
        decision,
        userId,
      });
      return {
        createdCount: 0,
        adjusted: true,
        decision,
        adjustmentSummary: adj,
        drafts: [],
        blockedStages: [],
      };
    }

    const customer = customerId
      ? await this.prisma.customer.findFirst({
          where: { id: customerId, organizationId },
          select: { id: true, name: true, phone: true },
        })
      : null;

    const requestedStages = (dto.stages?.length ? dto.stages : [...POST_PURCHASE_STAGES]).filter(
      (s) => decision.allowedStages.includes(s),
    );
    const schedulePlan = computePostPurchaseSchedulePlan({
      anchorIso:
        decision.orderState?.qualifyingOccurredAt ??
        createdEvent?.occurredAt ??
        new Date().toISOString(),
      stages: requestedStages,
      items: decision.activeItems,
      guideDelayMinutes: dto.guideDelayMinutes,
      reminderDelayDays: dto.reminderDelayDays,
      repurchaseCycleDays: dto.repurchaseCycleDays,
    });

    const drafts: Array<{
      id: string;
      stage: PostPurchaseStage;
      scheduledAt: string;
      campaignType: string;
      taskId: string;
    }> = [];
    const blockedStages: Array<{
      stage: PostPurchaseStage;
      reasonCode: string;
      reasonMessage: string;
    }> = [];

    for (const slot of schedulePlan) {
      const spec = POST_PURCHASE_STAGE_SPECS[slot.stage];
      const tplId = dto.stageTemplateIds?.[slot.stage] ?? flow.messageTemplateId;
      if (!tplId) {
        blockedStages.push({
          stage: slot.stage,
          reasonCode: 'MISSING_APPROVED_TEMPLATE',
          reasonMessage: 'Thiếu mẫu nội dung đã duyệt (APPROVED) cho giai đoạn này.',
        });
        continue;
      }

      const tpl = await this.prisma.messageTemplate.findFirst({
        where: { id: tplId, organizationId },
      });
      if (!tpl) {
        blockedStages.push({
          stage: slot.stage,
          reasonCode: 'TEMPLATE_NOT_FOUND',
          reasonMessage: 'Mẫu tin không thuộc tổ chức.',
        });
        continue;
      }
      const gCheck = validatePostPurchaseGuardrails({
        templateApprovalStatus: tpl.approvalStatus,
        templateBody: tpl.body,
      });
      if (!gCheck.allowed) {
        throw new ForbiddenException(gCheck.violations.map((v) => v.message).join(' '));
      }

      // Check contact permission & messaging eligibility for the stage's message/campaign type
      const elig = await this.eligibility.checkBeforeSend({
        organizationId,
        channel: (tpl.channel || flow.channel) as MessageChannel,
        campaignType: spec.campaignType,
        flowId: flow.id,
        templateId: tpl.id,
        customerId: customerId ?? undefined,
        leadId: orderLeadId ?? undefined,
      });

      if (!elig.eligible) {
        blockedStages.push({
          stage: slot.stage,
          reasonCode: elig.reasonCode ?? 'INELIGIBLE_CONTACT',
          reasonMessage: elig.reasonMessage ?? 'Không đủ quyền liên hệ / điều kiện kênh.',
        });
        continue;
      }

      if (spec.requiresExplicitMarketingOptIn && customerId) {
        const optedInIdent = await this.prisma.messagingContactIdentity.findFirst({
          where: {
            organizationId,
            customerId,
            channel: (tpl.channel || flow.channel) as MessageChannel,
            mergedIntoId: null,
            optedOut: false,
            isBlocked: false,
            consentStatus: 'OPTED_IN',
          },
          select: { id: true },
        });
        if (!optedInIdent) {
          blockedStages.push({
            stage: slot.stage,
            reasonCode: 'REPURCHASE_MARKETING_CONSENT_REQUIRED',
            reasonMessage:
              'Khách chưa có xác nhận đồng ý nhận tin đề xuất mua lại (consentStatus=OPTED_IN).',
          });
          continue;
        }
      }

      const itemSummary = slot.activeItems.map((i) => `${i.name} (x${i.netQuantity})`).join(', ');
      const renderedContent = renderTemplate(tpl.body, {
        name: customer?.name ?? 'Quý khách',
        phone: customer?.phone ?? '',
        service: itemSummary,
        product: itemSummary,
        orderCode: decision.orderState?.entityCode ?? dto.entityId,
      });

      const idempotencyKey = `postcare:${flow.id}:${dto.sourceModel}:${dto.entityId}:${slot.stage}`;
      const existingLog = await this.prisma.automationLog.findUnique({
        where: {
          organizationId_idempotencyKey: {
            organizationId,
            idempotencyKey,
          },
        },
      });
      if (existingLog) {
        const em = asObj(existingLog.result);
        drafts.push({
          id: existingLog.id,
          stage: slot.stage,
          scheduledAt: slot.scheduledAt,
          campaignType: spec.campaignType,
          taskId: String(em.taskId ?? ''),
        });
        continue;
      }

      const task = await this.prisma.crmTask.create({
        data: {
          organizationId,
          customerId: customerId ?? undefined,
          leadId: orderLeadId ?? undefined,
          title: `Duyệt chăm sóc sau mua (${spec.labelVi}): ${customer?.name ?? 'Khách hàng'} [${decision.orderState?.entityCode ?? ''}]`,
          source: POST_PURCHASE_STEP,
          status: 'OPEN',
          dueAt: new Date(slot.scheduledAt),
        },
      });

      const log = await this.prisma.automationLog.create({
        data: {
          organizationId,
          automationFlowId: flow.id,
          customerId: customerId ?? undefined,
          leadId: orderLeadId ?? undefined,
          channel: (tpl.channel || flow.channel) as never,
          renderedContent,
          status: 'PENDING',
          stepName: POST_PURCHASE_STEP,
          idempotencyKey,
          result: {
            scenario: POST_PURCHASE_SCENARIO_CODE,
            isDraft: true,
            awaitingApproval: true,
            stage: slot.stage,
            campaignType: spec.campaignType,
            providerMode: elig.providerMode,
            messageCategory: spec.messageCategory,
            sourceModel: dto.sourceModel,
            entityId: dto.entityId,
            entityCode: decision.orderState?.entityCode ?? null,
            templateId: tpl.id,
            templateApprovalStatus: tpl.approvalStatus,
            scheduledAt: slot.scheduledAt,
            activeItems: slot.activeItems,
            partialRefundAdjusted: decision.action === 'PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS',
            safetyPolicy: POST_PURCHASE_SAFETY_POLICY,
            taskId: task.id,
          } as unknown as Prisma.InputJsonValue,
        },
      });

      drafts.push({
        id: log.id,
        stage: slot.stage,
        scheduledAt: slot.scheduledAt,
        campaignType: spec.campaignType,
        taskId: task.id,
      });
    }

    await this.audit.log({
      organizationId,
      userId,
      action: 'POST_PURCHASE_DRAFTS_PREPARED',
      entityType: dto.sourceModel,
      entityId: dto.entityId,
      metadata: redactForAudit({
        flowId: flow.id,
        decisionAction: decision.action,
        createdCount: drafts.length,
        blockedStagesCount: blockedStages.length,
      }) as Prisma.InputJsonValue,
    });

    return {
      createdCount: drafts.length,
      adjusted: decision.action !== 'PROCEED_NORMAL_CARE',
      decision,
      drafts,
      blockedStages,
      safetyPolicy: POST_PURCHASE_SAFETY_POLICY,
    };
  }

  private async adjustExistingDraftsForDecision(
    organizationId: string,
    input: {
      entityId: string;
      customerId: string | null;
      leadId: string | null;
      decision: ReturnType<typeof evaluatePostPurchaseAdjustment>;
      userId?: string;
    },
  ) {
    const pending = await this.prisma.automationLog.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        stepName: POST_PURCHASE_STEP,
        ...(input.customerId ? { customerId: input.customerId } : {}),
      },
    });

    let cancelledDrafts = 0;
    let updatedDrafts = 0;
    let cancelledTasks = 0;

    for (const row of pending) {
      const meta = asObj(row.result);
      if (meta.entityId && meta.entityId !== input.entityId) continue;
      const stage = meta.stage as PostPurchaseStage | undefined;
      const taskId = typeof meta.taskId === 'string' ? meta.taskId : null;

      if (!stage || input.decision.cancelledStages.includes(stage)) {
        await this.prisma.automationLog.update({
          where: { id: row.id },
          data: {
            status: 'SKIPPED',
            executedAt: new Date(),
            result: {
              ...meta,
              cancelled: true,
              adjustmentAction: input.decision.action,
              adjustmentReasonCode: input.decision.reasonCode,
              adjustmentReasonVi: input.decision.reasonVi,
              adjustedAt: new Date().toISOString(),
            } as unknown as Prisma.InputJsonValue,
          },
        });
        cancelledDrafts += 1;
        if (taskId) {
          const r = await this.prisma.crmTask.updateMany({
            where: { id: taskId, organizationId, status: 'OPEN' },
            data: { status: 'CANCELLED' },
          });
          cancelledTasks += r.count;
        }
      } else if (input.decision.action === 'PAUSE_REPURCHASE_KEEP_ACTIVE_ITEMS') {
        await this.prisma.automationLog.update({
          where: { id: row.id },
          data: {
            result: {
              ...meta,
              partialRefundAdjusted: true,
              activeItems: input.decision.activeItems,
              adjustmentReasonCode: input.decision.reasonCode,
              adjustmentReasonVi: input.decision.reasonVi,
              adjustedAt: new Date().toISOString(),
            } as unknown as Prisma.InputJsonValue,
          },
        });
        updatedDrafts += 1;
      }
    }

    let handoffTaskId: string | null = null;
    if (input.decision.requiresStaffHandoff) {
      const handoff = await this.prisma.crmTask.create({
        data: {
          organizationId,
          customerId: input.customerId ?? undefined,
          leadId: input.leadId ?? undefined,
          title: `Xử lý chăm sóc sau mua (${input.decision.reasonCode}): ${input.decision.reasonVi.slice(0, 140)}`,
          source: 'post_purchase_handoff',
          status: 'OPEN',
        },
      });
      handoffTaskId = handoff.id;
    }

    return { cancelledDrafts, updatedDrafts, cancelledTasks, handoffTaskId };
  }

  /** Điều chỉnh luồng sau mua khi phát sinh hủy đơn, hoàn tiền hoặc khiếu nại mới. */
  async adjustForTransactionOrComplaint(
    organizationId: string,
    dto: {
      sourceModel: TransactionSourceModel;
      entityId: string;
      complaintText?: string;
    },
    userId?: string,
  ) {
    const { events, leadId } = await this.loadNormalizedTransaction(
      organizationId,
      dto.sourceModel,
      dto.entityId,
    );
    const customerId = events[0]?.customerId ?? null;
    const complaintCtx = await this.loadCustomerComplaintContext(
      organizationId,
      customerId,
      leadId,
      events[0]?.occurredAt,
    );
    const inbound = [
      ...complaintCtx.inboundMessages,
      ...(dto.complaintText?.trim() ? [{ text: dto.complaintText.trim() }] : []),
    ];

    const decision = evaluatePostPurchaseAdjustment({
      events,
      inboundMessages: inbound,
      humanTakeover: complaintCtx.humanTakeover,
      conversationStatus: complaintCtx.conversationStatus,
    });

    const summary = await this.adjustExistingDraftsForDecision(organizationId, {
      entityId: dto.entityId,
      customerId,
      leadId,
      decision,
      userId,
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'POST_PURCHASE_FLOW_ADJUSTED',
      entityType: dto.sourceModel,
      entityId: dto.entityId,
      metadata: redactForAudit({
        action: decision.action,
        reasonCode: decision.reasonCode,
        ...summary,
      }) as Prisma.InputJsonValue,
    });

    return { decision, ...summary };
  }

  listPendingDrafts(organizationId: string) {
    return this.prisma.automationLog.findMany({
      where: {
        organizationId,
        status: 'PENDING',
        stepName: POST_PURCHASE_STEP,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Duyệt và gửi bản nháp chăm sóc sau mua:
   * kiểm tra lại giao dịch, khiếu nại, quyền liên hệ và mẫu đã duyệt ngay trước outbound.
   */
  async approveAndSendDraft(
    organizationId: string,
    draftLogId: string,
    userId?: string,
    customSender?: (input: {
      organizationId: string;
      channel: MessageChannel;
      customerId?: string | null;
      renderedContent: string;
      campaignType: string;
    }) => Promise<PostPurchaseSendResult>,
  ) {
    const draft = await this.prisma.automationLog.findFirst({
      where: { id: draftLogId, organizationId, stepName: POST_PURCHASE_STEP },
    });
    if (!draft) throw new NotFoundException('Không tìm thấy bản nháp chăm sóc sau mua');
    if (draft.status !== 'PENDING') {
      return { ok: false, reason: 'draft_not_pending', status: draft.status };
    }

    const meta = asObj(draft.result);
    const sourceModel = meta.sourceModel as TransactionSourceModel;
    const entityId = String(meta.entityId ?? '');
    const stage = (meta.stage as PostPurchaseStage) ?? 'USAGE_GUIDE';
    const templateId = String(meta.templateId ?? '');
    const spec = POST_PURCHASE_STAGE_SPECS[stage];

    if (templateId) {
      await this.requireApprovedTemplate(organizationId, templateId);
    }

    const { events, leadId } = await this.loadNormalizedTransaction(
      organizationId,
      sourceModel,
      entityId,
    );
    const complaintCtx = await this.loadCustomerComplaintContext(
      organizationId,
      draft.customerId,
      draft.leadId ?? leadId,
      events[0]?.occurredAt,
    );
    const decision = evaluatePostPurchaseAdjustment({
      events,
      inboundMessages: complaintCtx.inboundMessages,
      humanTakeover: complaintCtx.humanTakeover,
      conversationStatus: complaintCtx.conversationStatus,
    });

    if (!decision.allowedStages.includes(stage)) {
      const adj = await this.adjustExistingDraftsForDecision(organizationId, {
        entityId,
        customerId: draft.customerId,
        leadId: draft.leadId ?? leadId,
        decision,
        userId,
      });
      return { ok: false, stopped: true, decision, adjustment: adj };
    }

    const elig = await this.eligibility.checkBeforeSend({
      organizationId,
      channel: (draft.channel ?? 'ZALO') as MessageChannel,
      campaignType: spec.campaignType,
      flowId: draft.automationFlowId,
      templateId: templateId || undefined,
      customerId: draft.customerId ?? undefined,
      leadId: draft.leadId ?? undefined,
    });
    if (!elig.eligible) {
      return {
        ok: false,
        stopped: true,
        reasonCode: elig.reasonCode,
        reasonMessage: elig.reasonMessage,
      };
    }

    const sendRes = customSender
      ? await customSender({
          organizationId,
          channel: (draft.channel ?? 'ZALO') as MessageChannel,
          customerId: draft.customerId,
          renderedContent: draft.renderedContent || '',
          campaignType: spec.campaignType,
        })
      : await this.sendLiveChannel({
          organizationId,
          channel: (draft.channel ?? 'ZALO') as MessageChannel,
          customerId: draft.customerId,
          renderedContent: draft.renderedContent || '',
        });

    if (!sendRes.success) {
      return { ok: false, reasonCode: sendRes.reasonCode, message: sendRes.message };
    }

    const sentAt = new Date();
    await this.prisma.automationLog.update({
      where: { id: draft.id },
      data: {
        status: 'SENT',
        executedAt: sentAt,
        result: {
          ...meta,
          awaitingApproval: false,
          approvedAndSentAt: sentAt.toISOString(),
          providerMessageId: sendRes.messageId ?? null,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    if (typeof meta.taskId === 'string') {
      await this.prisma.crmTask.updateMany({
        where: { id: meta.taskId, organizationId, status: 'OPEN' },
        data: { status: 'DONE' },
      });
    }

    return { ok: true, sent: true, logId: draft.id, messageId: sendRes.messageId ?? null };
  }

  private async sendLiveChannel(params: {
    organizationId: string;
    channel: MessageChannel;
    customerId?: string | null;
    renderedContent: string;
  }): Promise<PostPurchaseSendResult> {
    if (process.env.MESSAGING_LIVE_SEND !== 'true' || !this.channelConnections) {
      return {
        success: false,
        reasonCode: 'DRY_RUN_NO_PROVIDER',
        message: 'Chưa bật MESSAGING_LIVE_SEND=true — giữ trạng thái chờ an toàn.',
      };
    }

    const ident = params.customerId
      ? await this.prisma.messagingContactIdentity.findFirst({
          where: {
            organizationId: params.organizationId,
            customerId: params.customerId,
            channel: params.channel,
            mergedIntoId: null,
            optedOut: false,
            isBlocked: false,
          },
          orderBy: { lastInboundAt: 'desc' },
        })
      : null;
    if (!ident) {
      return {
        success: false,
        reasonCode: 'IDENTITY_NOT_FOUND',
        message: 'Không tìm thấy định danh hợp lệ',
      };
    }

    const conn = await this.prisma.messagingChannelConnection.findFirst({
      where: {
        organizationId: params.organizationId,
        channel: params.channel,
        status: MessagingChannelAccountStatus.ACTIVE,
        isPaused: false,
      },
      orderBy: { lastSyncedAt: 'desc' },
    });
    if (!conn) {
      return {
        success: false,
        reasonCode: 'CONNECTION_INACTIVE',
        message: 'Kết nối kênh không khả dụng',
      };
    }

    const creds = this.channelConnections.decryptCredentials(conn.encryptedCredentials);
    if (params.channel === 'MESSENGER') {
      const out = await sendMessengerHttp({
        pageAccessToken: creds.pageAccessToken || creds.accessToken || '',
        recipientId: ident.externalUserId,
        text: params.renderedContent,
      });
      return {
        success: out.success,
        messageId: out.messageId,
        reasonCode: out.reasonCode,
        message: out.message,
      };
    }
    if (params.channel === 'ZALO') {
      let token = creds.accessToken || creds.oaAccessToken || '';
      if (conn.providerKind === MessagingProviderKind.ZALO_OA) {
        const ref = await this.channelConnections
          .ensureFreshZaloAccessToken(params.organizationId, conn.id)
          .catch(() => null);
        if (ref?.accessToken) token = ref.accessToken;
      }
      const out = await sendZaloOaHttp({
        accessToken: token,
        recipientId: ident.externalUserId,
        text: params.renderedContent,
      });
      return {
        success: out.success,
        messageId: out.messageId,
        reasonCode: out.reasonCode,
        message: out.message,
      };
    }
    return {
      success: false,
      reasonCode: 'UNSUPPORTED_CHANNEL',
      message: `Chưa hỗ trợ gửi kênh ${params.channel}`,
    };
  }
}
