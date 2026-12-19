import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  classifyTransactionDomain,
  CUSTOMER_TRANSACTION_EVENT_TYPES,
  normalizeFinanceOrderEvents,
  normalizePlatformCreditTxEvent,
  normalizePlatformPaymentOrderEvents,
  normalizeSalesOrderEvents,
  PLATFORM_BILLING_EVENT_TYPES,
  TRANSACTION_DOMAINS,
  TRANSACTION_MODEL_MATRIX,
  TRANSACTION_SOURCE_MODELS,
  verifyTransactionLedgerPreserved,
  type StandardizedTransactionEvent,
  type TransactionDomain,
  type TransactionSourceModel,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';

const SNAPSHOT_REPORT_TYPE = 'TRANSACTION_EVENT_SNAPSHOT';

@Injectable()
export class TransactionEventsService {
  constructor(private readonly prisma: PrismaService) {}

  getContractSpec() {
    return {
      domains: TRANSACTION_DOMAINS,
      customerEventTypes: CUSTOMER_TRANSACTION_EVENT_TYPES,
      platformBillingEventTypes: PLATFORM_BILLING_EVENT_TYPES,
      models: TRANSACTION_MODEL_MATRIX,
      rules: {
        strictPlatformSeparation: true,
        preservesExistingLedgerAmounts: true,
        preservesExistingRevenueFormulas: true,
        codCreationIsNotPaid: true,
      },
    };
  }

  async normalizeEntityEvents(
    organizationId: string,
    input: {
      sourceModel: TransactionSourceModel;
      entityId: string;
      persist?: boolean;
    },
  ) {
    const classification = classifyTransactionDomain(input.sourceModel);
    let events: StandardizedTransactionEvent[] = [];
    let storedTotal = 0;
    let storedAmountPaid: number | null = null;

    if (input.sourceModel === 'FINANCE_ORDER') {
      const order = await this.prisma.order.findFirst({
        where: { id: input.entityId, organizationId },
        include: {
          items: true,
          payments: { orderBy: { createdAt: 'asc' } },
        },
      });
      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng Finance trong tổ chức');
      }
      storedTotal = Number(order.total ?? 0);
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
        total: storedTotal,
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
    } else if (input.sourceModel === 'SALES_ORDER') {
      const order = await this.prisma.salesOrder.findFirst({
        where: { id: input.entityId, organizationId },
        include: {
          items: true,
          payments: { orderBy: { paidAt: 'asc' } },
          returns: { orderBy: { createdAt: 'asc' } },
        },
      });
      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn bán hàng trong tổ chức');
      }
      storedTotal = Number(order.total ?? 0);
      storedAmountPaid = Number(order.amountPaid ?? 0);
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
        total: storedTotal,
        amountPaid: storedAmountPaid,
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
    } else if (input.sourceModel === 'PLATFORM_PAYMENT_ORDER') {
      const po = await this.prisma.paymentOrder.findFirst({
        where: { id: input.entityId, organizationId },
      });
      if (!po) {
        throw new NotFoundException('Không tìm thấy đơn thanh toán nền tảng trong tổ chức');
      }
      storedTotal = Number(po.amountVnd ?? 0);
      events = normalizePlatformPaymentOrderEvents({
        id: po.id,
        code: po.code,
        organizationId: po.organizationId,
        planId: po.planId,
        creditPackageId: po.creditPackageId,
        amountVnd: storedTotal,
        status: po.status,
        transferContent: po.transferContent,
        createdAt: po.createdAt,
        paidAt: po.paidAt,
        cancelledAt: po.cancelledAt,
      });
    } else {
      const tx = await this.prisma.creditTransaction.findFirst({
        where: { id: input.entityId, organizationId },
      });
      if (!tx) {
        throw new NotFoundException('Không tìm thấy giao dịch credit trong tổ chức');
      }
      storedTotal = Number(tx.amount ?? 0);
      events = [
        normalizePlatformCreditTxEvent({
          id: tx.id,
          organizationId: tx.organizationId,
          type: tx.type,
          amount: storedTotal,
          balanceAfter: Number(tx.balanceAfter ?? 0),
          featureCode: tx.featureCode,
          referenceId: tx.referenceId,
          paymentId: tx.paymentId,
          description: tx.reason,
          createdAt: tx.createdAt,
        }),
      ];
    }

    const ledgerCheck = classification.isCustomerTransaction
      ? verifyTransactionLedgerPreserved({
          storedTotal,
          storedAmountPaid,
          events,
        })
      : { preserved: true, storedTotal, finalNetPaidFromEvents: 0 };

    if (input.persist) {
      for (const ev of events) {
        const existing = await this.prisma.aiReport.findFirst({
          where: {
            organizationId,
            type: SNAPSHOT_REPORT_TYPE,
            title: ev.idempotencyKey,
          },
          select: { id: true },
        });
        if (!existing) {
          await this.prisma.aiReport.create({
            data: {
              organizationId,
              type: SNAPSHOT_REPORT_TYPE,
              title: ev.idempotencyKey,
              content: ev as unknown as Prisma.InputJsonValue,
            },
          });
        }
      }
    }

    return {
      sourceModel: input.sourceModel,
      domain: classification.domain,
      isCustomerTransaction: classification.isCustomerTransaction,
      ledgerPreserved: ledgerCheck.preserved,
      eventCount: events.length,
      events,
    };
  }

  async listOrganizationTransactionEvents(
    organizationId: string,
    query?: {
      domain?: TransactionDomain;
      includePlatformBilling?: boolean;
      customerId?: string;
      leadId?: string;
      eventType?: string;
      isCod?: boolean;
      limit?: number;
    },
  ) {
    const domainFilter = query?.domain ?? null;
    const includeBilling =
      domainFilter === 'PLATFORM_BILLING' || query?.includePlatformBilling === true;
    const includeCustomer = !domainFilter || domainFilter === 'CUSTOMER_COMMERCE';
    const take = Math.min(200, Math.max(1, Number(query?.limit) || 100));

    const [orders, salesOrders, paymentOrders, creditTxs] = await Promise.all([
      includeCustomer
        ? this.prisma.order.findMany({
            where: {
              organizationId,
              ...(query?.customerId ? { customerId: query.customerId } : {}),
              ...(query?.leadId ? { leadId: query.leadId } : {}),
            },
            include: { items: true, payments: { orderBy: { createdAt: 'asc' } } },
            orderBy: { orderedAt: 'desc' },
            take,
          })
        : Promise.resolve([]),
      includeCustomer && !query?.leadId
        ? this.prisma.salesOrder.findMany({
            where: {
              organizationId,
              ...(query?.customerId ? { customerId: query.customerId } : {}),
            },
            include: {
              items: true,
              payments: { orderBy: { paidAt: 'asc' } },
              returns: { orderBy: { createdAt: 'asc' } },
            },
            orderBy: { createdAt: 'desc' },
            take,
          })
        : Promise.resolve([]),
      includeBilling && !query?.customerId && !query?.leadId
        ? this.prisma.paymentOrder.findMany({
            where: { organizationId },
            orderBy: { createdAt: 'desc' },
            take,
          })
        : Promise.resolve([]),
      includeBilling && !query?.customerId && !query?.leadId
        ? this.prisma.creditTransaction.findMany({
            where: { organizationId },
            orderBy: { createdAt: 'desc' },
            take,
          })
        : Promise.resolve([]),
    ]);

    const customerEvents: StandardizedTransactionEvent[] = [];
    for (const o of orders) {
      customerEvents.push(
        ...normalizeFinanceOrderEvents({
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
      );
    }

    for (const so of salesOrders) {
      customerEvents.push(
        ...normalizeSalesOrderEvents({
          id: so.id,
          organizationId: so.organizationId,
          customerId: so.customerId,
          branchId: so.branchId,
          code: so.code,
          status: so.status,
          paymentStatus: so.paymentStatus,
          paymentMethod: so.paymentMethod,
          source: so.source,
          note: so.note,
          subtotal: Number(so.subtotal ?? 0),
          discount: Number(so.discount ?? 0),
          shippingFee: Number(so.shippingFee ?? 0),
          total: Number(so.total ?? 0),
          amountPaid: Number(so.amountPaid ?? 0),
          createdAt: so.createdAt,
          updatedAt: so.updatedAt,
          confirmedAt: so.confirmedAt,
          shippedAt: so.shippedAt,
          completedAt: so.completedAt,
          cancelledAt: so.cancelledAt,
          returnedAt: so.returnedAt,
          items: so.items.map((it) => ({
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
          payments: so.payments.map((p) => ({
            id: p.id,
            kind: p.kind,
            amount: Number(p.amount ?? 0),
            method: p.method,
            transactionRef: p.transactionRef,
            paidAt: p.paidAt,
          })),
          returns: so.returns.map((r) => ({
            id: r.id,
            status: r.status,
            refundAmount: Number(r.refundAmount ?? 0),
            reason: r.reason,
            confirmedAt: r.confirmedAt,
            createdAt: r.createdAt,
          })),
        }),
      );
    }

    const platformBillingEvents: StandardizedTransactionEvent[] = [];
    for (const po of paymentOrders) {
      platformBillingEvents.push(
        ...normalizePlatformPaymentOrderEvents({
          id: po.id,
          code: po.code,
          organizationId: po.organizationId,
          planId: po.planId,
          creditPackageId: po.creditPackageId,
          amountVnd: Number(po.amountVnd ?? 0),
          status: po.status,
          transferContent: po.transferContent,
          createdAt: po.createdAt,
          paidAt: po.paidAt,
          cancelledAt: po.cancelledAt,
        }),
      );
    }
    for (const tx of creditTxs) {
      platformBillingEvents.push(
        normalizePlatformCreditTxEvent({
          id: tx.id,
          organizationId: tx.organizationId,
          type: tx.type,
          amount: Number(tx.amount ?? 0),
          balanceAfter: Number(tx.balanceAfter ?? 0),
          featureCode: tx.featureCode,
          referenceId: tx.referenceId,
          paymentId: tx.paymentId,
          description: tx.reason,
          createdAt: tx.createdAt,
        }),
      );
    }

    const applyFilter = (list: StandardizedTransactionEvent[]) =>
      list.filter((e) => {
        if (query?.eventType && e.eventType !== query.eventType) return false;
        if (typeof query?.isCod === 'boolean' && e.isCod !== query.isCod) return false;
        return true;
      });

    const filteredCustomer = applyFilter(customerEvents);
    const filteredBilling = applyFilter(platformBillingEvents);

    return {
      contractModels: TRANSACTION_SOURCE_MODELS,
      customerEventsCount: filteredCustomer.length,
      platformBillingEventsCount: filteredBilling.length,
      customerEvents: filteredCustomer,
      platformBillingEvents: filteredBilling,
      separationGuaranteed:
        filteredCustomer.every(
          (e) => e.domain === 'CUSTOMER_COMMERCE' && e.isCustomerTransaction,
        ) &&
        filteredBilling.every((e) => e.domain === 'PLATFORM_BILLING' && !e.isCustomerTransaction),
    };
  }
}
