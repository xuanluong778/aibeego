import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  ATTRIBUTION_DEDUPE_MODES,
  DEFAULT_SALES_REPORT_TIMEZONE,
  DEFAULT_SOURCE_ATTRIBUTION_RULE,
  SHARED_COST_ALLOCATION_METHODS,
  SOURCE_ATTRIBUTION_VERSION,
  assertUnpaginatedMetricQuery,
  reconcileCrossChannelAttributionAndCosts,
  resolveGroundedSourceEvidence,
  resolveSalesReportRange,
  type AttributionDedupeMode,
  type ContractOrderFact,
  type GroundedSourceSignalInput,
  type ReconcileAdSpendFact,
  type ReconcileEvidenceLinkFact,
  type ReconcileExpenseFact,
  type ReconcileLeadSourceFact,
  type SharedCostAllocationMethod,
  type SourceAttributionRuleConfig,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { TenantOwnershipService } from '../common/services/tenant-ownership.service';

const RULE_REPORT_TYPE = 'ATTRIBUTION_SOURCE_RULE_V1';
const LINK_REPORT_TYPE = 'SOURCE_EVIDENCE_LINK';
const PUBLISH_TRACKING_REPORT_TYPE = 'CONTENT_PUBLISH_TRACKING';

@Injectable()
export class SourceAttributionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: TenantOwnershipService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  async getRuleConfig(organizationId: string): Promise<{
    config: SourceAttributionRuleConfig;
    supportedDedupeModes: readonly string[];
    supportedSharedCostMethods: readonly string[];
  }> {
    const existing = await this.prisma.aiReport.findFirst({
      where: { organizationId, type: RULE_REPORT_TYPE },
      orderBy: { createdAt: 'desc' },
    });

    const content =
      existing?.content && typeof existing.content === 'object'
        ? (existing.content as Partial<SourceAttributionRuleConfig>)
        : {};

    const config: SourceAttributionRuleConfig = {
      ...DEFAULT_SOURCE_ATTRIBUTION_RULE,
      ...content,
      version: SOURCE_ATTRIBUTION_VERSION,
      keepUnknownBucketSeparate: true,
      forbidTimeProximityOnlyLinking: true,
      causalClaimBlocked: true,
    };

    return {
      config,
      supportedDedupeModes: ATTRIBUTION_DEDUPE_MODES,
      supportedSharedCostMethods: SHARED_COST_ALLOCATION_METHODS,
    };
  }

  async upsertRuleConfig(
    organizationId: string,
    dto: {
      dedupeMode?: AttributionDedupeMode;
      sharedCostMethod?: SharedCostAllocationMethod;
    },
    userId?: string,
  ) {
    const current = (await this.getRuleConfig(organizationId)).config;
    const nextConfig: SourceAttributionRuleConfig = {
      ...current,
      ...(dto.dedupeMode ? { dedupeMode: dto.dedupeMode } : {}),
      ...(dto.sharedCostMethod ? { sharedCostMethod: dto.sharedCostMethod } : {}),
      keepUnknownBucketSeparate: true,
      forbidTimeProximityOnlyLinking: true,
      causalClaimBlocked: true,
      updatedAt: new Date().toISOString(),
    };

    const existing = await this.prisma.aiReport.findFirst({
      where: { organizationId, type: RULE_REPORT_TYPE },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      await this.prisma.aiReport.update({
        where: { id: existing.id },
        data: {
          title: `Quy tắc ghi nhận nguồn & chống trùng (${SOURCE_ATTRIBUTION_VERSION})`,
          content: nextConfig as unknown as Prisma.InputJsonValue,
        },
      });
    } else {
      await this.prisma.aiReport.create({
        data: {
          organizationId,
          type: RULE_REPORT_TYPE,
          title: `Quy tắc ghi nhận nguồn & chống trùng (${SOURCE_ATTRIBUTION_VERSION})`,
          content: nextConfig as unknown as Prisma.InputJsonValue,
        },
      });
    }

    await this.audit?.log({
      organizationId,
      userId,
      action: 'ATTRIBUTION_SOURCE_RULE_UPDATED',
      entityType: 'ORGANIZATION',
      entityId: organizationId,
      metadata: nextConfig as unknown as Prisma.InputJsonValue,
    });

    return { ok: true, config: nextConfig };
  }

  /**
   * Prompt 11.2 — Nối nguồn nội dung / quảng cáo / landing page / email với Lead, Khách hàng hoặc Giao dịch
   * chỉ khi có định danh đối chiếu có căn cứ (cấm ghép theo trùng giờ, cấm gắn billing nền tảng).
   */
  async linkEntitySource(
    organizationId: string,
    dto: {
      targetEntityType:
        | 'LEAD'
        | 'CUSTOMER'
        | 'FINANCE_ORDER'
        | 'SALES_ORDER'
        | 'PLATFORM_PAYMENT_ORDER'
        | 'PLATFORM_CREDIT_TX';
      targetEntityId: string;
      channel?: string;
      fbclid?: string;
      gclid?: string;
      adCampaignId?: string;
      adSetId?: string;
      adId?: string;
      externalCampaignId?: string;
      externalAdId?: string;
      trackingCode?: string;
      contentPublishLinkId?: string;
      autoPostId?: string;
      facebookPostId?: string;
      emailCampaignId?: string;
      landingPageId?: string;
      landingPageBlockId?: string;
      landingPage?: string;
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
      utmTerm?: string;
      capturedAt?: string;
    },
    userId?: string,
  ) {
    if (
      dto.targetEntityType === 'PLATFORM_PAYMENT_ORDER' ||
      dto.targetEntityType === 'PLATFORM_CREDIT_TX'
    ) {
      throw new ForbiddenException(
        'Thanh toán gói/credit nền tảng Aibeego không phải giao dịch khách hàng; cấm gắn nguồn marketing.',
      );
    }

    await Promise.all([
      this.tenant.assertAdCampaign(organizationId, dto.adCampaignId),
      this.tenant.assertAdSet(organizationId, dto.adSetId),
      this.tenant.assertAdCreative(organizationId, dto.adId),
    ]);

    if (dto.landingPageId) {
      const lp = await this.prisma.landingPage.findFirst({
        where: { id: dto.landingPageId, organizationId },
        select: { id: true },
      });
      if (!lp) throw new NotFoundException('Landing page không thuộc tổ chức');
    }
    if (dto.autoPostId) {
      const post = await this.prisma.autoPost.findFirst({
        where: { id: dto.autoPostId, organizationId },
        select: { id: true, facebookPostId: true },
      });
      if (!post) throw new NotFoundException('Bài đăng AutoPost không thuộc tổ chức');
    }
    if (dto.emailCampaignId) {
      const ec = await this.prisma.emailCampaign.findFirst({
        where: { id: dto.emailCampaignId, organizationId },
        select: { id: true },
      });
      if (!ec) throw new NotFoundException('Chiến dịch email không thuộc tổ chức');
    }

    // Validate target entity ownership
    if (dto.targetEntityType === 'LEAD') {
      const lead = await this.prisma.lead.findFirst({
        where: { id: dto.targetEntityId, organizationId },
        select: { id: true },
      });
      if (!lead) throw new NotFoundException('Lead không thuộc tổ chức');
    } else if (dto.targetEntityType === 'CUSTOMER') {
      const c = await this.prisma.customer.findFirst({
        where: { id: dto.targetEntityId, organizationId },
        select: { id: true },
      });
      if (!c) throw new NotFoundException('Khách hàng không thuộc tổ chức');
    } else if (dto.targetEntityType === 'FINANCE_ORDER') {
      const ord = await this.prisma.order.findFirst({
        where: { id: dto.targetEntityId, organizationId },
        select: { id: true },
      });
      if (!ord) throw new NotFoundException('Đơn hàng dịch vụ không thuộc tổ chức');
    } else if (dto.targetEntityType === 'SALES_ORDER') {
      const so = await this.prisma.salesOrder.findFirst({
        where: { id: dto.targetEntityId, organizationId },
        select: { id: true },
      });
      if (!so) throw new NotFoundException('Đơn bán hàng không thuộc tổ chức');
    }

    // Collect known tracking codes in org
    const publishReports = await this.prisma.aiReport.findMany({
      where: { organizationId, type: PUBLISH_TRACKING_REPORT_TYPE },
      select: { id: true, content: true },
    });
    const knownCodes = new Set<string>();
    for (const r of publishReports) {
      const rc = r.content as { trackingCode?: string } | null;
      if (rc?.trackingCode) knownCodes.add(rc.trackingCode);
    }

    const signal: GroundedSourceSignalInput = {
      channel: dto.channel,
      fbclid: dto.fbclid,
      gclid: dto.gclid,
      adCampaignId: dto.adCampaignId,
      adSetId: dto.adSetId,
      adId: dto.adId,
      externalCampaignId: dto.externalCampaignId,
      externalAdId: dto.externalAdId,
      trackingCode: dto.trackingCode,
      contentPublishLinkId: dto.contentPublishLinkId,
      autoPostId: dto.autoPostId,
      facebookPostId: dto.facebookPostId,
      emailCampaignId: dto.emailCampaignId,
      landingPageId: dto.landingPageId,
      landingPageBlockId: dto.landingPageBlockId,
      landingPage: dto.landingPage,
      referrer: dto.referrer,
      utmSource: dto.utmSource,
      utmMedium: dto.utmMedium,
      utmCampaign: dto.utmCampaign,
      utmContent: dto.utmContent,
      utmTerm: dto.utmTerm,
      capturedAt: dto.capturedAt ?? new Date().toISOString(),
    };

    const resolution = resolveGroundedSourceEvidence(signal, knownCodes);
    const linkTitle = `source:${dto.targetEntityType}:${dto.targetEntityId}:${resolution.channelKey}`;
    const existingLink = await this.prisma.aiReport.findFirst({
      where: { organizationId, type: LINK_REPORT_TYPE, title: linkTitle },
    });

    const payload = {
      targetEntityType: dto.targetEntityType,
      targetEntityId: dto.targetEntityId,
      signal,
      resolution,
      updatedAt: new Date().toISOString(),
    };

    if (existingLink) {
      await this.prisma.aiReport.update({
        where: { id: existingLink.id },
        data: { content: payload as unknown as Prisma.InputJsonValue },
      });
    } else {
      await this.prisma.aiReport.create({
        data: {
          organizationId,
          type: LINK_REPORT_TYPE,
          title: linkTitle,
          content: payload as unknown as Prisma.InputJsonValue,
        },
      });
    }

    // If Lead + landingPageId -> persist landingPageId / landingPageBlockId if unset
    if (dto.targetEntityType === 'LEAD' && dto.landingPageId) {
      await this.prisma.lead.updateMany({
        where: { id: dto.targetEntityId, organizationId, landingPageId: null },
        data: {
          landingPageId: dto.landingPageId,
          ...(dto.landingPageBlockId ? { landingPageBlockId: dto.landingPageBlockId } : {}),
        },
      });
    }

    await this.audit?.log({
      organizationId,
      userId,
      action: 'ATTRIBUTION_SOURCE_LINKED',
      entityType: dto.targetEntityType,
      entityId: dto.targetEntityId,
      metadata: {
        attributed: resolution.attributed,
        channelKey: resolution.channelKey,
        evidenceType: resolution.evidenceType,
        matchedIdentifiers: resolution.matchedIdentifiers,
      } as Prisma.InputJsonValue,
    });

    return {
      ok: true,
      targetEntityType: dto.targetEntityType,
      targetEntityId: dto.targetEntityId,
      resolution,
    };
  }

  /**
   * Báo cáo tổng hợp nguồn đa kênh chống tính trùng giữa kênh,
   * tách riêng nguồn không xác định (UNKNOWN), phân bổ chi phí chung công khai
   * và chặn khẳng định quan hệ nhân quả.
   */
  async getSourceSummary(
    organizationId: string,
    query: {
      preset?: string;
      from?: string;
      to?: string;
      timeZone?: string;
      dedupeMode?: AttributionDedupeMode;
      sharedCostMethod?: SharedCostAllocationMethod;
      take?: unknown;
      skip?: unknown;
      page?: unknown;
      pageSize?: unknown;
      limit?: unknown;
      slice?: unknown;
    },
  ) {
    const pag = assertUnpaginatedMetricQuery(query as Record<string, unknown>);
    if (pag.status === 'FORBIDDEN_PAGINATED_TOTAL') {
      throw new BadRequestException(
        `Không được dùng phân trang (${pag.disallowedKeysFound.join(', ')}) khi tổng hợp nguồn theo Contract 11.1–11.2.`,
      );
    }

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { salesReportTimezone: true },
    });
    const timeZone =
      query.timeZone?.trim() || org?.salesReportTimezone || DEFAULT_SALES_REPORT_TIMEZONE;
    const preset = query.preset?.trim() || (query.from && query.to ? 'custom' : '30d');
    const range = resolveSalesReportRange({
      preset,
      from: query.from,
      to: query.to,
      timeZone,
    });

    const savedRule = (await this.getRuleConfig(organizationId)).config;
    const ruleConfig: SourceAttributionRuleConfig = {
      ...savedRule,
      ...(query.dedupeMode ? { dedupeMode: query.dedupeMode } : {}),
      ...(query.sharedCostMethod ? { sharedCostMethod: query.sharedCostMethod } : {}),
      keepUnknownBucketSeparate: true,
      forbidTimeProximityOnlyLinking: true,
      causalClaimBlocked: true,
    };

    const [leads, financeOrders, salesOrders, evidenceReports, publishReports, adSpends, expenses] =
      await Promise.all([
        this.prisma.lead.findMany({
          where: { organizationId, createdAt: { lte: range.toUtc } },
          select: {
            id: true,
            customerId: true,
            landingPageId: true,
            landingPageBlockId: true,
            createdAt: true,
            attribution: true,
          },
        }),
        this.prisma.order.findMany({
          where: { organizationId, orderedAt: { lte: range.toUtc } },
          select: {
            id: true,
            customerId: true,
            leadId: true,
            status: true,
            total: true,
            orderedAt: true,
            createdAt: true,
            payments: {
              select: { id: true, status: true, amount: true, method: true, paidAt: true },
            },
          },
        }),
        this.prisma.salesOrder.findMany({
          where: { organizationId, createdAt: { lte: range.toUtc } },
          select: {
            id: true,
            customerId: true,
            status: true,
            paymentMethod: true,
            paymentStatus: true,
            total: true,
            amountPaid: true,
            createdAt: true,
            exportedAt: true,
            items: { select: { quantity: true, returnedQty: true, totalPrice: true } },
            payments: {
              select: { id: true, kind: true, amount: true, method: true, paidAt: true },
            },
          },
        }),
        this.prisma.aiReport.findMany({
          where: { organizationId, type: LINK_REPORT_TYPE },
          select: { content: true },
        }),
        this.prisma.aiReport.findMany({
          where: { organizationId, type: PUBLISH_TRACKING_REPORT_TYPE },
          select: { content: true },
        }),
        this.prisma.adDailyStat.findMany({
          where: { organizationId, date: { gte: range.fromUtc, lte: range.toUtc } },
          select: { adCampaignId: true, date: true, spend: true },
        }),
        this.prisma.expense.findMany({
          where: { organizationId, expenseDate: { gte: range.fromUtc, lte: range.toUtc } },
          select: { id: true, category: true, amount: true, expenseDate: true, adCampaignId: true },
        }),
      ]);

    const knownTrackingCodes = publishReports
      .map((r) => (r.content as { trackingCode?: string } | null)?.trackingCode)
      .filter((c): c is string => Boolean(c));

    const evidenceLinks: ReconcileEvidenceLinkFact[] = [];
    for (const r of evidenceReports) {
      const c = r.content as {
        targetEntityType?: 'LEAD' | 'CUSTOMER' | 'FINANCE_ORDER' | 'SALES_ORDER';
        targetEntityId?: string;
        signal?: GroundedSourceSignalInput;
      } | null;
      if (c?.targetEntityType && c?.targetEntityId && c?.signal) {
        evidenceLinks.push({
          targetEntityType: c.targetEntityType,
          targetEntityId: c.targetEntityId,
          signal: c.signal,
        });
      }
    }

    const leadFacts: ReconcileLeadSourceFact[] = leads.map((l) => {
      const touches: GroundedSourceSignalInput[] = [];
      const attr = l.attribution;
      if (attr) {
        const raw = (
          attr.rawPayload && typeof attr.rawPayload === 'object' ? attr.rawPayload : {}
        ) as Record<string, unknown>;
        if (Array.isArray(raw.touchHistory)) {
          for (const item of raw.touchHistory) {
            if (item && typeof item === 'object') {
              const th = item as GroundedSourceSignalInput;
              touches.push({ ...th, capturedAt: th.capturedAt ?? attr.updatedAt });
            }
          }
        }
        if (attr.firstTouchJson && typeof attr.firstTouchJson === 'object') {
          const ft = attr.firstTouchJson as GroundedSourceSignalInput;
          touches.push({ ...ft, capturedAt: ft.capturedAt ?? attr.createdAt });
        }
        if (attr.lastTouchJson && typeof attr.lastTouchJson === 'object') {
          const lt = attr.lastTouchJson as GroundedSourceSignalInput;
          touches.push({ ...lt, capturedAt: lt.capturedAt ?? attr.updatedAt });
        }
        if (!touches.length) {
          touches.push({
            channel: attr.channel,
            fbclid: attr.fbclid,
            gclid: attr.gclid,
            adCampaignId: attr.adCampaignId,
            adSetId: attr.adSetId,
            adId: attr.adId,
            externalCampaignId: attr.externalCampaignId,
            externalAdId: attr.externalAdId,
            landingPage: attr.landingPage,
            referrer: attr.referrer,
            utmSource: attr.utmSource,
            utmMedium: attr.utmMedium,
            utmCampaign: attr.utmCampaign,
            utmContent: attr.utmContent,
            utmTerm: attr.utmTerm,
            trackingCode: (raw.trackingCode as string) ?? attr.utmContent,
            emailCampaignId: (raw.emailCampaignId as string) ?? undefined,
            autoPostId: (raw.autoPostId as string) ?? undefined,
            capturedAt: attr.updatedAt ?? attr.createdAt,
          });
        }
      }
      return {
        id: l.id,
        customerId: l.customerId,
        landingPageId: l.landingPageId,
        landingPageBlockId: l.landingPageBlockId,
        createdAt: l.createdAt,
        touches,
      };
    });

    const orderFacts: ContractOrderFact[] = [
      ...financeOrders.map((o) => ({
        id: o.id,
        sourceModel: 'FINANCE_ORDER' as const,
        customerId: o.customerId,
        leadId: o.leadId,
        status: o.status,
        total: Number(o.total),
        orderedAt: o.orderedAt,
        createdAt: o.createdAt,
        payments: o.payments.map((p) => ({
          id: p.id,
          status: p.status,
          amount: Number(p.amount),
          method: p.method,
          paidAt: p.paidAt,
        })),
      })),
      ...salesOrders.map((s) => {
        let recognizedGross = 0;
        for (const it of s.items) {
          const netQty = Math.max(0, it.quantity - it.returnedQty);
          if (netQty <= 0 || it.quantity <= 0) continue;
          recognizedGross += (Number(it.totalPrice) * netQty) / it.quantity;
        }
        return {
          id: s.id,
          sourceModel: 'SALES_ORDER' as const,
          customerId: s.customerId,
          status: s.status,
          paymentMethod: s.paymentMethod,
          paymentStatus: s.paymentStatus,
          total: Number(s.total),
          amountPaid: Number(s.amountPaid),
          createdAt: s.createdAt,
          exportedAt: s.exportedAt,
          recognizedGrossAmount: Math.round(recognizedGross * 100) / 100,
          payments: s.payments.map((p) => ({
            id: p.id,
            kind: p.kind,
            amount: Number(p.amount),
            method: p.method,
            paidAt: p.paidAt,
          })),
        };
      }),
    ];

    const adSpendFacts: ReconcileAdSpendFact[] = adSpends.map((a) => ({
      adCampaignId: a.adCampaignId,
      date: a.date,
      spend: Number(a.spend),
    }));

    const expenseFacts: ReconcileExpenseFact[] = expenses.map((e) => ({
      id: e.id,
      category: e.category,
      amount: Number(e.amount),
      expenseDate: e.expenseDate,
      adCampaignId: e.adCampaignId,
      isSharedCost: !e.adCampaignId,
    }));

    return reconcileCrossChannelAttributionAndCosts({
      preset,
      from: query.from,
      to: query.to,
      timeZone,
      ruleConfig,
      knownTrackingCodes,
      leads: leadFacts,
      orders: orderFacts,
      evidenceLinks,
      adSpends: adSpendFacts,
      expenses: expenseFacts,
    });
  }
}
