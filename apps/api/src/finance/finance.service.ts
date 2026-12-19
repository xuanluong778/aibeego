import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  ExpenseCategory,
  LeadPipelineStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  SalesOrderStatus,
  SalesPaymentKind,
  SalesReturnDocStatus,
  resolveCustomerIdentityContract,
} from '@marketingspa/database';
import {
  DEFAULT_SALES_REPORT_TIMEZONE,
  REPORTING_CONTRACT_VERSION,
  buildMetricCompletenessReport,
  resolveSalesReportRange,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TenantOwnershipService } from '../common/services/tenant-ownership.service';
import { AttributionHooksService } from '../attribution/attribution-hooks.service';
import { AuditService } from '../audit/audit.service';
import { PipelineService } from '../crm/pipeline.service';
import { EventsGateway } from '../events/events.gateway';
import { TenantKpiCacheService } from '../common/services/tenant-kpi-cache.service';
import { QuoteFollowUpService } from '../automation/quote-followup.service';
import { PostPurchaseCareService } from '../automation/post-purchase-care.service';
import {
  CreateOrderDto,
  CreatePaymentDto,
  CreateExpenseDto,
  UpdateExpenseDto,
  FinanceQueryDto,
  DashboardQueryDto,
} from './dto/finance.dto';
import { buildPaginatedResult, getPaginationParams } from '../common/utils/pagination.util';
import {
  assertPaymentRefundable,
  orderStatusFromPaid,
} from '../common/utils/status-transitions.util';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: TenantOwnershipService,
    private readonly attributionHooks: AttributionHooksService,
    private readonly audit: AuditService,
    private readonly pipeline: PipelineService,
    private readonly events: EventsGateway,
    private readonly kpiCache?: TenantKpiCacheService,
    @Optional() private readonly quoteFollowUp?: QuoteFollowUpService,
    @Optional() private readonly postPurchase?: PostPurchaseCareService,
  ) {}

  async listOrders(organizationId: string, query: FinanceQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where = this.dateFilter(organizationId, query, 'orderedAt');
    if (query.orderStatus) where.status = query.orderStatus;
    if (query.customerId) where.customerId = query.customerId;

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { orderedAt: 'desc' },
        include: {
          customer: {
            include: {
              leads: {
                take: 1,
                orderBy: { createdAt: 'desc' },
                include: { assignedTo: true },
              },
            },
          },
          items: { include: { service: true } },
          payments: true,
        },
      }),
      this.prisma.order.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  async createOrder(organizationId: string, dto: CreateOrderDto, userId?: string) {
    let canonicalCustomerId = dto.customerId;
    if (dto.customerId) {
      const resolved = await resolveCustomerIdentityContract(this.prisma, {
        organizationId,
        customerId: dto.customerId,
      });
      if (resolved.status === 'MATCHED' && resolved.customerId) {
        canonicalCustomerId = resolved.customerId;
      }
    }
    await this.tenant.validateBranchBoundRelations(organizationId, {
      branchId: dto.branchId,
      customerId: canonicalCustomerId,
    });
    if (dto.leadId) {
      await this.tenant.assertLead(organizationId, dto.leadId, dto.branchId);
    }
    for (const item of dto.items) {
      await this.tenant.assertService(organizationId, item.serviceId);
    }
    const subtotal = dto.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const discount = dto.discount ?? 0;
    const total = subtotal - discount;
    const count = await this.prisma.order.count({ where: { organizationId } });
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${String(count + 1).padStart(4, '0')}`;

    const order = await this.prisma.order.create({
      data: {
        organizationId,
        customerId: canonicalCustomerId,
        branchId: dto.branchId,
        leadId: dto.leadId,
        orderNumber,
        subtotal: new Prisma.Decimal(subtotal),
        discount: new Prisma.Decimal(discount),
        total: new Prisma.Decimal(total),
        note: dto.note,
        items: {
          create: dto.items.map((i) => ({
            serviceId: i.serviceId,
            name: i.name,
            quantity: i.quantity,
            unitPrice: new Prisma.Decimal(i.unitPrice),
            totalPrice: new Prisma.Decimal(i.unitPrice * i.quantity),
          })),
        },
      },
      include: { items: true, customer: true },
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'ORDER_CREATED',
      entityType: 'ORDER',
      entityId: order.id,
      metadata: {
        leadId: dto.leadId,
        customerId: canonicalCustomerId,
        source: 'pos_order',
        total,
        orderNumber,
      },
    });

    return order;
  }

  async listPayments(organizationId: string, query: FinanceQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where: Prisma.PaymentWhereInput = {
      organizationId,
      ...(query.paymentStatus && { status: query.paymentStatus }),
      ...(query.from || query.to
        ? {
            paidAt: {
              ...(query.from && { gte: new Date(query.from) }),
              ...(query.to && { lte: new Date(query.to) }),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            include: {
              customer: true,
              items: true,
            },
          },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  async createPayment(organizationId: string, dto: CreatePaymentDto, userId?: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, organizationId },
      include: {
        items: true,
        payments: true,
        customer: true,
      },
    });
    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');
    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.REFUNDED) {
      throw new BadRequestException('Đơn hàng đã hủy/hoàn — không thể thanh toán');
    }

    const idemKey = dto.idempotencyKey?.trim() || dto.reference?.trim() || null;
    if (idemKey) {
      const existing = await this.prisma.payment.findFirst({
        where: {
          organizationId,
          orderId: dto.orderId,
          reference: idemKey,
          status: { in: [PaymentStatus.COMPLETED, PaymentStatus.PENDING] },
        },
      });
      if (existing) return existing;
    }

    const alreadyPaid = order.payments
      .filter((p) => p.status === PaymentStatus.COMPLETED)
      .reduce((s, p) => s + Number(p.amount), 0);
    const orderTotal = Number(order.total);
    if (alreadyPaid + 0.001 >= orderTotal) {
      throw new BadRequestException('Đơn hàng đã thanh toán đủ');
    }

    const payment = await this.prisma.payment.create({
      data: {
        organizationId,
        orderId: dto.orderId,
        amount: new Prisma.Decimal(dto.amount),
        method: dto.method,
        status: PaymentStatus.COMPLETED,
        reference: idemKey ?? dto.reference,
        paidAt: new Date(),
      },
    });

    const paidNow = alreadyPaid + Number(dto.amount);
    const nextOrderStatus = orderStatusFromPaid(orderTotal, paidNow);
    await this.prisma.order.update({
      where: { id: order.id },
      data: { status: nextOrderStatus },
    });

    if (order.leadId && nextOrderStatus === OrderStatus.PAID) {
      await this.promoteLeadPurchased(organizationId, order.leadId, userId);
    }

    const priorOrders = await this.prisma.order.count({
      where: {
        organizationId,
        customerId: order.customerId,
        id: { not: order.id },
        payments: { some: { status: PaymentStatus.COMPLETED } },
      },
    });

    await this.attributionHooks.onPayment(organizationId, {
      id: payment.id,
      orderId: order.id,
      amount: Number(dto.amount),
      status: PaymentStatus.COMPLETED,
      leadId: order.leadId,
      customerId: order.customerId,
      branchId: order.branchId,
      serviceIds: order.items.map((i) => i.serviceId).filter(Boolean) as string[],
      isReturningCustomer: priorOrders > 0,
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'PAYMENT_CREATED',
      entityType: 'PAYMENT',
      entityId: payment.id,
      metadata: {
        orderId: order.id,
        amount: dto.amount,
        reference: payment.reference,
        orderStatus: nextOrderStatus,
      },
    });

    await this.kpiCache?.bump(organizationId);
    void this.quoteFollowUp
      ?.handleTransactionEventForStop({
        organizationId,
        sourceModel: 'FINANCE_ORDER',
        entityId: order.id,
        userId,
      })
      .catch(() => undefined);
    return payment;
  }

  async refundPayment(organizationId: string, paymentId: string, userId?: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, organizationId },
      include: { order: true },
    });
    if (!payment) throw new NotFoundException('Thanh toán không tồn tại');
    assertPaymentRefundable(payment.status);

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.REFUNDED },
    });

    const completed = await this.prisma.payment.findMany({
      where: {
        organizationId,
        orderId: payment.orderId,
        status: PaymentStatus.COMPLETED,
      },
    });
    const paid = completed.reduce((s, p) => s + Number(p.amount), 0);
    const orderTotal = Number(payment.order.total);
    const nextStatus = paid <= 0 ? OrderStatus.REFUNDED : orderStatusFromPaid(orderTotal, paid);
    await this.prisma.order.update({
      where: { id: payment.orderId },
      data: { status: nextStatus },
    });

    await this.attributionHooks.onPayment(organizationId, {
      id: updated.id,
      orderId: payment.orderId,
      amount: Number(payment.amount),
      status: PaymentStatus.REFUNDED,
      leadId: payment.order.leadId,
      customerId: payment.order.customerId,
      branchId: payment.order.branchId,
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'PAYMENT_REFUNDED',
      entityType: 'PAYMENT',
      entityId: paymentId,
      metadata: {
        orderId: payment.orderId,
        amount: Number(payment.amount),
        orderStatus: nextStatus,
      },
    });

    await this.kpiCache?.bump(organizationId);
    void this.postPurchase
      ?.adjustForTransactionOrComplaint(
        organizationId,
        { sourceModel: 'FINANCE_ORDER', entityId: payment.orderId },
        userId,
      )
      .catch(() => undefined);
    return updated;
  }

  async cancelOrder(organizationId: string, orderId: string, userId?: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, organizationId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');
    if (order.status === OrderStatus.CANCELLED) return order;

    const hasCompleted = order.payments.some((p) => p.status === PaymentStatus.COMPLETED);
    if (hasCompleted) {
      throw new BadRequestException('Đơn đã thanh toán — hãy hoàn tiền trước khi hủy');
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
    });

    await this.audit.log({
      organizationId,
      userId,
      action: 'ORDER_CANCELLED',
      entityType: 'ORDER',
      entityId: orderId,
      metadata: { previousStatus: order.status },
    });

    void this.postPurchase
      ?.adjustForTransactionOrComplaint(
        organizationId,
        { sourceModel: 'FINANCE_ORDER', entityId: orderId },
        userId,
      )
      .catch(() => undefined);

    return updated;
  }

  private async promoteLeadPurchased(organizationId: string, leadId: string, userId?: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organizationId },
    });
    if (!lead || lead.pipelineStatus === LeadPipelineStatus.PURCHASED) return;

    const stage = await this.pipeline.resolveStageForStatus(
      organizationId,
      LeadPipelineStatus.PURCHASED,
    );
    const previousStatus = lead.pipelineStatus;
    await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        pipelineStatus: LeadPipelineStatus.PURCHASED,
        stageId: stage?.id,
        convertedAt: new Date(),
      },
    });
    await this.prisma.leadActivity.create({
      data: {
        organizationId,
        leadId,
        actorUserId: userId,
        action: 'STATUS_CHANGED',
        fromValue: previousStatus,
        toValue: LeadPipelineStatus.PURCHASED,
        metadata: { source: 'payment' },
      },
    });
    await this.attributionHooks.onLeadQualified(organizationId, leadId);
    this.events.broadcastLeadStatusChanged(organizationId, {
      leadId,
      name: lead.name,
      previousStatus,
      pipelineStatus: LeadPipelineStatus.PURCHASED,
    });
  }

  async listExpenses(organizationId: string, query: FinanceQueryDto) {
    const { page, pageSize, skip, take } = getPaginationParams(query);
    const where = this.dateFilter(organizationId, query, 'expenseDate');
    if (query.expenseCategory) where.category = query.expenseCategory;

    const [items, total] = await Promise.all([
      this.prisma.expense.findMany({
        where,
        skip,
        take,
        orderBy: { expenseDate: 'desc' },
        include: { adCampaign: true, branch: true },
      }),
      this.prisma.expense.count({ where }),
    ]);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  async createExpense(organizationId: string, dto: CreateExpenseDto) {
    await this.tenant.validateBranchBoundRelations(organizationId, {
      branchId: dto.branchId,
      adCampaignId: dto.adCampaignId,
    });
    const row = await this.prisma.expense.create({
      data: {
        organizationId,
        category: dto.category,
        description: dto.description,
        amount: new Prisma.Decimal(dto.amount),
        expenseDate: new Date(dto.expenseDate),
        branchId: dto.branchId,
        adCampaignId: dto.adCampaignId,
        note: dto.note,
      },
      include: { adCampaign: true, branch: true },
    });
    await this.kpiCache?.bump(organizationId);
    return row;
  }

  async updateExpense(organizationId: string, id: string, dto: UpdateExpenseDto) {
    await this.ensureExpense(organizationId, id);
    const row = await this.prisma.expense.update({
      where: { id },
      data: {
        ...dto,
        amount: dto.amount != null ? new Prisma.Decimal(dto.amount) : undefined,
        expenseDate: dto.expenseDate ? new Date(dto.expenseDate) : undefined,
      },
      include: { adCampaign: true, branch: true },
    });
    await this.kpiCache?.bump(organizationId);
    return row;
  }

  async removeExpense(organizationId: string, id: string) {
    await this.ensureExpense(organizationId, id);
    const row = await this.prisma.expense.delete({ where: { id } });
    await this.kpiCache?.bump(organizationId);
    return row;
  }

  async getDashboard(organizationId: string, query: DashboardQueryDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { salesReportTimezone: true },
    });
    const timeZone = org?.salesReportTimezone?.trim() || DEFAULT_SALES_REPORT_TIMEZONE;
    const { from, to } = this.resolveDashboardRange(query, timeZone);
    const branchFilter = query.branchId ? { branchId: query.branchId } : {};
    const cacheName = `fin:v2:${timeZone}:${from.toISOString()}:${to.toISOString()}:${query.branchId || 'all'}`;
    const cached = await this.kpiCache?.getJson<Record<string, unknown>>(organizationId, cacheName);
    if (cached) return cached;

    const roundMoney = (v: number) => Math.round(v * 100) / 100;

    const [
      finOrdersCreated,
      finCompletedPayments,
      finRefundedPayments,
      salesOrdersCreated,
      salesExportedOrders,
      salesReturnsConfirmed,
      salesPaymentsIn,
      salesPaymentsRefund,
      adStats,
      expensesRaw,
    ] = await Promise.all([
      this.prisma.order.findMany({
        where: { organizationId, orderedAt: { gte: from, lte: to }, ...branchFilter },
        select: { id: true, status: true, total: true, customerId: true },
      }),
      this.prisma.payment.findMany({
        where: {
          organizationId,
          status: PaymentStatus.COMPLETED,
          paidAt: { gte: from, lte: to },
          order: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.DRAFT] }, ...branchFilter },
        },
        select: { id: true, amount: true },
      }),
      this.prisma.payment.findMany({
        where: {
          organizationId,
          status: PaymentStatus.REFUNDED,
          paidAt: { gte: from, lte: to },
          order: { status: { notIn: [OrderStatus.DRAFT] }, ...branchFilter },
        },
        select: { id: true, amount: true },
      }),
      this.prisma.salesOrder.findMany({
        where: {
          organizationId,
          createdAt: { gte: from, lte: to },
          status: { notIn: [SalesOrderStatus.DRAFT] },
          ...branchFilter,
        },
        select: {
          id: true,
          status: true,
          paymentMethod: true,
          amountPaid: true,
          total: true,
          customerId: true,
        },
      }),
      this.prisma.salesOrder.findMany({
        where: {
          organizationId,
          exportedAt: { gte: from, lte: to },
          status: { notIn: [SalesOrderStatus.DRAFT, SalesOrderStatus.CANCELLED] },
          ...branchFilter,
        },
        select: {
          id: true,
          items: { select: { quantity: true, returnedQty: true, totalPrice: true } },
        },
      }),
      this.prisma.salesReturn.findMany({
        where: {
          organizationId,
          status: SalesReturnDocStatus.CONFIRMED,
          confirmedAt: { gte: from, lte: to },
          ...(query.branchId ? { order: { branchId: query.branchId } } : {}),
        },
        select: { id: true, allocationSnapshot: true },
      }),
      this.prisma.salesPayment.findMany({
        where: {
          organizationId,
          kind: SalesPaymentKind.PAYMENT,
          paidAt: { gte: from, lte: to },
          ...(query.branchId ? { order: { branchId: query.branchId } } : {}),
        },
        select: { id: true, amount: true },
      }),
      this.prisma.salesPayment.findMany({
        where: {
          organizationId,
          kind: SalesPaymentKind.REFUND,
          paidAt: { gte: from, lte: to },
          ...(query.branchId ? { order: { branchId: query.branchId } } : {}),
        },
        select: { id: true, amount: true },
      }),
      query.branchId
        ? Promise.resolve([] as Array<{ adCampaignId: string; spend: unknown }>)
        : this.prisma.adDailyStat.findMany({
            where: { organizationId, date: { gte: from, lte: to } },
            select: { adCampaignId: true, spend: true },
          }),
      this.prisma.expense.findMany({
        where: {
          organizationId,
          expenseDate: { gte: from, lte: to },
          ...branchFilter,
        },
        select: { id: true, category: true, amount: true, adCampaignId: true },
      }),
    ]);

    const seenFinPaid = new Set<string>();
    let finNetCash = 0;
    for (const p of finCompletedPayments) {
      if (seenFinPaid.has(p.id)) continue;
      seenFinPaid.add(p.id);
      finNetCash += Number(p.amount);
    }
    const seenFinRef = new Set<string>();
    let finRefundedCash = 0;
    for (const p of finRefundedPayments) {
      if (seenFinRef.has(p.id)) continue;
      seenFinRef.add(p.id);
      finRefundedCash += Number(p.amount);
    }
    // On FINANCE_ORDER, Payment.status=REFUNDED is a status-flip: COMPLETED rows are already net!
    const finCollectedGross = roundMoney(finNetCash + finRefundedCash);

    let salesRecognizedGross = 0;
    for (const s of salesExportedOrders) {
      for (const it of s.items) {
        const netQty = Math.max(0, it.quantity - it.returnedQty);
        if (netQty <= 0 || it.quantity <= 0) continue;
        salesRecognizedGross += (Number(it.totalPrice) * netQty) / it.quantity;
      }
    }
    let salesReturnReversal = 0;
    for (const r of salesReturnsConfirmed) {
      const snap = r.allocationSnapshot as { totals?: { revenueReversal?: number } } | null;
      salesReturnReversal += Number(snap?.totals?.revenueReversal ?? 0);
    }
    const salesNetRecognized = roundMoney(salesRecognizedGross - salesReturnReversal);

    const salesCashIn = salesPaymentsIn.reduce((s, p) => s + Number(p.amount), 0);
    const salesCashOut = salesPaymentsRefund.reduce((s, p) => s + Number(p.amount), 0);

    let orderValueTotal = 0;
    let cancelledOrderValue = 0;
    let codUncollectedOrdersCount = 0;
    for (const o of finOrdersCreated) {
      if (o.status === OrderStatus.CANCELLED) cancelledOrderValue += Number(o.total);
      else if (o.status !== OrderStatus.DRAFT) orderValueTotal += Number(o.total);
    }
    for (const s of salesOrdersCreated) {
      if (s.status === SalesOrderStatus.CANCELLED) {
        cancelledOrderValue += Number(s.total);
      } else {
        orderValueTotal += Number(s.total);
        if (String(s.paymentMethod || '').toUpperCase() === 'COD' && Number(s.amountPaid) <= 0) {
          codUncollectedOrdersCount += 1;
        }
      }
    }

    // Reconciled Trio (Cash Flow vs Recognized Revenue vs Order Value)
    const cashCollected = roundMoney(finCollectedGross + salesCashIn);
    const cashRefunded = roundMoney(finRefundedCash + salesCashOut);
    const netCashFlow = roundMoney(finNetCash + salesCashIn - salesCashOut);

    const recognizedRevenueNet = roundMoney(finNetCash + salesNetRecognized);
    const returnAndRefundReversal = roundMoney(finRefundedCash + salesReturnReversal);

    // Expenses + AdDailyStat anti-double-count
    const syncedCampaignIds = new Set(adStats.map((a) => a.adCampaignId));
    const adPlatformSpend = roundMoney(adStats.reduce((s, a) => s + Number(a.spend), 0));
    let deduplicatedSyncedAdExpenseSkipped = 0;
    let manualAdSpend = 0;
    let salarySpend = 0;
    let materialSpend = 0;
    let operatingSpend = 0;
    let otherSpend = 0;

    for (const e of expensesRaw) {
      const amt = Number(e.amount);
      if (e.category === ExpenseCategory.ADVERTISING) {
        if (e.adCampaignId && syncedCampaignIds.has(e.adCampaignId)) {
          deduplicatedSyncedAdExpenseSkipped = roundMoney(deduplicatedSyncedAdExpenseSkipped + amt);
          continue;
        }
        manualAdSpend += amt;
      } else if (e.category === ExpenseCategory.SALARY) {
        salarySpend += amt;
      } else if (e.category === ExpenseCategory.SUPPLIES) {
        materialSpend += amt;
      } else if (
        e.category === ExpenseCategory.RENT ||
        e.category === ExpenseCategory.UTILITIES ||
        e.category === ExpenseCategory.MAINTENANCE
      ) {
        operatingSpend += amt;
      } else {
        otherSpend += amt;
      }
    }

    const adSpend = roundMoney(adPlatformSpend + manualAdSpend);
    salarySpend = roundMoney(salarySpend);
    materialSpend = roundMoney(materialSpend);
    operatingSpend = roundMoney(operatingSpend);
    otherSpend = roundMoney(otherSpend);
    const expenseTotal = roundMoney(
      adSpend + salarySpend + materialSpend + operatingSpend + otherSpend,
    );

    const revenue = recognizedRevenueNet;
    const profit = roundMoney(revenue - expenseTotal);

    const completeness = buildMetricCompletenessReport({
      totalRecords:
        finOrdersCreated.length +
        finCompletedPayments.length +
        finRefundedPayments.length +
        salesOrdersCreated.length +
        expensesRaw.length +
        adStats.length,
    });
    const warnings = [...completeness.warnings];
    if (codUncollectedOrdersCount > 0) {
      warnings.push(
        `Có ${codUncollectedOrdersCount} đơn COD chưa thu tiền (tính vào Giá trị đơn, không tính vào Dòng tiền/Doanh thu).`,
      );
    }
    if (deduplicatedSyncedAdExpenseSkipped > 0) {
      warnings.push(
        `Đã tự động loại trừ ${deduplicatedSyncedAdExpenseSkipped.toLocaleString('vi-VN')}đ chi phí Advertising trùng với AdDailyStat của cùng chiến dịch.`,
      );
    }

    const payload = {
      contractVersion: REPORTING_CONTRACT_VERSION,
      timeZone,
      from: from.toISOString(),
      to: to.toISOString(),
      revenue,
      adSpend,
      salarySpend,
      materialSpend,
      operatingSpend,
      otherSpend,
      expense: expenseTotal,
      profit,
      paymentCount: seenFinPaid.size + salesPaymentsIn.length,
      expenseCount: expensesRaw.length,
      margin: revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : '0',
      financialTrio: {
        cashFlow: { collected: cashCollected, refunded: cashRefunded, netCashFlow },
        recognizedRevenue: {
          gross: roundMoney(recognizedRevenueNet + returnAndRefundReversal),
          returnAndRefundReversal,
          net: recognizedRevenueNet,
        },
        orderValue: {
          total: roundMoney(orderValueTotal),
          cancelled: roundMoney(cancelledOrderValue),
          codUncollectedOrdersCount,
        },
      },
      reconciliation: {
        platformBillingExcluded: true,
        paginationUsed: false,
        adPlatformSpend,
        manualAdSpend: roundMoney(manualAdSpend),
        deduplicatedSyncedAdExpenseSkipped,
      },
      completeness,
      warnings,
    };
    await this.kpiCache?.setJson(organizationId, cacheName, payload, 20);
    return payload;
  }

  private resolveDashboardRange(
    query: DashboardQueryDto,
    timeZone = DEFAULT_SALES_REPORT_TIMEZONE,
  ): { from: Date; to: Date } {
    if (query.from && query.to) {
      const zr = resolveSalesReportRange({
        preset: 'custom',
        from: query.from,
        to: query.to,
        timeZone,
      });
      return { from: zr.fromUtc, to: zr.toUtc };
    }
    if (query.period === 'day') {
      const zr = resolveSalesReportRange({ preset: 'today', timeZone });
      return { from: zr.fromUtc, to: zr.toUtc };
    }
    if (query.period === 'week') {
      const zr = resolveSalesReportRange({ preset: '7d', timeZone });
      return { from: zr.fromUtc, to: zr.toUtc };
    }
    const zr = resolveSalesReportRange({ preset: 'month', timeZone });
    return { from: zr.fromUtc, to: zr.toUtc };
  }

  private async ensureExpense(organizationId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, organizationId },
    });
    if (!expense) throw new NotFoundException('Chi phí không tồn tại');
    return expense;
  }

  private dateFilter(
    organizationId: string,
    query: FinanceQueryDto,
    field: 'orderedAt' | 'expenseDate',
  ): Prisma.OrderWhereInput & Prisma.ExpenseWhereInput {
    return {
      organizationId,
      ...(query.from || query.to
        ? {
            [field]: {
              ...(query.from && { gte: new Date(query.from) }),
              ...(query.to && { lte: new Date(query.to) }),
            },
          }
        : {}),
    };
  }
}
