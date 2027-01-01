/**
 * Prompt 10.1 — Chuẩn hóa sự kiện giao dịch.
 *
 * Cross-model contract comparing & normalizing:
 * - Tenant customer transactions:
 *   1. FINANCE_ORDER (`Order` + `OrderItem` + `Payment`)
 *   2. SALES_ORDER   (`SalesOrder` + `SalesOrderItem` + `SalesPayment` + `SalesReturn`)
 * - Platform SaaS/AI Credit billing (STRICTLY separated from tenant customer transactions):
 *   3. PLATFORM_PAYMENT_ORDER (`PaymentOrder` + `PaymentTransaction` + `Subscription`)
 *   4. PLATFORM_CREDIT_TX     (`CreditTransaction`)
 *
 * Guarantees:
 * - Preserves existing ledger amounts & revenue recognition formulas without modification.
 * - Handles COD (uncollected vs collected), multi-item orders, multiple payments,
 *   partial/full settlement, completion, cancellation, and full/partial refunds.
 */

export const TRANSACTION_DOMAINS = ['CUSTOMER_COMMERCE', 'PLATFORM_BILLING'] as const;
export type TransactionDomain = (typeof TRANSACTION_DOMAINS)[number];

export const TRANSACTION_SOURCE_MODELS = [
  'FINANCE_ORDER',
  'SALES_ORDER',
  'PLATFORM_PAYMENT_ORDER',
  'PLATFORM_CREDIT_TX',
] as const;
export type TransactionSourceModel = (typeof TRANSACTION_SOURCE_MODELS)[number];

export const CUSTOMER_TRANSACTION_EVENT_TYPES = [
  'ORDER_CREATED',
  'PAYMENT_PARTIAL',
  'PAYMENT_FULL',
  'ORDER_COMPLETED',
  'ORDER_CANCELLED',
  'PAYMENT_REFUNDED',
] as const;
export type CustomerTransactionEventType = (typeof CUSTOMER_TRANSACTION_EVENT_TYPES)[number];

export const PLATFORM_BILLING_EVENT_TYPES = [
  'PLATFORM_PLAN_ORDER_CREATED',
  'PLATFORM_PLAN_PAID',
  'PLATFORM_CREDIT_PACK_PAID',
  'PLATFORM_BILLING_CANCELLED',
  'PLATFORM_CREDIT_LEDGER_TX',
] as const;
export type PlatformBillingEventType = (typeof PLATFORM_BILLING_EVENT_TYPES)[number];

export type StandardizedTransactionEventType =
  CustomerTransactionEventType | PlatformBillingEventType;

export interface TransactionModelSpec {
  sourceModel: TransactionSourceModel;
  prismaModels: string[];
  domain: TransactionDomain;
  isCustomerTransaction: boolean;
  revenueOwner: 'TENANT_BUSINESS' | 'AIBEEGO_PLATFORM';
  supportsCod: boolean;
  supportsMultiItem: boolean;
  supportsMultiPayment: boolean;
  preservesExistingLedgerFormula: true;
  notes: string;
}

export const TRANSACTION_MODEL_MATRIX: Record<TransactionSourceModel, TransactionModelSpec> = {
  FINANCE_ORDER: {
    sourceModel: 'FINANCE_ORDER',
    prismaModels: ['Order', 'OrderItem', 'Payment'],
    domain: 'CUSTOMER_COMMERCE',
    isCustomerTransaction: true,
    revenueOwner: 'TENANT_BUSINESS',
    supportsCod: true,
    supportsMultiItem: true,
    supportsMultiPayment: true,
    preservesExistingLedgerFormula: true,
    notes:
      'Đơn hàng dịch vụ/POS gắn Customer & Lead; Payment có status PENDING/COMPLETED/FAILED/REFUNDED.',
  },
  SALES_ORDER: {
    sourceModel: 'SALES_ORDER',
    prismaModels: ['SalesOrder', 'SalesOrderItem', 'SalesPayment', 'SalesReturn'],
    domain: 'CUSTOMER_COMMERCE',
    isCustomerTransaction: true,
    revenueOwner: 'TENANT_BUSINESS',
    supportsCod: true,
    supportsMultiItem: true,
    supportsMultiPayment: true,
    preservesExistingLedgerFormula: true,
    notes:
      'Đơn bán lẻ/kho có tách OrderStatus vận hành và SalesPaymentStatus tài chính; hỗ trợ nhiều sản phẩm, nhiều lần thu/hoàn và COD.',
  },
  PLATFORM_PAYMENT_ORDER: {
    sourceModel: 'PLATFORM_PAYMENT_ORDER',
    prismaModels: ['PaymentOrder', 'PaymentTransaction', 'Subscription'],
    domain: 'PLATFORM_BILLING',
    isCustomerTransaction: false,
    revenueOwner: 'AIBEEGO_PLATFORM',
    supportsCod: false,
    supportsMultiItem: false,
    supportsMultiPayment: false,
    preservesExistingLedgerFormula: true,
    notes:
      'Thanh toán gói phần mềm / gói nạp AI Credit của doanh nghiệp cho nền tảng Aibeego; TUYỆT ĐỐI không tính là giao dịch khách mua hàng.',
  },
  PLATFORM_CREDIT_TX: {
    sourceModel: 'PLATFORM_CREDIT_TX',
    prismaModels: ['CreditTransaction'],
    domain: 'PLATFORM_BILLING',
    isCustomerTransaction: false,
    revenueOwner: 'AIBEEGO_PLATFORM',
    supportsCod: false,
    supportsMultiItem: false,
    supportsMultiPayment: false,
    preservesExistingLedgerFormula: true,
    notes:
      'Sổ cái AI Credit của tổ chức trên Aibeego (PURCHASE/USAGE/MONTHLY_GRANT/REFUND); tách biệt hoàn toàn với đơn khách doanh nghiệp.',
  },
};

export interface StandardizedTransactionItem {
  itemId: string | null;
  itemKind: 'SERVICE' | 'PRODUCT';
  productId: string | null;
  serviceId: string | null;
  sku: string | null;
  productRef: string;
  name: string;
  quantity: number;
  returnedQty: number;
  netQuantity: number;
  unitPrice: number;
  lineDiscount: number;
  totalPrice: number;
}

export interface StandardizedTransactionEvent {
  idempotencyKey: string;
  domain: TransactionDomain;
  isCustomerTransaction: boolean;
  sourceModel: TransactionSourceModel;
  eventType: StandardizedTransactionEventType;
  organizationId: string;
  entityId: string;
  entityCode: string | null;
  customerId: string | null;
  leadId: string | null;
  branchId: string | null;
  occurredAt: string;
  currency: 'VND';
  paymentMode: 'COD' | 'PREPAID_OR_STANDARD' | 'PLATFORM_BILLING';
  isCod: boolean;
  codCollected: boolean | null;
  paymentMethod: string | null;
  paymentSequence: number | null;
  eventAmount: number;
  orderSubtotal: number;
  orderDiscount: number;
  orderShippingFee: number;
  orderTotal: number;
  cumulativePaidBefore: number;
  cumulativePaidAfter: number;
  cumulativeRefundedAfter: number;
  netPaidAfter: number;
  remainingAmount: number;
  orderStatusSnapshot: string;
  paymentStatusSnapshot: string;
  itemCount: number;
  items: StandardizedTransactionItem[];
  metadata: Record<string, unknown>;
}

export interface FinanceOrderInput {
  id: string;
  organizationId: string;
  customerId: string;
  leadId?: string | null;
  branchId?: string | null;
  orderNumber: string;
  status: string;
  subtotal: number;
  discount: number;
  total: number;
  note?: string | null;
  orderedAt: string | Date;
  items: Array<{
    id?: string;
    serviceId?: string | null;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    status: string;
    reference?: string | null;
    paidAt?: string | Date | null;
    createdAt?: string | Date | null;
  }>;
}

export interface SalesOrderInput {
  id: string;
  organizationId: string;
  customerId: string;
  branchId?: string | null;
  code: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  source?: string | null;
  note?: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  amountPaid: number;
  createdAt: string | Date;
  updatedAt?: string | Date | null;
  confirmedAt?: string | Date | null;
  shippedAt?: string | Date | null;
  completedAt?: string | Date | null;
  cancelledAt?: string | Date | null;
  returnedAt?: string | Date | null;
  items: Array<{
    id?: string;
    productId?: string | null;
    productName: string;
    sku?: string | null;
    quantity: number;
    returnedQty?: number | null;
    unitPrice: number;
    lineDiscount?: number | null;
    totalPrice: number;
  }>;
  payments: Array<{
    id: string;
    kind: string; // 'PAYMENT' | 'REFUND'
    amount: number;
    method?: string | null;
    transactionRef?: string | null;
    paidAt: string | Date;
  }>;
  returns?: Array<{
    id: string;
    status: string;
    refundAmount: number;
    reason?: string | null;
    confirmedAt?: string | Date | null;
    createdAt: string | Date;
  }>;
}

export interface PlatformPaymentOrderInput {
  id: string;
  code: string;
  organizationId: string;
  planId?: string | null;
  creditPackageId?: string | null;
  amountVnd: number;
  status: string;
  transferContent?: string | null;
  createdAt: string | Date;
  paidAt?: string | Date | null;
  cancelledAt?: string | Date | null;
}

export interface PlatformCreditTxInput {
  id: string;
  organizationId: string;
  type: string;
  amount: number;
  balanceAfter: number;
  featureCode?: string | null;
  referenceId?: string | null;
  paymentId?: string | null;
  description?: string | null;
  createdAt: string | Date;
}

function roundMoney(n: unknown): number {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

function toIso(d: string | Date | null | undefined, fallback?: string): string {
  if (d instanceof Date) return d.toISOString();
  if (typeof d === 'string' && d.trim()) {
    const parsed = new Date(d);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return fallback ?? new Date(0).toISOString();
}

function makeKey(
  domain: TransactionDomain,
  sourceModel: TransactionSourceModel,
  entityId: string,
  eventType: string,
  subId = '0',
): string {
  return `txevt:${domain}:${sourceModel}:${entityId}:${eventType}:${subId}`;
}

/** Determine whether an order or payment uses Cash-on-Delivery (COD). */
export function isCodPaymentContext(input: {
  paymentMethod?: string | null;
  note?: string | null;
  source?: string | null;
  paymentMethods?: Array<string | null | undefined>;
}): boolean {
  const codRe = /\bcod\b|thu\s*h[oộ]|thanh\s*to[aá]n\s*khi\s*nh[aậ]n/i;
  if (input.paymentMethod && codRe.test(input.paymentMethod)) return true;
  if (input.note && codRe.test(input.note)) return true;
  if (input.source && codRe.test(input.source)) return true;
  for (const m of input.paymentMethods ?? []) {
    if (m && codRe.test(m)) return true;
  }
  return false;
}

/** Map source model strictly to CUSTOMER_COMMERCE vs PLATFORM_BILLING. */
export function classifyTransactionDomain(sourceModel: TransactionSourceModel): {
  domain: TransactionDomain;
  isCustomerTransaction: boolean;
} {
  const spec = TRANSACTION_MODEL_MATRIX[sourceModel];
  return {
    domain: spec.domain,
    isCustomerTransaction: spec.isCustomerTransaction,
  };
}

/**
 * Normalize a Finance `Order` (+ multi-item `OrderItem[]` + multi-payment `Payment[]`)
 * without changing any stored totals or revenue calculations.
 */
export function normalizeFinanceOrderEvents(
  order: FinanceOrderInput,
): StandardizedTransactionEvent[] {
  const events: StandardizedTransactionEvent[] = [];
  const subtotal = roundMoney(order.subtotal);
  const discount = roundMoney(order.discount);
  const total = roundMoney(order.total);
  const orderedIso = toIso(order.orderedAt);

  const items: StandardizedTransactionItem[] = (order.items ?? []).map((it, idx) => ({
    itemId: it.id ?? `item-${idx}`,
    itemKind: 'SERVICE',
    productId: null,
    serviceId: it.serviceId ?? null,
    sku: null,
    productRef: it.serviceId || it.name.trim(),
    name: it.name,
    quantity: Math.max(1, Math.trunc(Number(it.quantity) || 1)),
    returnedQty: 0,
    netQuantity: Math.max(1, Math.trunc(Number(it.quantity) || 1)),
    unitPrice: roundMoney(it.unitPrice),
    lineDiscount: 0,
    totalPrice: roundMoney(it.totalPrice),
  }));

  const isCod = isCodPaymentContext({
    note: order.note,
    paymentMethods: (order.payments ?? []).map((p) => `${p.method} ${p.reference ?? ''}`),
  });
  const paymentMode = isCod ? 'COD' : 'PREPAID_OR_STANDARD';

  events.push({
    idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'FINANCE_ORDER', order.id, 'ORDER_CREATED'),
    domain: 'CUSTOMER_COMMERCE',
    isCustomerTransaction: true,
    sourceModel: 'FINANCE_ORDER',
    eventType: 'ORDER_CREATED',
    organizationId: order.organizationId,
    entityId: order.id,
    entityCode: order.orderNumber,
    customerId: order.customerId,
    leadId: order.leadId ?? null,
    branchId: order.branchId ?? null,
    occurredAt: orderedIso,
    currency: 'VND',
    paymentMode,
    isCod,
    codCollected: isCod ? false : null,
    paymentMethod: null,
    paymentSequence: null,
    eventAmount: total,
    orderSubtotal: subtotal,
    orderDiscount: discount,
    orderShippingFee: 0,
    orderTotal: total,
    cumulativePaidBefore: 0,
    cumulativePaidAfter: 0,
    cumulativeRefundedAfter: 0,
    netPaidAfter: 0,
    remainingAmount: total,
    orderStatusSnapshot: order.status,
    paymentStatusSnapshot: 'PENDING',
    itemCount: items.length,
    items,
    metadata: {
      note: order.note ?? null,
    },
  });

  const sortedPayments = [...(order.payments ?? [])].sort((a, b) => {
    const ta = new Date(toIso(a.paidAt ?? a.createdAt)).getTime();
    const tb = new Date(toIso(b.paidAt ?? b.createdAt)).getTime();
    return ta - tb;
  });

  let cumulativePaid = 0;
  let cumulativeRefunded = 0;
  let paymentSeq = 0;

  for (const p of sortedPayments) {
    if (p.status === 'FAILED' || p.status === 'PENDING') continue;
    const amt = roundMoney(p.amount);
    if (amt <= 0) continue;
    const payIso = toIso(p.paidAt ?? p.createdAt, orderedIso);

    if (p.status === 'COMPLETED' || p.status === 'REFUNDED') {
      paymentSeq += 1;
      const before = cumulativePaid;
      cumulativePaid = roundMoney(cumulativePaid + amt);
      const net = roundMoney(Math.max(0, cumulativePaid - cumulativeRefunded));
      const isFull = total > 0 ? net + 0.009 >= total : cumulativePaid > 0;
      const evType: CustomerTransactionEventType = isFull ? 'PAYMENT_FULL' : 'PAYMENT_PARTIAL';

      events.push({
        idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'FINANCE_ORDER', order.id, evType, p.id),
        domain: 'CUSTOMER_COMMERCE',
        isCustomerTransaction: true,
        sourceModel: 'FINANCE_ORDER',
        eventType: evType,
        organizationId: order.organizationId,
        entityId: order.id,
        entityCode: order.orderNumber,
        customerId: order.customerId,
        leadId: order.leadId ?? null,
        branchId: order.branchId ?? null,
        occurredAt: payIso,
        currency: 'VND',
        paymentMode,
        isCod,
        codCollected: isCod ? true : null,
        paymentMethod: p.method,
        paymentSequence: paymentSeq,
        eventAmount: amt,
        orderSubtotal: subtotal,
        orderDiscount: discount,
        orderShippingFee: 0,
        orderTotal: total,
        cumulativePaidBefore: before,
        cumulativePaidAfter: cumulativePaid,
        cumulativeRefundedAfter: cumulativeRefunded,
        netPaidAfter: net,
        remainingAmount: roundMoney(Math.max(0, total - net)),
        orderStatusSnapshot: isFull ? 'PAID' : 'PARTIALLY_PAID',
        paymentStatusSnapshot: 'COMPLETED',
        itemCount: items.length,
        items,
        metadata: {
          paymentId: p.id,
          reference: p.reference ?? null,
        },
      });
    }

    if (p.status === 'REFUNDED') {
      const before = roundMoney(Math.max(0, cumulativePaid - cumulativeRefunded));
      cumulativeRefunded = roundMoney(cumulativeRefunded + amt);
      const netAfter = roundMoney(Math.max(0, cumulativePaid - cumulativeRefunded));

      events.push({
        idempotencyKey: makeKey(
          'CUSTOMER_COMMERCE',
          'FINANCE_ORDER',
          order.id,
          'PAYMENT_REFUNDED',
          p.id,
        ),
        domain: 'CUSTOMER_COMMERCE',
        isCustomerTransaction: true,
        sourceModel: 'FINANCE_ORDER',
        eventType: 'PAYMENT_REFUNDED',
        organizationId: order.organizationId,
        entityId: order.id,
        entityCode: order.orderNumber,
        customerId: order.customerId,
        leadId: order.leadId ?? null,
        branchId: order.branchId ?? null,
        occurredAt: payIso,
        currency: 'VND',
        paymentMode,
        isCod,
        codCollected: isCod ? netAfter > 0 : null,
        paymentMethod: p.method,
        paymentSequence: paymentSeq,
        eventAmount: amt,
        orderSubtotal: subtotal,
        orderDiscount: discount,
        orderShippingFee: 0,
        orderTotal: total,
        cumulativePaidBefore: before,
        cumulativePaidAfter: cumulativePaid,
        cumulativeRefundedAfter: cumulativeRefunded,
        netPaidAfter: netAfter,
        remainingAmount: roundMoney(Math.max(0, total - netAfter)),
        orderStatusSnapshot: netAfter <= 0 ? 'REFUNDED' : 'PARTIALLY_PAID',
        paymentStatusSnapshot: 'REFUNDED',
        itemCount: items.length,
        items,
        metadata: {
          paymentId: p.id,
          isFullRefund: netAfter <= 0,
        },
      });
    }
  }

  if (order.status === 'CANCELLED') {
    const netFinal = roundMoney(Math.max(0, cumulativePaid - cumulativeRefunded));
    events.push({
      idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'FINANCE_ORDER', order.id, 'ORDER_CANCELLED'),
      domain: 'CUSTOMER_COMMERCE',
      isCustomerTransaction: true,
      sourceModel: 'FINANCE_ORDER',
      eventType: 'ORDER_CANCELLED',
      organizationId: order.organizationId,
      entityId: order.id,
      entityCode: order.orderNumber,
      customerId: order.customerId,
      leadId: order.leadId ?? null,
      branchId: order.branchId ?? null,
      occurredAt: orderedIso,
      currency: 'VND',
      paymentMode,
      isCod,
      codCollected: isCod ? false : null,
      paymentMethod: null,
      paymentSequence: null,
      eventAmount: 0,
      orderSubtotal: subtotal,
      orderDiscount: discount,
      orderShippingFee: 0,
      orderTotal: total,
      cumulativePaidBefore: netFinal,
      cumulativePaidAfter: cumulativePaid,
      cumulativeRefundedAfter: cumulativeRefunded,
      netPaidAfter: netFinal,
      remainingAmount: roundMoney(Math.max(0, total - netFinal)),
      orderStatusSnapshot: 'CANCELLED',
      paymentStatusSnapshot: order.status,
      itemCount: items.length,
      items,
      metadata: {},
    });
  }

  return events;
}

/**
 * Normalize a `SalesOrder` (+ multi-item `SalesOrderItem[]` + multi-payment `SalesPayment[]` + `SalesReturn[]`)
 * strictly preserving existing `SalesService` & `SalesPaymentService` monetary invariants.
 */
export function normalizeSalesOrderEvents(order: SalesOrderInput): StandardizedTransactionEvent[] {
  const events: StandardizedTransactionEvent[] = [];
  const subtotal = roundMoney(order.subtotal);
  const discount = roundMoney(order.discount);
  const shippingFee = roundMoney(order.shippingFee);
  const total = roundMoney(order.total);
  const createdIso = toIso(order.createdAt);

  const items: StandardizedTransactionItem[] = (order.items ?? []).map((it, idx) => {
    const qty = Math.max(1, Math.trunc(Number(it.quantity) || 1));
    const ret = Math.max(0, Math.min(qty, Math.trunc(Number(it.returnedQty) || 0)));
    return {
      itemId: it.id ?? `item-${idx}`,
      itemKind: 'PRODUCT',
      productId: it.productId ?? null,
      serviceId: null,
      sku: it.sku ?? null,
      productRef: it.productId || it.sku || it.productName.trim(),
      name: it.productName,
      quantity: qty,
      returnedQty: ret,
      netQuantity: Math.max(0, qty - ret),
      unitPrice: roundMoney(it.unitPrice),
      lineDiscount: roundMoney(it.lineDiscount),
      totalPrice: roundMoney(it.totalPrice),
    };
  });

  const isCod = isCodPaymentContext({
    paymentMethod: order.paymentMethod,
    note: order.note,
    source: order.source,
    paymentMethods: (order.payments ?? []).map(
      (p) => `${p.method ?? ''} ${p.transactionRef ?? ''}`,
    ),
  });
  const paymentMode = isCod ? 'COD' : 'PREPAID_OR_STANDARD';

  events.push({
    idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'SALES_ORDER', order.id, 'ORDER_CREATED'),
    domain: 'CUSTOMER_COMMERCE',
    isCustomerTransaction: true,
    sourceModel: 'SALES_ORDER',
    eventType: 'ORDER_CREATED',
    organizationId: order.organizationId,
    entityId: order.id,
    entityCode: order.code,
    customerId: order.customerId,
    leadId: null,
    branchId: order.branchId ?? null,
    occurredAt: createdIso,
    currency: 'VND',
    paymentMode,
    isCod,
    codCollected: isCod ? false : null,
    paymentMethod: order.paymentMethod ?? null,
    paymentSequence: null,
    eventAmount: total,
    orderSubtotal: subtotal,
    orderDiscount: discount,
    orderShippingFee: shippingFee,
    orderTotal: total,
    cumulativePaidBefore: 0,
    cumulativePaidAfter: 0,
    cumulativeRefundedAfter: 0,
    netPaidAfter: 0,
    remainingAmount: total,
    orderStatusSnapshot: order.status,
    paymentStatusSnapshot: 'UNPAID',
    itemCount: items.length,
    items,
    metadata: {
      source: order.source ?? null,
      note: order.note ?? null,
    },
  });

  const sortedPayments = [...(order.payments ?? [])].sort(
    (a, b) => new Date(toIso(a.paidAt)).getTime() - new Date(toIso(b.paidAt)).getTime(),
  );

  let grossPaid = 0;
  let grossRefunded = 0;
  let netPaid = 0;
  let paymentSeq = 0;
  let refundSeq = 0;

  for (const p of sortedPayments) {
    const amt = roundMoney(p.amount);
    if (amt <= 0) continue;
    const payIso = toIso(p.paidAt, createdIso);

    if (p.kind === 'REFUND') {
      refundSeq += 1;
      const before = netPaid;
      grossRefunded = roundMoney(grossRefunded + amt);
      netPaid = roundMoney(Math.max(0, netPaid - amt));
      const nextPayStatus =
        netPaid <= 0 ? 'REFUNDED' : netPaid >= total ? 'PAID' : 'PARTIALLY_REFUNDED';

      events.push({
        idempotencyKey: makeKey(
          'CUSTOMER_COMMERCE',
          'SALES_ORDER',
          order.id,
          'PAYMENT_REFUNDED',
          p.id,
        ),
        domain: 'CUSTOMER_COMMERCE',
        isCustomerTransaction: true,
        sourceModel: 'SALES_ORDER',
        eventType: 'PAYMENT_REFUNDED',
        organizationId: order.organizationId,
        entityId: order.id,
        entityCode: order.code,
        customerId: order.customerId,
        leadId: null,
        branchId: order.branchId ?? null,
        occurredAt: payIso,
        currency: 'VND',
        paymentMode,
        isCod,
        codCollected: isCod ? netPaid > 0 : null,
        paymentMethod: p.method ?? order.paymentMethod ?? null,
        paymentSequence: refundSeq,
        eventAmount: amt,
        orderSubtotal: subtotal,
        orderDiscount: discount,
        orderShippingFee: shippingFee,
        orderTotal: total,
        cumulativePaidBefore: before,
        cumulativePaidAfter: grossPaid,
        cumulativeRefundedAfter: grossRefunded,
        netPaidAfter: netPaid,
        remainingAmount: roundMoney(Math.max(0, total - netPaid)),
        orderStatusSnapshot: order.status,
        paymentStatusSnapshot: nextPayStatus,
        itemCount: items.length,
        items,
        metadata: {
          paymentId: p.id,
          transactionRef: p.transactionRef ?? null,
          isFullRefund: netPaid <= 0,
        },
      });
    } else {
      paymentSeq += 1;
      const before = netPaid;
      grossPaid = roundMoney(grossPaid + amt);
      netPaid = roundMoney(netPaid + amt);
      const isFull = total > 0 ? netPaid + 0.009 >= total : netPaid > 0;
      const evType: CustomerTransactionEventType = isFull ? 'PAYMENT_FULL' : 'PAYMENT_PARTIAL';
      const nextPayStatus = isFull ? 'PAID' : 'PARTIAL';

      events.push({
        idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'SALES_ORDER', order.id, evType, p.id),
        domain: 'CUSTOMER_COMMERCE',
        isCustomerTransaction: true,
        sourceModel: 'SALES_ORDER',
        eventType: evType,
        organizationId: order.organizationId,
        entityId: order.id,
        entityCode: order.code,
        customerId: order.customerId,
        leadId: null,
        branchId: order.branchId ?? null,
        occurredAt: payIso,
        currency: 'VND',
        paymentMode,
        isCod,
        codCollected: isCod ? true : null,
        paymentMethod: p.method ?? order.paymentMethod ?? null,
        paymentSequence: paymentSeq,
        eventAmount: amt,
        orderSubtotal: subtotal,
        orderDiscount: discount,
        orderShippingFee: shippingFee,
        orderTotal: total,
        cumulativePaidBefore: before,
        cumulativePaidAfter: grossPaid,
        cumulativeRefundedAfter: grossRefunded,
        netPaidAfter: netPaid,
        remainingAmount: roundMoney(Math.max(0, total - netPaid)),
        orderStatusSnapshot: order.status,
        paymentStatusSnapshot: nextPayStatus,
        itemCount: items.length,
        items,
        metadata: {
          paymentId: p.id,
          transactionRef: p.transactionRef ?? null,
        },
      });
    }
  }

  if (order.status === 'COMPLETED' || order.completedAt) {
    events.push({
      idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'SALES_ORDER', order.id, 'ORDER_COMPLETED'),
      domain: 'CUSTOMER_COMMERCE',
      isCustomerTransaction: true,
      sourceModel: 'SALES_ORDER',
      eventType: 'ORDER_COMPLETED',
      organizationId: order.organizationId,
      entityId: order.id,
      entityCode: order.code,
      customerId: order.customerId,
      leadId: null,
      branchId: order.branchId ?? null,
      occurredAt: toIso(order.completedAt ?? order.updatedAt ?? order.createdAt, createdIso),
      currency: 'VND',
      paymentMode,
      isCod,
      codCollected: isCod ? netPaid > 0 : null,
      paymentMethod: order.paymentMethod ?? null,
      paymentSequence: null,
      eventAmount: total,
      orderSubtotal: subtotal,
      orderDiscount: discount,
      orderShippingFee: shippingFee,
      orderTotal: total,
      cumulativePaidBefore: netPaid,
      cumulativePaidAfter: grossPaid,
      cumulativeRefundedAfter: grossRefunded,
      netPaidAfter: netPaid,
      remainingAmount: roundMoney(Math.max(0, total - netPaid)),
      orderStatusSnapshot: 'COMPLETED',
      paymentStatusSnapshot: order.paymentStatus,
      itemCount: items.length,
      items,
      metadata: {
        storedAmountPaid: roundMoney(order.amountPaid),
      },
    });
  }

  if (order.status === 'CANCELLED' || order.cancelledAt) {
    events.push({
      idempotencyKey: makeKey('CUSTOMER_COMMERCE', 'SALES_ORDER', order.id, 'ORDER_CANCELLED'),
      domain: 'CUSTOMER_COMMERCE',
      isCustomerTransaction: true,
      sourceModel: 'SALES_ORDER',
      eventType: 'ORDER_CANCELLED',
      organizationId: order.organizationId,
      entityId: order.id,
      entityCode: order.code,
      customerId: order.customerId,
      leadId: null,
      branchId: order.branchId ?? null,
      occurredAt: toIso(order.cancelledAt ?? order.updatedAt ?? order.createdAt, createdIso),
      currency: 'VND',
      paymentMode,
      isCod,
      codCollected: isCod ? false : null,
      paymentMethod: order.paymentMethod ?? null,
      paymentSequence: null,
      eventAmount: 0,
      orderSubtotal: subtotal,
      orderDiscount: discount,
      orderShippingFee: shippingFee,
      orderTotal: total,
      cumulativePaidBefore: netPaid,
      cumulativePaidAfter: grossPaid,
      cumulativeRefundedAfter: grossRefunded,
      netPaidAfter: netPaid,
      remainingAmount: roundMoney(Math.max(0, total - netPaid)),
      orderStatusSnapshot: 'CANCELLED',
      paymentStatusSnapshot: order.paymentStatus,
      itemCount: items.length,
      items,
      metadata: {},
    });
  }

  // Handle confirmed merchandise return without cash refund payment (e.g. unpaid COD return)
  for (const ret of order.returns ?? []) {
    if (ret.status !== 'CONFIRMED') continue;
    const retAmt = roundMoney(ret.refundAmount);
    if (retAmt === 0 && refundSeq === 0) {
      events.push({
        idempotencyKey: makeKey(
          'CUSTOMER_COMMERCE',
          'SALES_ORDER',
          order.id,
          'PAYMENT_REFUNDED',
          `ret:${ret.id}`,
        ),
        domain: 'CUSTOMER_COMMERCE',
        isCustomerTransaction: true,
        sourceModel: 'SALES_ORDER',
        eventType: 'PAYMENT_REFUNDED',
        organizationId: order.organizationId,
        entityId: order.id,
        entityCode: order.code,
        customerId: order.customerId,
        leadId: null,
        branchId: order.branchId ?? null,
        occurredAt: toIso(ret.confirmedAt ?? ret.createdAt, createdIso),
        currency: 'VND',
        paymentMode,
        isCod,
        codCollected: isCod ? false : null,
        paymentMethod: order.paymentMethod ?? null,
        paymentSequence: null,
        eventAmount: 0,
        orderSubtotal: subtotal,
        orderDiscount: discount,
        orderShippingFee: shippingFee,
        orderTotal: total,
        cumulativePaidBefore: netPaid,
        cumulativePaidAfter: grossPaid,
        cumulativeRefundedAfter: grossRefunded,
        netPaidAfter: netPaid,
        remainingAmount: roundMoney(Math.max(0, total - netPaid)),
        orderStatusSnapshot: order.status,
        paymentStatusSnapshot: order.paymentStatus,
        itemCount: items.length,
        items,
        metadata: {
          salesReturnId: ret.id,
          reason: ret.reason ?? null,
          merchandiseReturnWithoutCashRefund: true,
        },
      });
    }
  }

  return events;
}

/**
 * Normalize Aibeego Platform Subscription / Credit Purchase (`PaymentOrder`)
 * strictly tagged `domain: 'PLATFORM_BILLING'` and `isCustomerTransaction: false`.
 */
export function normalizePlatformPaymentOrderEvents(
  po: PlatformPaymentOrderInput,
): StandardizedTransactionEvent[] {
  const events: StandardizedTransactionEvent[] = [];
  const amt = roundMoney(po.amountVnd);
  const createdIso = toIso(po.createdAt);
  const kindLabel = po.creditPackageId ? 'CREDIT_PACKAGE' : 'SUBSCRIPTION_PLAN';

  const base = {
    domain: 'PLATFORM_BILLING' as const,
    isCustomerTransaction: false,
    sourceModel: 'PLATFORM_PAYMENT_ORDER' as const,
    organizationId: po.organizationId,
    entityId: po.id,
    entityCode: po.code,
    customerId: null,
    leadId: null,
    branchId: null,
    currency: 'VND' as const,
    paymentMode: 'PLATFORM_BILLING' as const,
    isCod: false,
    codCollected: null,
    paymentMethod: 'BANK_TRANSFER_SEPAY',
    paymentSequence: null,
    orderSubtotal: amt,
    orderDiscount: 0,
    orderShippingFee: 0,
    orderTotal: amt,
    itemCount: 0,
    items: [] as StandardizedTransactionItem[],
  };

  events.push({
    ...base,
    idempotencyKey: makeKey(
      'PLATFORM_BILLING',
      'PLATFORM_PAYMENT_ORDER',
      po.id,
      'PLATFORM_PLAN_ORDER_CREATED',
    ),
    eventType: 'PLATFORM_PLAN_ORDER_CREATED',
    occurredAt: createdIso,
    eventAmount: amt,
    cumulativePaidBefore: 0,
    cumulativePaidAfter: 0,
    cumulativeRefundedAfter: 0,
    netPaidAfter: 0,
    remainingAmount: amt,
    orderStatusSnapshot: po.status,
    paymentStatusSnapshot: po.status,
    metadata: {
      billingKind: kindLabel,
      planId: po.planId ?? null,
      creditPackageId: po.creditPackageId ?? null,
      excludeFromCustomerCommerce: true,
      excludeFromTenantRevenue: true,
    },
  });

  if (po.status === 'PAID' || po.paidAt) {
    const paidType: PlatformBillingEventType = po.creditPackageId
      ? 'PLATFORM_CREDIT_PACK_PAID'
      : 'PLATFORM_PLAN_PAID';
    events.push({
      ...base,
      idempotencyKey: makeKey('PLATFORM_BILLING', 'PLATFORM_PAYMENT_ORDER', po.id, paidType),
      eventType: paidType,
      occurredAt: toIso(po.paidAt ?? po.createdAt, createdIso),
      paymentSequence: 1,
      eventAmount: amt,
      cumulativePaidBefore: 0,
      cumulativePaidAfter: amt,
      cumulativeRefundedAfter: 0,
      netPaidAfter: amt,
      remainingAmount: 0,
      orderStatusSnapshot: 'PAID',
      paymentStatusSnapshot: 'PAID',
      metadata: {
        billingKind: kindLabel,
        planId: po.planId ?? null,
        creditPackageId: po.creditPackageId ?? null,
        excludeFromCustomerCommerce: true,
        excludeFromTenantRevenue: true,
      },
    });
  } else if (po.status === 'CANCELLED' || po.status === 'EXPIRED' || po.cancelledAt) {
    events.push({
      ...base,
      idempotencyKey: makeKey(
        'PLATFORM_BILLING',
        'PLATFORM_PAYMENT_ORDER',
        po.id,
        'PLATFORM_BILLING_CANCELLED',
      ),
      eventType: 'PLATFORM_BILLING_CANCELLED',
      occurredAt: toIso(po.cancelledAt ?? po.createdAt, createdIso),
      eventAmount: 0,
      cumulativePaidBefore: 0,
      cumulativePaidAfter: 0,
      cumulativeRefundedAfter: 0,
      netPaidAfter: 0,
      remainingAmount: amt,
      orderStatusSnapshot: po.status,
      paymentStatusSnapshot: po.status,
      metadata: {
        billingKind: kindLabel,
        excludeFromCustomerCommerce: true,
        excludeFromTenantRevenue: true,
      },
    });
  }

  return events;
}

/**
 * Normalize Aibeego `CreditTransaction` ledger entry as `PLATFORM_BILLING` (`isCustomerTransaction: false`).
 */
export function normalizePlatformCreditTxEvent(
  tx: PlatformCreditTxInput,
): StandardizedTransactionEvent {
  return {
    idempotencyKey: makeKey(
      'PLATFORM_BILLING',
      'PLATFORM_CREDIT_TX',
      tx.id,
      'PLATFORM_CREDIT_LEDGER_TX',
    ),
    domain: 'PLATFORM_BILLING',
    isCustomerTransaction: false,
    sourceModel: 'PLATFORM_CREDIT_TX',
    eventType: 'PLATFORM_CREDIT_LEDGER_TX',
    organizationId: tx.organizationId,
    entityId: tx.id,
    entityCode: tx.referenceId ?? null,
    customerId: null,
    leadId: null,
    branchId: null,
    occurredAt: toIso(tx.createdAt),
    currency: 'VND',
    paymentMode: 'PLATFORM_BILLING',
    isCod: false,
    codCollected: null,
    paymentMethod: null,
    paymentSequence: null,
    eventAmount: roundMoney(tx.amount),
    orderSubtotal: 0,
    orderDiscount: 0,
    orderShippingFee: 0,
    orderTotal: 0,
    cumulativePaidBefore: 0,
    cumulativePaidAfter: 0,
    cumulativeRefundedAfter: 0,
    netPaidAfter: 0,
    remainingAmount: 0,
    orderStatusSnapshot: tx.type,
    paymentStatusSnapshot: tx.type,
    itemCount: 0,
    items: [],
    metadata: {
      creditType: tx.type,
      creditAmount: tx.amount,
      balanceAfter: tx.balanceAfter,
      featureCode: tx.featureCode ?? null,
      paymentId: tx.paymentId ?? null,
      description: tx.description ?? null,
      excludeFromCustomerCommerce: true,
      excludeFromTenantRevenue: true,
    },
  };
}

/**
 * Read-only audit guard ensuring canonical event projection never modifies stored order amounts.
 */
export function verifyTransactionLedgerPreserved(input: {
  storedTotal: number;
  storedAmountPaid?: number | null;
  events: StandardizedTransactionEvent[];
}): { preserved: boolean; storedTotal: number; finalNetPaidFromEvents: number } {
  const storedTotal = roundMoney(input.storedTotal);
  const customerEvents = input.events.filter((e) => e.isCustomerTransaction);
  const last = customerEvents[customerEvents.length - 1];
  const finalNetPaid = last ? last.netPaidAfter : 0;
  const totalMatches = customerEvents.every((e) => e.orderTotal === storedTotal);
  const paidMatches =
    input.storedAmountPaid === undefined || input.storedAmountPaid === null
      ? true
      : Math.abs(roundMoney(input.storedAmountPaid) - finalNetPaid) < 0.01;

  return {
    preserved: totalMatches && paidMatches,
    storedTotal,
    finalNetPaidFromEvents: finalNetPaid,
  };
}
