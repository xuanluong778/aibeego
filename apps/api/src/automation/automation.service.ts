import { PlanPolicy } from '@marketingspa/database';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AutomationLogStatus,
  MessageChannel,
  MessageTemplateApprovalStatus,
  Prisma,
} from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TenantOwnershipService } from '../common/services/tenant-ownership.service';
import { MessagingEligibilityService } from '../messaging/messaging-eligibility.service';
import { redactForAudit } from '../common/utils/token-security.util';
import {
  CreateMessageTemplateDto,
  UpdateMessageTemplateDto,
  CreateAutomationFlowDto,
  UpdateAutomationFlowDto,
  SimulateAutomationDto,
  TemplateQueryDto,
  LogQueryDto,
} from './dto/automation.dto';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';
import {
  extractTemplateVariables,
  renderTemplate,
  TEMPLATE_VARIABLES,
} from './template-renderer.util';
import {
  buildDefaultQuoteFollowUpWorkflowDraft,
  evaluateQuoteFollowUpReadiness,
  getQuoteFollowUpContractSpec,
  normalizeQuoteFollowUpConfig,
  previewTemplateContent,
  QUOTE_FOLLOWUP_SCENARIO_CODE,
  type QuoteEventFact,
  type QuoteFollowUpCustomerFacts,
  type QuoteFollowUpScenarioConfig,
} from '@marketingspa/shared';
import type {
  CreateQuoteFollowUpDraftDto,
  EvaluateQuoteFollowUpPreviewDto,
  PreviewMessageTemplateDto,
} from './dto/automation.dto';

@Injectable()
export class AutomationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly tenant: TenantOwnershipService,
    private readonly eligibility: MessagingEligibilityService,
  ) {}

  getVariableCatalog() {
    return TEMPLATE_VARIABLES;
  }

  getQuoteFollowUpContract() {
    return getQuoteFollowUpContractSpec();
  }

  evaluateQuoteFollowUpPreview(dto: EvaluateQuoteFollowUpPreviewDto) {
    const config = normalizeQuoteFollowUpConfig(dto.config);
    return evaluateQuoteFollowUpReadiness({
      config,
      quote: dto.quote as unknown as QuoteEventFact,
      facts: dto.facts as unknown as QuoteFollowUpCustomerFacts,
      now: dto.now,
    });
  }

  async createQuoteFollowUpDraftFlow(
    organizationId: string,
    dto: CreateQuoteFollowUpDraftDto,
    userId?: string,
  ) {
    if (dto.messageTemplateId) {
      await this.ensureTemplate(organizationId, dto.messageTemplateId);
    }
    const draft = buildDefaultQuoteFollowUpWorkflowDraft({
      name: dto.name,
      funnelId: dto.funnelId,
      messageTemplateId: dto.messageTemplateId,
      config: dto.config as Partial<QuoteFollowUpScenarioConfig>,
    });

    const flow = await new PlanPolicy(this.prisma).resource(
      organizationId,
      'flows',
      (tx) => tx.automationFlow.count({ where: { organizationId } }),
      (tx) =>
        tx.automationFlow.create({
          data: {
            organizationId,
            funnelId: draft.funnelId,
            name: draft.name,
            triggerType: draft.triggerType,
            messageTemplateId: draft.messageTemplateId,
            channel: draft.channel,
            delayMinutes: draft.delayMinutes,
            triggerConfig: draft.triggerConfig as unknown as Prisma.InputJsonValue,
            actions: draft.actions as Prisma.InputJsonValue,
            isActive: false,
            isPaused: false,
            quietHoursStart: draft.quietHoursStart,
            quietHoursEnd: draft.quietHoursEnd,
            maxSendsPerDay: draft.maxSendsPerDay,
            cooldownMinutes: draft.cooldownMinutes,
          },
          include: { messageTemplate: true },
        }),
    );

    await this.audit.log({
      organizationId,
      userId,
      action: 'QUOTE_FOLLOWUP_FLOW_DRAFT_CREATED',
      entityType: 'AUTOMATION_FLOW',
      entityId: flow.id,
      metadata: redactForAudit({
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        waitMinutes: draft.delayMinutes,
        channel: draft.channel,
        isActive: flow.isActive,
      }) as Prisma.InputJsonValue,
    });

    return flow;
  }

  async listTemplates(organizationId: string, query: TemplateQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where: Prisma.MessageTemplateWhereInput = { organizationId };
    if (query.channel) {
      where.channel = query.channel;
    }
    const [items, total] = await Promise.all([
      this.prisma.messageTemplate.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
      this.prisma.messageTemplate.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  async createTemplate(organizationId: string, dto: CreateMessageTemplateDto, userId?: string) {
    const variables = dto.variables ?? extractTemplateVariables(dto.body);
    const template = await this.prisma.messageTemplate.create({
      data: {
        organizationId,
        name: dto.name,
        channel: dto.channel,
        subject: dto.subject,
        body: dto.body,
        variables,
        isActive: dto.isActive ?? true,
        campaignKind: dto.campaignKind,
        providerMode: dto.providerMode,
        providerTemplateId: dto.providerTemplateId,
        approvalStatus: dto.approvalStatus ?? MessageTemplateApprovalStatus.DRAFT,
        mediaUrl: dto.mediaUrl,
        ctaLabel: dto.ctaLabel,
        ctaUrl: dto.ctaUrl,
        variableFallbacks: (dto.variableFallbacks ?? {}) as Prisma.InputJsonValue,
        contentBlocks: (dto.contentBlocks ?? []) as Prisma.InputJsonValue,
      },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_TEMPLATE_CREATED',
      entityType: 'MESSAGE_TEMPLATE',
      entityId: template.id,
      metadata: redactForAudit({ name: dto.name, channel: dto.channel }) as Prisma.InputJsonValue,
    });
    return template;
  }

  async updateTemplate(
    organizationId: string,
    id: string,
    dto: UpdateMessageTemplateDto,
    userId?: string,
  ) {
    await this.ensureTemplate(organizationId, id);
    const { variables, body, variableFallbacks, contentBlocks, ...rest } = dto;
    const template = await this.prisma.messageTemplate.update({
      where: { id },
      data: {
        ...rest,
        ...(body !== undefined && { body }),
        ...(variables !== undefined
          ? { variables }
          : body !== undefined
            ? { variables: extractTemplateVariables(body) }
            : {}),
        ...(variableFallbacks !== undefined && {
          variableFallbacks: variableFallbacks as Prisma.InputJsonValue,
        }),
        ...(contentBlocks !== undefined && {
          contentBlocks: contentBlocks as Prisma.InputJsonValue,
        }),
      },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_TEMPLATE_UPDATED',
      entityType: 'MESSAGE_TEMPLATE',
      entityId: id,
      metadata: redactForAudit(dto) as Prisma.InputJsonValue,
    });
    return template;
  }

  async previewTemplate(organizationId: string, id: string, dto: PreviewMessageTemplateDto) {
    const template = await this.ensureTemplate(organizationId, id);
    return previewTemplateContent({
      body: template.body,
      context: dto.context ?? {},
      fallbacks: (template.variableFallbacks ?? {}) as Record<string, string>,
      mediaUrl: template.mediaUrl,
      ctaLabel: template.ctaLabel,
      ctaUrl: template.ctaUrl,
    });
  }

  async deleteTemplate(organizationId: string, id: string, userId?: string) {
    await this.ensureTemplate(organizationId, id);
    const template = await this.prisma.messageTemplate.update({
      where: { id },
      data: { isActive: false },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_TEMPLATE_DELETED',
      entityType: 'MESSAGE_TEMPLATE',
      entityId: id,
    });
    return template;
  }

  listFunnels(organizationId: string) {
    return this.prisma.funnelRecommendation.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        prompt: true,
        selectedSlug: true,
        completeGeneratedAt: true,
        createdAt: true,
      },
    });
  }

  listFlows(organizationId: string) {
    return this.prisma.automationFlow.findMany({
      where: { organizationId },
      include: { messageTemplate: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFlow(
    organizationId: string,
    dto: CreateAutomationFlowDto,
    userId?: string,
    canApprove = false,
  ) {
    if (dto.messageTemplateId) {
      await this.ensureTemplate(organizationId, dto.messageTemplateId);
    }

    const rawCfg = (dto.triggerConfig ?? {}) as Record<string, unknown>;
    const isQuoteScenario =
      dto.triggerType === 'NO_REPLY' &&
      (rawCfg.scenario === QUOTE_FOLLOWUP_SCENARIO_CODE || Boolean(rawCfg.quoteFollowUp));

    // Kịch bản hỏi giá mặc định tạo ở trạng thái bản nháp chờ duyệt (isActive = false)
    const isActive = isQuoteScenario
      ? dto.isActive === true && canApprove
      : dto.isActive !== undefined
        ? dto.isActive
        : canApprove;
    if (isActive && !canApprove) {
      throw new BadRequestException('Cần quyền automation.campaign.approve để kích hoạt flow');
    }

    let normalizedTriggerConfig = rawCfg;
    let delayMinutes = dto.delayMinutes ?? 0;
    let quietHoursStart = dto.quietHoursStart;
    let quietHoursEnd = dto.quietHoursEnd;
    let maxSendsPerDay = dto.maxSendsPerDay;
    let cooldownMinutes = dto.cooldownMinutes ?? 0;

    if (isQuoteScenario) {
      const qf = normalizeQuoteFollowUpConfig({
        ...(rawCfg.quoteFollowUp && typeof rawCfg.quoteFollowUp === 'object'
          ? (rawCfg.quoteFollowUp as Record<string, unknown>)
          : {}),
        ...(dto.delayMinutes !== undefined ? { waitMinutes: dto.delayMinutes } : {}),
        ...(dto.quietHoursStart !== undefined ? { quietHoursStart: dto.quietHoursStart } : {}),
        ...(dto.quietHoursEnd !== undefined ? { quietHoursEnd: dto.quietHoursEnd } : {}),
      });
      normalizedTriggerConfig = {
        ...rawCfg,
        scenario: QUOTE_FOLLOWUP_SCENARIO_CODE,
        quoteFollowUp: qf,
        ...(isActive ? { activatedAt: new Date().toISOString() } : {}),
      };
      delayMinutes = qf.waitMinutes;
      quietHoursStart = qf.quietHoursStart ?? undefined;
      quietHoursEnd = qf.quietHoursEnd ?? undefined;
      maxSendsPerDay = maxSendsPerDay ?? qf.contactLimits.maxSendsPerDay;
      cooldownMinutes = dto.cooldownMinutes ?? qf.contactLimits.cooldownMinutes;
    }

    const flow = await new PlanPolicy(this.prisma).resource(
      organizationId,
      'flows',
      (tx) => tx.automationFlow.count({ where: { organizationId } }),
      (tx) =>
        tx.automationFlow.create({
          data: {
            organizationId,
            funnelId: dto.funnelId,
            name: dto.name,
            triggerType: dto.triggerType,
            messageTemplateId: dto.messageTemplateId,
            channel: dto.channel,
            delayMinutes,
            triggerConfig: normalizedTriggerConfig as Prisma.InputJsonValue,
            actions: (dto.actions ?? []) as Prisma.InputJsonValue,
            isActive,
            isPaused: dto.isPaused ?? false,
            quietHoursStart,
            quietHoursEnd,
            maxSendsPerDay,
            cooldownMinutes,
          },
          include: { messageTemplate: true },
        }),
    );
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_FLOW_CREATED',
      entityType: 'AUTOMATION_FLOW',
      entityId: flow.id,
      metadata: redactForAudit({
        name: dto.name,
        triggerType: dto.triggerType,
      }) as Prisma.InputJsonValue,
    });
    return flow;
  }

  async updateFlow(
    organizationId: string,
    id: string,
    dto: UpdateAutomationFlowDto,
    userId?: string,
    canApprove = false,
  ) {
    const existing = await this.ensureFlow(organizationId, id);
    if (dto.messageTemplateId) {
      await this.ensureTemplate(organizationId, dto.messageTemplateId);
    }
    if (dto.isActive === true && !canApprove) {
      throw new BadRequestException('Dùng endpoint approve để kích hoạt flow');
    }
    if (dto.isActive === false && existing.isActive) {
      // allowed — deactivate without approve
    }

    const { triggerConfig, actions, ...rest } = dto;
    const flow = await this.prisma.automationFlow.update({
      where: { id },
      data: {
        ...rest,
        ...(triggerConfig !== undefined && {
          triggerConfig: triggerConfig as Prisma.InputJsonValue,
        }),
        ...(actions !== undefined && { actions: actions as Prisma.InputJsonValue }),
      },
      include: { messageTemplate: true },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_FLOW_UPDATED',
      entityType: 'AUTOMATION_FLOW',
      entityId: id,
      metadata: redactForAudit(dto) as Prisma.InputJsonValue,
    });
    return flow;
  }

  async approveFlow(organizationId: string, id: string, userId?: string) {
    const existing = await this.ensureFlow(organizationId, id);
    const existingCfg =
      existing.triggerConfig &&
      typeof existing.triggerConfig === 'object' &&
      !Array.isArray(existing.triggerConfig)
        ? (existing.triggerConfig as Record<string, unknown>)
        : {};
    const isQuoteScenario =
      existing.triggerType === 'NO_REPLY' &&
      (existingCfg.scenario === QUOTE_FOLLOWUP_SCENARIO_CODE || Boolean(existingCfg.quoteFollowUp));

    const flow = await this.prisma.automationFlow.update({
      where: { id },
      data: {
        isActive: true,
        ...(isQuoteScenario
          ? {
              triggerConfig: {
                ...existingCfg,
                activatedAt: existingCfg.activatedAt ?? new Date().toISOString(),
              } as unknown as Prisma.InputJsonValue,
            }
          : {}),
      },
      include: { messageTemplate: true },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_FLOW_APPROVED',
      entityType: 'AUTOMATION_FLOW',
      entityId: id,
    });
    return flow;
  }

  async pauseFlow(organizationId: string, id: string, isPaused: boolean, userId?: string) {
    await this.ensureFlow(organizationId, id);
    const flow = await this.prisma.automationFlow.update({
      where: { id },
      data: { isPaused },
      include: { messageTemplate: true },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: isPaused ? 'AUTOMATION_FLOW_PAUSED' : 'AUTOMATION_FLOW_RESUMED',
      entityType: 'AUTOMATION_FLOW',
      entityId: id,
    });
    return flow;
  }

  async deleteFlow(organizationId: string, id: string, userId?: string) {
    await this.ensureFlow(organizationId, id);
    const flow = await this.prisma.automationFlow.update({
      where: { id },
      data: { isActive: false },
    });
    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_FLOW_CANCELLED',
      entityType: 'AUTOMATION_FLOW',
      entityId: id,
    });
    return flow;
  }

  /** Placeholder: giả lập gửi tin — render template + ghi AutomationLog */
  async simulate(
    organizationId: string,
    flowId: string,
    dto: SimulateAutomationDto,
    userId?: string,
  ) {
    const flow = await this.ensureFlow(organizationId, flowId);
    if (!flow.isActive) {
      throw new BadRequestException('Flow chưa được duyệt/kích hoạt');
    }
    const template = flow.messageTemplate;
    const channel = flow.channel ?? template?.channel ?? MessageChannel.ZALO;

    const eligibility = await this.eligibility.check({
      organizationId,
      channel,
      campaignType: 'automation',
      flowId: flow.id,
      leadId: dto.leadId,
      customerId: dto.customerId,
      templateId: template?.id,
    });

    if (!eligibility.eligible) {
      const skippedLog = await this.prisma.automationLog.create({
        data: {
          organizationId,
          automationFlowId: flow.id,
          customerId: dto.customerId,
          leadId: dto.leadId,
          channel,
          status: AutomationLogStatus.SKIPPED,
          executedAt: new Date(),
          result: {
            eligibility: JSON.parse(JSON.stringify(eligibility)),
            simulated: true,
          } as Prisma.InputJsonValue,
        },
      });
      return {
        message: eligibility.reasonMessage ?? 'Không đủ điều kiện gửi',
        eligibility,
        log: skippedLog,
      };
    }

    let context: Record<string, string> = { ...(dto.context ?? {}) };

    if (dto.customerId) {
      await this.tenant.assertCustomer(organizationId, dto.customerId);
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.customerId, organizationId },
        include: { branch: true },
      });
      if (customer) {
        context = {
          ...context,
          customer_name: customer.name,
          branch_name: customer.branch?.name ?? context.branch_name ?? '',
        };
      }
    }

    if (dto.leadId) {
      await this.tenant.assertLead(organizationId, dto.leadId);
      const lead = await this.prisma.lead.findFirst({
        where: { id: dto.leadId, organizationId },
      });
      if (lead) {
        context = {
          ...context,
          customer_name: lead.name,
        };
      }
    }

    const bodyTemplate = template?.body ?? 'Tin nhắn giả lập — chưa gắn template';
    const renderedContent = renderTemplate(bodyTemplate, context);

    const log = await this.prisma.automationLog.create({
      data: {
        organizationId,
        automationFlowId: flow.id,
        customerId: dto.customerId,
        leadId: dto.leadId,
        channel,
        renderedContent,
        status: AutomationLogStatus.SENT,
        executedAt: new Date(),
        result: {
          simulated: true,
          channel,
          delayMinutes: flow.delayMinutes,
          message: 'Tin nhắn giả lập — chưa gửi thật ở MVP',
          eligibility: JSON.parse(JSON.stringify(eligibility)),
        } as Prisma.InputJsonValue,
      },
      include: { customer: true, lead: true, automationFlow: true },
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'AUTOMATION_FLOW_SENT',
      entityType: 'AUTOMATION_FLOW',
      entityId: flow.id,
      metadata: redactForAudit({
        logId: log.id,
        channel,
        customerId: dto.customerId,
        leadId: dto.leadId,
        simulated: true,
      }) as Prisma.InputJsonValue,
    });

    return { message: 'Automation đã chạy giả lập', log };
  }

  async listLogs(organizationId: string, query: LogQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where: Prisma.AutomationLogWhereInput = {
      organizationId,
      ...(query.channel && { channel: query.channel }),
    };
    const [items, total] = await Promise.all([
      this.prisma.automationLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { automationFlow: true, customer: true, lead: true },
      }),
      this.prisma.automationLog.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  private async ensureTemplate(organizationId: string, id: string) {
    const t = await this.prisma.messageTemplate.findFirst({ where: { id, organizationId } });
    if (!t) throw new NotFoundException('Template không tồn tại');
    return t;
  }

  private async ensureFlow(organizationId: string, id: string) {
    const f = await this.prisma.automationFlow.findFirst({
      where: { id, organizationId },
      include: { messageTemplate: true },
    });
    if (!f) throw new NotFoundException('Automation flow không tồn tại');
    return f;
  }
}
