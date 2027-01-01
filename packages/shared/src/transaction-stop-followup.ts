/**
 * Prompt 10.2 — Dừng kịch bản thúc chốt đúng giao dịch (sử dụng contract sự kiện 10.1).
 *
 * Nguyên tắc bắt buộc:
 * 1. Chỉ dùng sự kiện thuộc domain CUSTOMER_COMMERCE (tuyệt đối bỏ qua PLATFORM_BILLING gói/credit Aibeego).
 * 2. Chỉ dừng đúng cơ hội / sản phẩm đạt điều kiện mua; KHÔNG dừng toàn bộ chăm sóc của khách cho các giao dịch khác.
 * 3. Xử lý sự kiện lặp (dedupe idempotencyKey), sự kiện đến chậm (so sánh occurredAt >= quotedAt),
 *    COD chưa thu tiền (không coi là đã mua) và đơn hủy / hoàn tiền toàn phần.
 * 4. Hỗ trợ kiểm tra lại trạng thái ngay trước outbound và tạo lý do hủy tác vụ có cấu trúc.
 */

import type {
  StandardizedTransactionEvent,
  StandardizedTransactionItem,
  TransactionSourceModel,
} from './transaction-events';

export interface OpportunityTargetContext {
  quoteId?: string | null;
  productRef?: string | null;
  leadId?: string | null;
  customerId?: string | null;
  quotedAt: string | Date;
  purchaseStopScope?: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
  stopOnPartialPayment?: boolean;
}

export type TransactionStopDecisionCode =
  | 'MATCHED_CUSTOMER_COMMERCE_PURCHASE'
  | 'IGNORED_PLATFORM_BILLING'
  | 'COD_UNCOLLECTED'
  | 'CANCELLED_OR_REFUNDED'
  | 'PRE_QUOTE_TRANSACTION'
  | 'DIFFERENT_PRODUCT'
  | 'DIFFERENT_OPPORTUNITY'
  | 'NO_QUALIFYING_PURCHASE';

export interface ReconstructedOrderPurchaseState {
  key: string;
  sourceModel: TransactionSourceModel;
  entityId: string;
  entityCode: string | null;
  customerId: string | null;
  leadId: string | null;
  isCod: boolean;
  codCollected: boolean;
  netPaidAfter: number;
  orderTotal: number;
  isCancelled: boolean;
  isFullyRefunded: boolean;
  isCompleted: boolean;
  qualifiesAsPurchase: boolean;
  disqualifyReason: 'COD_UNCOLLECTED' | 'CANCELLED' | 'FULLY_REFUNDED' | 'UNPAID' | null;
  qualifyingEventKey: string | null;
  qualifyingEventType: string | null;
  qualifyingOccurredAt: string | null;
  qualifyingEvents: Array<{ idempotencyKey: string; eventType: string; occurredAt: string }>;
  items: StandardizedTransactionItem[];
  productRefsNormalized: string[];
}

export interface TransactionPurchaseStopDecision {
  shouldStop: boolean;
  stopReason: 'CUSTOMER_PURCHASED' | null;
  decisionCode: TransactionStopDecisionCode;
  cancellationReasonVi: string | null;
  matchedOrderId: string | null;
  matchedEntityCode: string | null;
  matchedSourceModel: TransactionSourceModel | null;
  matchedEventIdempotencyKey: string | null;
  matchedEventType: string | null;
  matchedOccurredAt: string | null;
  matchedProductRefs: string[];
  ignoredPlatformBillingCount: number;
  duplicateEventsSkippedCount: number;
  skippedOrders: Array<{
    entityId: string;
    reasonCode: string;
  }>;
  evaluatedAt: string;
}

export function normalizeComparableProductToken(raw: string | null | undefined): string {
  return String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function extractNormalizedProductRefsFromItems(
  items: StandardizedTransactionItem[],
): string[] {
  const set = new Set<string>();
  for (const it of items ?? []) {
    for (const candidate of [it.productId, it.serviceId, it.sku, it.productRef, it.name]) {
      const clean = String(candidate ?? '')
        .trim()
        .toLowerCase();
      if (clean) set.add(clean);
      const norm = normalizeComparableProductToken(candidate);
      if (norm) set.add(norm);
    }
  }
  return [...set];
}

/** Check if an order's items match the follow-up opportunity's productRef. */
export function doesOrderItemsMatchTargetProduct(
  targetProductRef: string | null | undefined,
  items: StandardizedTransactionItem[],
): { matched: boolean; reason: string } {
  const rawTarget = String(targetProductRef ?? '')
    .trim()
    .toLowerCase();
  if (!rawTarget) {
    return { matched: true, reason: 'NO_TARGET_PRODUCT_SPECIFIED' };
  }
  if (!items || items.length === 0) {
    return { matched: true, reason: 'ORDER_HAS_NO_LINE_ITEMS_UNKNOWN_MATCH' };
  }

  const normTarget = normalizeComparableProductToken(rawTarget);
  for (const it of items) {
    const exactCandidates = [it.productId, it.serviceId, it.sku, it.productRef, it.name]
      .map((x) =>
        String(x ?? '')
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean);
    if (exactCandidates.includes(rawTarget)) {
      return { matched: true, reason: 'EXACT_PRODUCT_REF_MATCH' };
    }

    const normName = normalizeComparableProductToken(it.name);
    const normRef = normalizeComparableProductToken(it.productRef);
    if (
      normTarget &&
      ((normName &&
        (normName === normTarget ||
          normName.includes(normTarget) ||
          normTarget.includes(normName))) ||
        (normRef &&
          (normRef === normTarget || normRef.includes(normTarget) || normTarget.includes(normRef))))
    ) {
      return { matched: true, reason: 'NORMALIZED_PRODUCT_NAME_MATCH' };
    }
  }

  return { matched: false, reason: 'DIFFERENT_PRODUCT_IN_ORDER' };
}

function toMs(d: string | Date | null | undefined): number {
  if (d instanceof Date) return d.getTime();
  if (typeof d === 'string' && d.trim()) return Date.parse(d);
  return NaN;
}

/**
 * Deduplicate Prompt 10.1 events (xử lý sự kiện lặp), ignore PLATFORM_BILLING,
 * and reconstruct net purchase state per order (xử lý đến chậm, COD, nhiều lần thanh toán, hủy/hoàn).
 */
export function reconstructCustomerOrdersFromEvents(
  events: StandardizedTransactionEvent[],
  opts?: { stopOnPartialPayment?: boolean },
): {
  orders: ReconstructedOrderPurchaseState[];
  ignoredPlatformBillingCount: number;
  duplicateEventsSkippedCount: number;
} {
  const seenKeys = new Set<string>();
  let ignoredPlatformBillingCount = 0;
  let duplicateEventsSkippedCount = 0;

  const grouped = new Map<string, StandardizedTransactionEvent[]>();

  for (const ev of events ?? []) {
    if (ev.idempotencyKey) {
      if (seenKeys.has(ev.idempotencyKey)) {
        duplicateEventsSkippedCount += 1;
        continue;
      }
      seenKeys.add(ev.idempotencyKey);
    }

    if (ev.domain !== 'CUSTOMER_COMMERCE' || ev.isCustomerTransaction !== true) {
      ignoredPlatformBillingCount += 1;
      continue;
    }

    const key = `${ev.sourceModel}:${ev.entityId}`;
    const list = grouped.get(key) ?? [];
    list.push(ev);
    grouped.set(key, list);
  }

  const stopOnPartial = opts?.stopOnPartialPayment !== false;
  const orders: ReconstructedOrderPurchaseState[] = [];

  for (const [key, group] of grouped.entries()) {
    const orderRank = (t: string) =>
      t === 'ORDER_CREATED'
        ? 0
        : t === 'PAYMENT_PARTIAL'
          ? 1
          : t === 'PAYMENT_FULL'
            ? 2
            : t === 'ORDER_COMPLETED'
              ? 3
              : 4;
    const sorted = [...group].sort((a, b) => {
      // ORDER_CREATED always establishes the baseline even when bank/manual payments are backdated
      if (a.eventType === 'ORDER_CREATED' && b.eventType !== 'ORDER_CREATED') return -1;
      if (b.eventType === 'ORDER_CREATED' && a.eventType !== 'ORDER_CREATED') return 1;
      const ta = toMs(a.occurredAt);
      const tb = toMs(b.occurredAt);
      if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
      return orderRank(a.eventType) - orderRank(b.eventType);
    });

    const first = sorted[0]!;
    const last = sorted[sorted.length - 1]!;
    const hasCancelled = sorted.some((e) => e.eventType === 'ORDER_CANCELLED');
    const hasCompleted = sorted.some((e) => e.eventType === 'ORDER_COMPLETED');
    const hasRefund = sorted.some((e) => e.eventType === 'PAYMENT_REFUNDED');
    const isCod = sorted.some((e) => e.isCod);
    const codCollected = sorted.some((e) => e.codCollected === true) && last.netPaidAfter > 0;
    const isFullyRefunded = hasRefund && last.netPaidAfter <= 0;
    const items = last.items?.length ? last.items : (first.items ?? []);

    // Collect all qualifying purchase events on the order (supports partial pre-quote + full post-quote)
    const qualifyingList = sorted.filter((ev) => {
      if (ev.eventType === 'PAYMENT_FULL') return true;
      if (ev.eventType === 'PAYMENT_PARTIAL') return stopOnPartial && ev.netPaidAfter > 0;
      if (ev.eventType === 'ORDER_COMPLETED') {
        if (ev.isCod && ev.netPaidAfter <= 0 && ev.orderTotal > 0) return false;
        return ev.netPaidAfter > 0 || ev.orderTotal === 0;
      }
      return false;
    });
    const qualifyingEv = qualifyingList[qualifyingList.length - 1] ?? null;

    let qualifies = false;
    let disqualifyReason: ReconstructedOrderPurchaseState['disqualifyReason'] = null;

    if (hasCancelled) {
      disqualifyReason = 'CANCELLED';
    } else if (isFullyRefunded) {
      disqualifyReason = 'FULLY_REFUNDED';
    } else if (isCod && last.netPaidAfter <= 0 && !qualifyingEv) {
      disqualifyReason = 'COD_UNCOLLECTED';
    } else if (!qualifyingEv) {
      disqualifyReason = 'UNPAID';
    } else if (last.netPaidAfter <= 0 && last.orderTotal > 0) {
      disqualifyReason = isCod ? 'COD_UNCOLLECTED' : 'UNPAID';
    } else {
      qualifies = true;
    }

    orders.push({
      key,
      sourceModel: first.sourceModel,
      entityId: first.entityId,
      entityCode: first.entityCode ?? last.entityCode ?? null,
      customerId: first.customerId ?? sorted.find((e) => e.customerId)?.customerId ?? null,
      leadId: first.leadId ?? sorted.find((e) => e.leadId)?.leadId ?? null,
      isCod,
      codCollected,
      netPaidAfter: last.netPaidAfter,
      orderTotal: last.orderTotal,
      isCancelled: hasCancelled,
      isFullyRefunded,
      isCompleted: hasCompleted,
      qualifiesAsPurchase: qualifies,
      disqualifyReason,
      qualifyingEventKey: qualifies ? (qualifyingEv?.idempotencyKey ?? null) : null,
      qualifyingEventType: qualifies ? (qualifyingEv?.eventType ?? null) : null,
      qualifyingOccurredAt: qualifies ? (qualifyingEv?.occurredAt ?? null) : null,
      qualifyingEvents: qualifies
        ? qualifyingList.map((e) => ({
            idempotencyKey: e.idempotencyKey,
            eventType: e.eventType,
            occurredAt: e.occurredAt,
          }))
        : [],
      items,
      productRefsNormalized: extractNormalizedProductRefsFromItems(items),
    });
  }

  return {
    orders,
    ignoredPlatformBillingCount,
    duplicateEventsSkippedCount,
  };
}

/**
 * Evaluate whether a specific quote follow-up opportunity should STOP based on Prompt 10.1 events.
 */
export function evaluateTransactionPurchaseStop(input: {
  target: OpportunityTargetContext;
  events: StandardizedTransactionEvent[];
  now?: string | Date;
}): TransactionPurchaseStopDecision {
  const evalNowIso =
    input.now instanceof Date
      ? input.now.toISOString()
      : input.now
        ? new Date(input.now).toISOString()
        : new Date().toISOString();

  const scope = input.target.purchaseStopScope ?? 'MATCHING_PRODUCT_OR_UNKNOWN';
  const quotedMs = toMs(input.target.quotedAt);

  const { orders, ignoredPlatformBillingCount, duplicateEventsSkippedCount } =
    reconstructCustomerOrdersFromEvents(input.events, {
      stopOnPartialPayment: input.target.stopOnPartialPayment,
    });

  const skippedOrders: Array<{ entityId: string; reasonCode: string }> = [];
  let sawCodUncollected = false;
  let sawCancelledOrRefunded = false;
  let sawPreQuote = false;
  let sawDifferentProduct = false;
  let sawDifferentOpportunity = false;

  for (const ord of orders) {
    if (input.target.customerId && ord.customerId && ord.customerId !== input.target.customerId) {
      skippedOrders.push({ entityId: ord.entityId, reasonCode: 'DIFFERENT_CUSTOMER' });
      continue;
    }

    if (!ord.qualifiesAsPurchase) {
      if (ord.disqualifyReason === 'COD_UNCOLLECTED') sawCodUncollected = true;
      if (ord.disqualifyReason === 'CANCELLED' || ord.disqualifyReason === 'FULLY_REFUNDED') {
        sawCancelledOrRefunded = true;
      }
      skippedOrders.push({
        entityId: ord.entityId,
        reasonCode: ord.disqualifyReason ?? 'UNPAID',
      });
      continue;
    }

    // Timing check: late-arriving payment with occurredAt >= quotedAt STOPS; pre-quote payment does NOT stop
    const matchingEv =
      ord.qualifyingEvents.find((qe) => {
        const ms = toMs(qe.occurredAt);
        return !Number.isFinite(quotedMs) || !Number.isFinite(ms) || ms >= quotedMs;
      }) ?? null;
    if (!matchingEv) {
      sawPreQuote = true;
      skippedOrders.push({ entityId: ord.entityId, reasonCode: 'PRE_QUOTE_TRANSACTION' });
      continue;
    }

    // Scoped opportunity check: different leadId means separate opportunity
    if (
      scope !== 'ANY_PURCHASE_AFTER_QUOTE' &&
      input.target.leadId &&
      ord.leadId &&
      ord.leadId !== input.target.leadId
    ) {
      sawDifferentOpportunity = true;
      skippedOrders.push({ entityId: ord.entityId, reasonCode: 'DIFFERENT_OPPORTUNITY' });
      continue;
    }

    // Scoped product check: do not stop follow-up for unrelated products
    if (scope !== 'ANY_PURCHASE_AFTER_QUOTE') {
      const prodMatch = doesOrderItemsMatchTargetProduct(input.target.productRef, ord.items);
      if (!prodMatch.matched) {
        sawDifferentProduct = true;
        skippedOrders.push({ entityId: ord.entityId, reasonCode: prodMatch.reason });
        continue;
      }
    }

    const matchedNames = ord.items.map((i) => i.name).filter(Boolean);
    const label = ord.entityCode || ord.entityId;
    const prodSuffix = matchedNames.length ? ` (${matchedNames.join(', ')})` : '';
    const cancellationReasonVi = `Dừng thúc chốt theo sự kiện ${matchingEv.eventType} của đơn ${label}${prodSuffix}; thu ròng ${ord.netPaidAfter}đ.`;

    return {
      shouldStop: true,
      stopReason: 'CUSTOMER_PURCHASED',
      decisionCode: 'MATCHED_CUSTOMER_COMMERCE_PURCHASE',
      cancellationReasonVi,
      matchedOrderId: ord.entityId,
      matchedEntityCode: ord.entityCode,
      matchedSourceModel: ord.sourceModel,
      matchedEventIdempotencyKey: matchingEv.idempotencyKey,
      matchedEventType: matchingEv.eventType,
      matchedOccurredAt: matchingEv.occurredAt,
      matchedProductRefs: ord.productRefsNormalized,
      ignoredPlatformBillingCount,
      duplicateEventsSkippedCount,
      skippedOrders,
      evaluatedAt: evalNowIso,
    };
  }

  let fallbackCode: TransactionStopDecisionCode = 'NO_QUALIFYING_PURCHASE';
  if (sawDifferentProduct) fallbackCode = 'DIFFERENT_PRODUCT';
  else if (sawDifferentOpportunity) fallbackCode = 'DIFFERENT_OPPORTUNITY';
  else if (sawPreQuote) fallbackCode = 'PRE_QUOTE_TRANSACTION';
  else if (sawCancelledOrRefunded) fallbackCode = 'CANCELLED_OR_REFUNDED';
  else if (sawCodUncollected) fallbackCode = 'COD_UNCOLLECTED';
  else if (orders.length === 0 && ignoredPlatformBillingCount > 0) {
    fallbackCode = 'IGNORED_PLATFORM_BILLING';
  }

  return {
    shouldStop: false,
    stopReason: null,
    decisionCode: fallbackCode,
    cancellationReasonVi: null,
    matchedOrderId: null,
    matchedEntityCode: null,
    matchedSourceModel: null,
    matchedEventIdempotencyKey: null,
    matchedEventType: null,
    matchedOccurredAt: null,
    matchedProductRefs: [],
    ignoredPlatformBillingCount,
    duplicateEventsSkippedCount,
    skippedOrders,
    evaluatedAt: evalNowIso,
  };
}
