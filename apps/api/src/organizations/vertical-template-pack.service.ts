import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildVerticalTemplatePreview,
  getVerticalTemplatePack,
  PUBLIC_VERTICAL_TEMPLATE_PACKS,
  SME_GENERAL_TEMPLATE_PACK,
  type VerticalTemplatePackDefinition,
  type VerticalTemplatePreviewResult,
} from '@marketingspa/shared';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { inspectMissionReadiness } from '../marketing-autopilot/orchestrator/approval-package-readiness.util';
import { PrismaService } from '../prisma/prisma.service';

export interface ApplyVerticalTemplateResult {
  alreadyApplied: boolean;
  draftOnly: true;
  autoActivatedFlows: false;
  autoApprovedTemplates: false;
  crossTenantDataCopied: false;
  packId: string;
  version: string;
  preview: VerticalTemplatePreviewResult;
  created: {
    botId: string | null;
    knowledgeSourceId: string | null;
    templateIds: string[];
    flowIds: string[];
  };
}

@Injectable()
export class VerticalTemplatePackService {
  constructor(private readonly prisma: PrismaService) {}

  async listPacksForOrganization(organizationId: string) {
    const packs = await Promise.all(
      PUBLIC_VERTICAL_TEMPLATE_PACKS.map((pack) => this.evaluatePackPreview(organizationId, pack)),
    );
    return {
      organizationId,
      catalogVersion: packs[0]?.catalogVersion ?? SME_GENERAL_TEMPLATE_PACK.version,
      packs,
    };
  }

  async applyPackAsDraft(
    user: Pick<AuthUser, 'id' | 'organizationId'>,
    input?: { packId?: string; serviceIds?: string[] },
  ): Promise<ApplyVerticalTemplateResult> {
    const packId = (input?.packId || SME_GENERAL_TEMPLATE_PACK.id).trim();
    const pack = getVerticalTemplatePack(packId);
    if (!pack) {
      throw new NotFoundException(`Không tìm thấy bộ template quy trình "${packId}"`);
    }

    const preview = await this.evaluatePackPreview(user.organizationId, pack);
    const versionKey = `${pack.id}@${pack.version}`;

    const existingAudit = await this.prisma.auditLog.findFirst({
      where: {
        organizationId: user.organizationId,
        action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT',
        entityType: 'VerticalTemplatePack',
        entityId: versionKey,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingAudit) {
      const meta = (existingAudit.metadata ?? {}) as {
        createdIds?: ApplyVerticalTemplateResult['created'];
      };
      return {
        alreadyApplied: true,
        draftOnly: true,
        autoActivatedFlows: false,
        autoApprovedTemplates: false,
        crossTenantDataCopied: false,
        packId: pack.id,
        version: pack.version,
        preview,
        created: meta.createdIds ?? {
          botId: null,
          knowledgeSourceId: null,
          templateIds: [],
          flowIds: [],
        },
      };
    }

    const org = await this.prisma.organization.findFirst({
      where: { id: user.organizationId },
      select: { id: true, name: true },
    });
    if (!org) throw new NotFoundException('Organization không tồn tại');

    const ownItems = await this.loadOwnCatalogItems(user.organizationId);

    const created = await this.prisma.$transaction(async (tx) => {
      const catalogSummary = ownItems.length
        ? ownItems
            .map((s) =>
              s.durationMinutes > 0
                ? `${s.name} (${s.durationMinutes}p - ${s.price.toLocaleString('vi-VN')}đ)`
                : `${s.name} (${s.price.toLocaleString('vi-VN')}đ)`,
            )
            .join('; ')
        : 'Chưa khai báo sản phẩm/dịch vụ — vui lòng bổ sung giá của doanh nghiệp trước khi kích hoạt.';

      const bot = await tx.chatbotBot.create({
        data: {
          organizationId: user.organizationId,
          botName: `[Template ${pack.id}@${pack.version}] ${org.name} — Trợ lý CSKH & Chốt đơn (Nháp)`,
          businessName: org.name,
          industry: pack.verticalCode,
          mainServices: ownItems.map((s) => s.name).join(', ') || null,
          consultationTone: 'friendly',
          greeting: pack.consultationGuide.openingLineTemplate.replace(
            /\{\{organization_name\}\}/g,
            org.name,
          ),
          status: 'DRAFT',
        },
      });

      const kbContent = [
        `# ${pack.nameVi} (${pack.version})`,
        '',
        '## 1. Câu hỏi sàng lọc',
        ...pack.screeningQuestions.map((q, idx) => `${idx + 1}. ${q.questionVi}`),
        '',
        '## 2. Nguyên tắc tư vấn',
        ...pack.consultationGuide.keyPointsVi.map((k) => `- ${k}`),
        '',
        '## 3. Sản phẩm / Dịch vụ & Báo giá nội bộ (chỉ từ dữ liệu tổ chức hiện tại)',
        catalogSummary,
        '',
        '## 4. Năng lực phục vụ / tồn kho hiện tại',
        preview.capacityAssessmentVi,
      ].join('\n');

      const knowledgeSource = await tx.chatbotKnowledgeSource.create({
        data: {
          organizationId: user.organizationId,
          botId: bot.id,
          sourceType: 'MANUAL',
          title: `[Nháp] Kịch bản sàng lọc & tư vấn (${versionKey})`,
          content: kbContent,
          status: 'draft',
        },
      });

      const templateIds: string[] = [];
      const flowIds: string[] = [];

      for (const bp of pack.automationBlueprints) {
        const tpl = await tx.messageTemplate.create({
          data: {
            organizationId: user.organizationId,
            name: bp.templateNameVi,
            channel: bp.channel,
            body: bp.templateBody,
            variables: bp.variables,
            isActive: false,
            approvalStatus: 'DRAFT',
          },
        });
        templateIds.push(tpl.id);

        const flow = await tx.automationFlow.create({
          data: {
            organizationId: user.organizationId,
            messageTemplateId: tpl.id,
            name: bp.flowNameVi,
            triggerType: bp.triggerType,
            channel: bp.channel,
            delayMinutes: bp.delayMinutes,
            isActive: false,
            isPaused: true,
            quietHoursStart: '21:30',
            quietHoursEnd: '08:00',
            cooldownMinutes: 1440,
            triggerConfig: {
              templatePackId: pack.id,
              templateVersion: pack.version,
              stage: bp.stage,
              requiresManualApproval: true,
              capacityStatusAtDraft: preview.capacityCheck.scheduleAvailability.status,
            },
            actions: [
              {
                type: 'SEND_MESSAGE',
                draftOnly: true,
                messageTemplateId: tpl.id,
                stopConditions: bp.stopConditions,
              },
            ],
          },
        });
        flowIds.push(flow.id);
      }

      const ids = {
        botId: bot.id,
        knowledgeSourceId: knowledgeSource.id,
        templateIds,
        flowIds,
      };

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT',
          entityType: 'VerticalTemplatePack',
          entityId: versionKey,
          metadata: {
            packId: pack.id,
            version: pack.version,
            draftOnly: true,
            capacityStatus: preview.capacityCheck.scheduleAvailability.status,
            createdIds: ids,
          },
        },
      });

      return ids;
    });

    const refreshedPreview = await this.evaluatePackPreview(user.organizationId, pack);
    return {
      alreadyApplied: false,
      draftOnly: true,
      autoActivatedFlows: false,
      autoApprovedTemplates: false,
      crossTenantDataCopied: false,
      packId: pack.id,
      version: pack.version,
      preview: refreshedPreview,
      created,
    };
  }

  private async loadOwnCatalogItems(organizationId: string) {
    const [services, products] = await Promise.all([
      this.prisma.service.findMany({
        where: { organizationId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, price: true, durationMinutes: true },
        take: 15,
      }),
      this.prisma.salesProduct.findMany({
        where: { organizationId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, price: true },
        take: 15,
      }),
    ]);

    return [
      ...services.map((s) => ({
        id: s.id,
        name: s.name,
        price: Number(s.price),
        durationMinutes: s.durationMinutes,
      })),
      ...products.map((p) => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        durationMinutes: 0,
      })),
    ];
  }

  private async evaluatePackPreview(
    organizationId: string,
    pack: VerticalTemplatePackDefinition,
  ): Promise<VerticalTemplatePreviewResult> {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        address: true,
        branches: { where: { isActive: true }, select: { id: true, address: true }, take: 20 },
      },
    });
    if (!org) throw new NotFoundException('Organization không tồn tại');

    const [ownItems, employeeCount, appliedLogs, readinessFacts] = await Promise.all([
      this.loadOwnCatalogItems(organizationId),
      this.prisma.employee.count({ where: { organizationId, isActive: true } }),
      this.prisma.auditLog.findMany({
        where: {
          organizationId,
          action: 'VERTICAL_TEMPLATE_APPLIED_DRAFT',
          entityType: 'VerticalTemplatePack',
        },
        orderBy: { createdAt: 'desc' },
        select: { entityId: true, createdAt: true },
        take: 20,
      }),
      inspectMissionReadiness(this.prisma, { organizationId }),
    ]);

    const branchAddress =
      (org.address || '').trim() ||
      org.branches.map((b) => (b.address || '').trim()).find(Boolean) ||
      null;

    const capacityCheck = readinessFacts.capacityCheck ?? {
      inventory: {
        checked: true,
        status: 'NO_DATA',
        matchedProductName: null,
        stockQty: null,
        message: 'Chưa có dữ liệu tồn kho sản phẩm.',
      },
      scheduleAvailability: {
        checked: true,
        status: 'NO_DATA',
        matchedServiceName: null,
        upcomingBookedCount: null,
        activeStaffCount: 0,
        windowDays: 7,
        message: 'Chưa có dữ liệu dịch vụ hoặc nhân sự để ước lượng lịch trống.',
      },
    };

    return buildVerticalTemplatePreview({
      pack,
      tenantFacts: {
        organizationId: org.id,
        organizationName: org.name,
        branchAddress,
        branchCount: org.branches.length,
        services: ownItems,
        employeeCount,
        ragDocumentCount: readinessFacts.ragDocumentCount ?? 0,
        capacityCheck,
        appliedRecords: appliedLogs.map((l) => {
          const [appliedPackId, appliedVer] = String(l.entityId ?? '').split('@');
          return {
            packId: appliedPackId || undefined,
            version: appliedVer || pack.version,
            appliedAt: l.createdAt.toISOString(),
          };
        }),
      },
    });
  }
}
