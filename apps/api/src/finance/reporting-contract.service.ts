import { BadRequestException, Injectable } from '@nestjs/common';
import {
  DEFAULT_SALES_REPORT_TIMEZONE,
  EXISTING_REPORT_GAPS_AUDIT,
  FINANCIAL_TRIO_CONTRACT,
  REPORTING_CONTRACT_VERSION,
  REPORTING_KPI_CONTRACTS,
  assertUnpaginatedMetricQuery,
  evaluateKpiSnapshotFromCanonicalRecords,
  resolveSalesReportRange,
  type ContractAdSpendFact,
  type ContractAppointmentFact,
  type ContractCogsFact,
  type ContractExpenseFact,
  type ContractOrderFact,
  type ContractQuoteFact,
  type ContractReturnFact,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportingContractService {
  constructor(private readonly prisma: PrismaService) {}

  /** Prompt 11.1 — Trả toàn bộ contract định nghĩa chỉ số & quy ước Dòng tiền / Doanh thu / Giá trị đơn. */
  getContractSpec() {
    return {
      contractVersion: REPORTING_CONTRACT_VERSION,
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      financialTrio: FINANCIAL_TRIO_CONTRACT,
      kpis: REPORTING_KPI_CONTRACTS,
      existingGapsAudit: EXISTING_REPORT_GAPS_AUDIT,
      guards: {
        platformBillingExcluded: true,
        paginationAllowedForTotals: false,
      },
    };
  }

  /** Chặn tham số phân trang nếu truyền vào API tổng hợp/kiểm thử chỉ số. */
  assertNoPaginationParams(rawQuery: Record<string, unknown> | null | undefined) {
    const audit = assertUnpaginatedMetricQuery(rawQuery);
    if (audit.status === 'FORBIDDEN_PAGINATED_TOTAL') {
      throw new BadRequestException(
        `Không được dùng danh sách phân trang (${audit.disallowedKeysFound.join(', ')}) làm tổng toàn bộ chỉ số theo Contract 11.1.`,
      );
    }
    return audit;
  }

  /**
   * Đánh giá đối chiếu theo đúng Contract 11.1 trên dữ liệu thật của organization
   * (KHÔNG dùng take/pageSize cho tổng, quy chiếu timezone tổ chức, tách rõ thiếu/trùng).
   */
  async evaluateCanonicalSnapshot(
    organizationId: string,
    query: {
      preset?: string;
      from?: string;
      to?: string;
      timeZone?: string;
      take?: unknown;
      skip?: unknown;
      page?: unknown;
      pageSize?: unknown;
      limit?: unknown;
      slice?: unknown;
    },
  ) {
    this.assertNoPaginationParams(query as Record<string, unknown>);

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

    const [
      quoteLogs,
      appointments,
      periodFinanceOrders,
      periodSalesOrders,
      confirmedReturns,
      adSpends,
      expenses,
      stockMovements,
    ] = await Promise.all([
      this.prisma.automationLog.findMany({
        where: {
          organizationId,
          stepName: 'quote_followup_draft',
          createdAt: { lte: range.toUtc },
        },
        select: {
          id: true,
          customerId: true,
          leadId: true,
          createdAt: true,
          result: true,
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          organizationId,
          scheduledAt: { lte: range.toUtc },
        },
        select: {
          id: true,
          customerId: true,
          leadId: true,
          status: true,
          scheduledAt: true,
          checkedInAt: true,
          createdAt: true,
          rescheduledFromId: true,
        },
      }),
      this.prisma.order.findMany({
        where: {
          organizationId,
          orderedAt: { lte: range.toUtc },
        },
        select: {
          id: true,
          customerId: true,
          leadId: true,
          status: true,
          total: true,
          orderedAt: true,
          createdAt: true,
          items: { select: { name: true } },
          payments: {
            select: {
              id: true,
              amount: true,
              method: true,
              status: true,
              paidAt: true,
            },
          },
        },
      }),
      this.prisma.salesOrder.findMany({
        where: {
          organizationId,
          createdAt: { lte: range.toUtc },
        },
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
          items: {
            select: {
              productName: true,
              quantity: true,
              returnedQty: true,
              totalPrice: true,
            },
          },
          payments: {
            select: {
              id: true,
              kind: true,
              amount: true,
              method: true,
              paidAt: true,
            },
          },
        },
      }),
      this.prisma.salesReturn.findMany({
        where: {
          organizationId,
          status: 'CONFIRMED',
          confirmedAt: { gte: range.fromUtc, lte: range.toUtc },
        },
        select: {
          id: true,
          orderId: true,
          confirmedAt: true,
          allocationSnapshot: true,
        },
      }),
      this.prisma.adDailyStat.findMany({
        where: {
          organizationId,
          date: { gte: range.fromUtc, lte: range.toUtc },
        },
        select: {
          id: true,
          adCampaignId: true,
          date: true,
          spend: true,
        },
      }),
      this.prisma.expense.findMany({
        where: {
          organizationId,
          expenseDate: { gte: range.fromUtc, lte: range.toUtc },
        },
        select: {
          id: true,
          category: true,
          amount: true,
          expenseDate: true,
          createdAt: true,
          adCampaignId: true,
        },
      }),
      this.prisma.salesStockMovement.findMany({
        where: {
          organizationId,
          createdAt: { gte: range.fromUtc, lte: range.toUtc },
          type: { in: ['OUTBOUND', 'RETURN_IN'] },
        },
        select: {
          id: true,
          type: true,
          createdAt: true,
          lines: {
            select: {
              quantity: true,
              unitCost: true,
              costAmount: true,
              costBasis: true,
            },
          },
        },
      }),
    ]);

    const quotes: ContractQuoteFact[] = quoteLogs.map((l) => {
      const res = (l.result && typeof l.result === 'object' ? l.result : {}) as Record<
        string,
        unknown
      >;
      const qe = (
        res.quoteEvent && typeof res.quoteEvent === 'object' ? res.quoteEvent : {}
      ) as Record<string, unknown>;
      return {
        quoteId: (res.quoteId as string) || (qe.quoteId as string) || l.id,
        customerId: l.customerId,
        leadId: l.leadId,
        productRef: (qe.productRef as string) || null,
        quotedAt: (qe.quotedAt as string) || l.createdAt,
        createdAt: l.createdAt,
      };
    });

    const apptFacts: ContractAppointmentFact[] = appointments.map((a) => ({
      id: a.id,
      customerId: a.customerId,
      leadId: a.leadId,
      status: a.status,
      scheduledAt: a.scheduledAt,
      checkedInAt: a.checkedInAt,
      createdAt: a.createdAt,
      rescheduledFromId: a.rescheduledFromId,
    }));

    const orderFacts: ContractOrderFact[] = [
      ...periodFinanceOrders.map((o) => ({
        id: o.id,
        sourceModel: 'FINANCE_ORDER' as const,
        customerId: o.customerId,
        leadId: o.leadId,
        status: o.status,
        total: Number(o.total),
        orderedAt: o.orderedAt,
        createdAt: o.createdAt,
        productRefs: o.items.map((i) => i.name),
        payments: o.payments.map((p) => ({
          id: p.id,
          status: p.status,
          amount: Number(p.amount),
          method: p.method,
          paidAt: p.paidAt,
        })),
      })),
      ...periodSalesOrders.map((s) => {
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
          productRefs: s.items.map((i) => i.productName),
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

    const returnFacts: ContractReturnFact[] = confirmedReturns.map((r) => {
      const snap = (
        r.allocationSnapshot && typeof r.allocationSnapshot === 'object' ? r.allocationSnapshot : {}
      ) as { totals?: { revenueReversal?: number; suggestedRefundMax?: number } };
      return {
        id: r.id,
        orderId: r.orderId,
        confirmedAt: r.confirmedAt,
        revenueReversal: Number(snap.totals?.revenueReversal ?? 0),
        refundObligationSuggested: Number(snap.totals?.suggestedRefundMax ?? 0),
      };
    });

    const adSpendFacts: ContractAdSpendFact[] = adSpends.map((a) => ({
      id: a.id,
      adCampaignId: a.adCampaignId,
      date: a.date,
      spend: Number(a.spend),
    }));

    const expenseFacts: ContractExpenseFact[] = expenses.map((e) => ({
      id: e.id,
      category: e.category,
      amount: Number(e.amount),
      expenseDate: e.expenseDate,
      createdAt: e.createdAt,
      adCampaignId: e.adCampaignId,
    }));

    const cogsFacts: ContractCogsFact[] = stockMovements.map((m) => {
      let costAmount = 0;
      let unknownQty = 0;
      for (const l of m.lines) {
        const lineAmt =
          l.costAmount != null ? Number(l.costAmount) : Number(l.unitCost ?? 0) * l.quantity;
        costAmount += lineAmt;
        if (l.costBasis === 'UNKNOWN' || (l.costBasis == null && Number(l.unitCost ?? 0) <= 0)) {
          unknownQty += l.quantity;
        }
      }
      return {
        id: m.id,
        type: m.type,
        costAmount,
        unknownQty,
        createdAt: m.createdAt,
      };
    });

    return evaluateKpiSnapshotFromCanonicalRecords({
      preset,
      from: query.from,
      to: query.to,
      timeZone,
      quotes,
      appointments: apptFacts,
      orders: orderFacts,
      returns: returnFacts,
      adSpends: adSpendFacts,
      expenses: expenseFacts,
      cogsMovements: cogsFacts,
    });
  }
}
