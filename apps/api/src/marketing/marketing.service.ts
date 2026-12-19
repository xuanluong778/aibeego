import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ExpenseCategory,
  LeadPipelineStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@marketingspa/database';
import {
  DEFAULT_SALES_REPORT_TIMEZONE,
  NON_CAUSALITY_NOTICE_VI,
  REPORTING_CONTRACT_VERSION,
  buildMetricCompletenessReport,
  resolveSalesReportRange,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TenantOwnershipService } from '../common/services/tenant-ownership.service';
import {
  CreateLeadSourceDto,
  UpdateLeadSourceDto,
  LeadSourceQueryDto,
} from './dto/lead-source.dto';
import {
  CreateAdAccountDto,
  CreateAdCampaignDto,
  CreateAdDailyStatDto,
  AdCampaignQueryDto,
  MarketingReportQueryDto,
} from './dto/ad-campaign.dto';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';
import { leadSourceCodesForPlatform } from '../common/utils/platform-lead-source.util';

@Injectable()
export class MarketingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: TenantOwnershipService,
  ) {}

  // --- Lead Sources ---
  async listLeadSources(organizationId: string, query: LeadSourceQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where = { organizationId };
    const [items, total] = await Promise.all([
      this.prisma.leadSource.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
      this.prisma.leadSource.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  createLeadSource(organizationId: string, dto: CreateLeadSourceDto) {
    return this.prisma.leadSource.create({
      data: { organizationId, name: dto.name, code: dto.code },
    });
  }

  async updateLeadSource(organizationId: string, id: string, dto: UpdateLeadSourceDto) {
    await this.ensureLeadSource(organizationId, id);
    return this.prisma.leadSource.update({ where: { id }, data: dto });
  }

  // --- Ad Accounts ---
  listAdAccounts(organizationId: string) {
    return this.prisma.adAccount.findMany({
      where: { organizationId },
      include: { campaigns: true },
    });
  }

  createAdAccount(organizationId: string, dto: CreateAdAccountDto) {
    return this.prisma.adAccount.create({ data: { organizationId, ...dto } });
  }

  // --- Ad Campaigns ---
  async listAdCampaigns(organizationId: string, query: AdCampaignQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where = {
      organizationId,
      ...(query.status && { status: query.status }),
      ...(query.platform && { platform: query.platform }),
    };
    const [items, total] = await Promise.all([
      this.prisma.adCampaign.findMany({
        where,
        skip,
        take,
        include: { adAccount: true, dailyStats: { take: 7, orderBy: { date: 'desc' } } },
      }),
      this.prisma.adCampaign.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  async createAdCampaign(organizationId: string, dto: CreateAdCampaignDto) {
    await this.tenant.assertAdAccount(organizationId, dto.adAccountId);
    return this.prisma.adCampaign.create({
      data: {
        organizationId,
        adAccountId: dto.adAccountId,
        name: dto.name,
        platform: dto.platform,
        budget: dto.budget != null ? new Prisma.Decimal(dto.budget) : undefined,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        note: dto.note,
      },
    });
  }

  async createAdDailyStat(organizationId: string, dto: CreateAdDailyStatDto) {
    await this.tenant.assertAdCampaign(organizationId, dto.adCampaignId);
    return this.prisma.adDailyStat.create({
      data: {
        organizationId,
        adCampaignId: dto.adCampaignId,
        date: new Date(dto.date),
        impressions: dto.impressions ?? 0,
        clicks: dto.clicks ?? 0,
        spend: new Prisma.Decimal(dto.spend),
        leads: dto.leads ?? 0,
        conversions: dto.conversions ?? 0,
      },
    });
  }

  /** CPL, cost/booking, cost/purchase, revenue/campaign — đối soát Contract 11.1–11.2 */
  async getCampaignReports(organizationId: string, query: MarketingReportQueryDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { salesReportTimezone: true },
    });
    const timeZone = org?.salesReportTimezone?.trim() || DEFAULT_SALES_REPORT_TIMEZONE;
    const range =
      query.from && query.to
        ? resolveSalesReportRange({ preset: 'custom', from: query.from, to: query.to, timeZone })
        : resolveSalesReportRange({ preset: '30d', timeZone });
    const from = range.fromUtc;
    const to = range.toUtc;

    const campaigns = await this.prisma.adCampaign.findMany({
      where: {
        organizationId,
        ...(query.adCampaignId && { id: query.adCampaignId }),
      },
      include: {
        dailyStats: {
          where: { date: { gte: from, lte: to } },
        },
        expenses: {
          where: { expenseDate: { gte: from, lte: to } },
        },
      },
    });

    const attributedOrderIdsClaimed = new Set<string>();
    let deduplicatedExpenseSpendSkipped = 0;

    const reports = await Promise.all(
      campaigns.map(async (c) => {
        const spendFromStats = c.dailyStats.reduce((s, d) => s + Number(d.spend), 0);
        // Chống cộng trùng Expense(ADVERTISING) khi AdDailyStat đã đồng bộ spend cho cùng chiến dịch
        const spendFromExpenses = c.expenses.reduce((s, e) => {
          const amt = Number(e.amount);
          if (spendFromStats > 0 && e.category === ExpenseCategory.ADVERTISING) {
            deduplicatedExpenseSpendSkipped += amt;
            return s;
          }
          return s + amt;
        }, 0);
        const totalSpend = Math.round((spendFromStats + spendFromExpenses) * 100) / 100;
        const leadsFromStats = c.dailyStats.reduce((s, d) => s + d.leads, 0);

        const codes = leadSourceCodesForPlatform(c.platform);
        const sources =
          codes.length > 0
            ? await this.prisma.leadSource.findMany({
                where: { organizationId, code: { in: codes } },
                select: { id: true },
              })
            : [];
        const sourceIds = sources.map((s) => s.id);

        const attrLeads = await this.prisma.leadAttribution.findMany({
          where: { organizationId, adCampaignId: c.id },
          select: { leadId: true },
        });
        const attrLeadIds = attrLeads.map((a) => a.leadId);

        const leadWhere: Prisma.LeadWhereInput = {
          organizationId,
          createdAt: { gte: from, lte: to },
          ...(attrLeadIds.length > 0 || sourceIds.length > 0
            ? {
                OR: [
                  ...(attrLeadIds.length > 0 ? [{ id: { in: attrLeadIds } }] : []),
                  ...(sourceIds.length > 0 ? [{ leadSourceId: { in: sourceIds } }] : []),
                ],
              }
            : { id: { in: [] } }),
        };

        const [crmLeads, bookedLeads, purchasedLeads, paidPayments] = await Promise.all([
          this.prisma.lead.count({ where: leadWhere }),
          this.prisma.lead.count({
            where: {
              ...leadWhere,
              pipelineStatus: {
                in: [
                  LeadPipelineStatus.BOOKED,
                  LeadPipelineStatus.VISITED,
                  LeadPipelineStatus.PURCHASED,
                ],
              },
            },
          }),
          this.prisma.lead.count({
            where: { ...leadWhere, pipelineStatus: LeadPipelineStatus.PURCHASED },
          }),
          attrLeadIds.length > 0 || sourceIds.length > 0
            ? this.prisma.payment.findMany({
                where: {
                  organizationId,
                  status: PaymentStatus.COMPLETED,
                  paidAt: { gte: from, lte: to },
                  order: {
                    status: { notIn: [OrderStatus.CANCELLED, OrderStatus.DRAFT] },
                    OR: [
                      ...(attrLeadIds.length > 0 ? [{ leadId: { in: attrLeadIds } }] : []),
                      ...(sourceIds.length > 0
                        ? [{ customer: { leadSourceId: { in: sourceIds } } }]
                        : []),
                    ],
                  },
                },
                select: { id: true, orderId: true, amount: true },
              })
            : Promise.resolve([]),
        ]);

        let totalRevenue = 0;
        for (const p of paidPayments) {
          if (attributedOrderIdsClaimed.has(p.orderId) && attrLeadIds.length === 0) continue;
          attributedOrderIdsClaimed.add(p.orderId);
          totalRevenue += Number(p.amount);
        }
        totalRevenue = Math.round(totalRevenue * 100) / 100;

        const totalLeads = Math.max(leadsFromStats, crmLeads);
        const profit = Math.round((totalRevenue - totalSpend) * 100) / 100;

        return {
          campaignId: c.id,
          campaignName: c.name,
          platform: c.platform,
          totalSpend,
          totalLeads,
          bookedLeads,
          purchasedLeads,
          revenue: totalRevenue,
          profit,
          cpl: totalLeads > 0 ? totalSpend / totalLeads : null,
          costPerBooking: bookedLeads > 0 ? totalSpend / bookedLeads : null,
          costPerPurchase: purchasedLeads > 0 ? totalSpend / purchasedLeads : null,
        };
      }),
    );

    const completeness = buildMetricCompletenessReport({
      totalRecords: campaigns.length,
    });
    const warnings = [...completeness.warnings];
    if (deduplicatedExpenseSpendSkipped > 0) {
      warnings.push(
        `Đã loại trừ ${deduplicatedExpenseSpendSkipped.toLocaleString('vi-VN')}đ chi phí quảng cáo nhập tay trùng với AdDailyStat cùng chiến dịch.`,
      );
    }

    return {
      contractVersion: REPORTING_CONTRACT_VERSION,
      timeZone,
      from: from.toISOString(),
      to: to.toISOString(),
      causalClaimBlocked: true,
      causalityNoticeVi: NON_CAUSALITY_NOTICE_VI,
      completeness,
      warnings,
      campaigns: reports,
    };
  }

  private async ensureLeadSource(organizationId: string, id: string) {
    const src = await this.prisma.leadSource.findFirst({ where: { id, organizationId } });
    if (!src) throw new NotFoundException('Nguồn lead không tồn tại');
    return src;
  }
}
