import { Prisma, type PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  PLAN_DEFINITIONS,
  WORK_COLLABORATION_POLICY,
  expandedGiftFeatures,
  type PlanDefinition,
  type GiftResolvedItem,
  type PlanTier,
} from '@marketingspa/shared';

export type GiftDb = PrismaClient | Prisma.TransactionClient;
export type GiftGrantRow = {
  id: string;
  organization_id: string;
  actor_user_id: string;
  items: GiftResolvedItem[];
  draft: unknown;
  reason: string;
  note: string | null;
  created_at: Date;
  revoked_at: Date | null;
  revoked_by_user_id: string | null;
  revoke_reason: string | null;
  idempotency_key: string;
  request_hash: string;
};
export type ActiveGiftItem = GiftResolvedItem & { grantId: string; itemIndex: number };
export async function giftsInstalled(db: GiftDb): Promise<boolean> {
  if (process.env.ADMIN_GIFTS_ENABLED === 'false' || typeof db.$queryRaw !== 'function')
    return false;
  const rows = await db.$queryRaw<
    { installed: boolean }[]
  >`SELECT to_regclass('public.organization_gift_grants') IS NOT NULL AS installed`;
  return Boolean(rows[0]?.installed);
}
export async function organizationGiftRows(
  db: GiftDb,
  organizationId: string,
): Promise<GiftGrantRow[]> {
  if (!(await giftsInstalled(db))) return [];
  return db.$queryRaw<
    GiftGrantRow[]
  >`SELECT * FROM organization_gift_grants WHERE organization_id=${organizationId} ORDER BY created_at,id`;
}
export function activeGiftItems(rows: GiftGrantRow[], now = new Date()): ActiveGiftItem[] {
  return rows
    .filter((r) => !r.revoked_at)
    .flatMap((r) => (r.items ?? []).map((i, index) => ({ ...i, grantId: r.id, itemIndex: index })))
    .filter((i) => new Date(i.startsAt) <= now && new Date(i.endsAt) > now);
}
export async function lockGiftOrganization(db: GiftDb, organizationId: string) {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`gift-entitlements:${organizationId}`}))`;
}
export async function effectiveOrganizationGifts<
  T extends {
    id: string;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    plan: { code: string };
  },
>(
  db: GiftDb,
  organizationId: string,
  subscription: T | null,
  definition: PlanDefinition | null,
  now = new Date(),
  rowsOverride?: GiftGrantRow[],
) {
  const rows = rowsOverride ?? (await organizationGiftRows(db, organizationId)),
    items = activeGiftItems(rows, now);
  const baseLegacy =
    Boolean(subscription && !definition) ||
    items.some((i) => i.kind === 'time' && i.legacyUnlimited);
  const baseFeatures = definition
    ? expandedGiftFeatures(definition.features)
    : baseLegacy
      ? expandedGiftFeatures(PLAN_DEFINITIONS.VIP.features)
      : [];
  const products = items.filter((i) => ['plan', 'time', 'feature'].includes(i.kind));
  const tier: PlanTier =
    ([definition?.tier, ...products.map((i) => i.tier)].filter(Boolean) as PlanTier[]).sort(
      (a, b) => ['BASIC', 'PRO', 'VIP'].indexOf(b) - ['BASIC', 'PRO', 'VIP'].indexOf(a),
    )[0] ?? 'BASIC';
  const workBase = definition
    ? WORK_COLLABORATION_POLICY.members[definition.tier]
    : baseLegacy
      ? null
      : 0;
  const seoBase = definition
    ? { BASIC: 30, PRO: 120, VIP: 500 }[definition.tier]
    : baseLegacy
      ? 120
      : 0;
  const limits: Record<string, number> = {
    ...Object.fromEntries(Object.keys(PLAN_DEFINITIONS.BASIC.limits).map((k) => [k, 0])),
    ...definition?.limits,
    seo_articles: seoBase,
    workMembers: workBase ?? 0,
  };
  const features = new Set(baseFeatures);
  let monthlyCredits = definition?.monthlyCredits ?? 0;
  for (const i of products) {
    for (const f of i.features) features.add(f);
    for (const [k, v] of Object.entries(i.limits)) limits[k] = Math.max(limits[k] ?? 0, v);
    monthlyCredits = Math.max(monthlyCredits, i.monthlyCredits);
  }
  const recurring: Record<string, number> = {};
  for (const i of items.filter((i) => i.kind === 'limit' && i.period === 'recurring')) {
    recurring[i.resource!] = (recurring[i.resource!] ?? 0) + i.quantity!;
    limits[i.resource!] = (limits[i.resource!] ?? 0) + i.quantity!;
  }
  let effectiveDefinition = definition,
    effectiveSubscription = subscription;
  if (!baseLegacy && products.length) {
    effectiveDefinition = {
      ...PLAN_DEFINITIONS[tier],
      tier,
      name: products.some((i) => i.kind === 'plan')
        ? `Quà tặng ${PLAN_DEFINITIONS[tier].name}`
        : (definition?.name ?? 'Quà tặng tính năng'),
      features: [...features].sort(),
      limits: limits as PlanDefinition['limits'],
      monthlyCredits,
    };
  }
  if (!subscription && products.length) {
    const first = rows[0]?.created_at ?? now,
      ends = new Date(Math.max(...products.map((i) => new Date(i.endsAt).getTime())));
    effectiveSubscription = {
      id: `gift:${organizationId}`,
      organizationId,
      planId: 'gift',
      status: 'ACTIVE',
      currentPeriodStart: new Date(first),
      currentPeriodEnd: ends,
      trialStartedAt: null,
      trialEndsAt: null,
      cancelledAt: null,
      createdAt: first,
      updatedAt: now,
      plan: {
        id: 'gift',
        code: baseLegacy ? 'msp-gift-legacy' : 'gift-access',
        name: effectiveDefinition?.name ?? 'Quà gia hạn gói legacy',
        durationMonths: 0,
        creditsIncluded: monthlyCredits,
        features: [...features],
        isActive: true,
        priceMonthly: 0,
        priceVnd: 0,
        highlightLabel: null,
        savingsAmount: 0,
        sortOrder: 0,
        createdAt: first,
      },
    } as unknown as T;
  }
  if (!products.length && definition && items.some((i) => i.kind === 'limit'))
    effectiveDefinition = { ...definition, limits: limits as PlanDefinition['limits'] };
  return {
    subscription: effectiveSubscription,
    definition: effectiveDefinition,
    baseSubscription: subscription,
    baseDefinition: definition,
    items,
    hasProductGift: products.length > 0,
    hasProductGiftHistory: rows.some((r) =>
      r.items.some((i) => ['plan', 'time', 'feature'].includes(i.kind)),
    ),
    giftOnly: !subscription && products.length > 0,
    baseLegacy,
    features: [...features].sort(),
    limits,
    recurring,
    workMembers: workBase === null ? null : limits.workMembers!,
    seoLimit: limits.seo_articles!,
    monthlyCredits,
  };
}

/** A single-use quota is a pool across cycles, not an extra allowance every month. */
export async function giftUsageBudget(
  db: GiftDb,
  organizationId: string,
  resource: string,
  periodKey: string,
  baseLimit: number,
  items: ActiveGiftItem[],
  used: number,
) {
  if (!(await giftsInstalled(db)))
    return {
      limit: baseLimit,
      remaining: Math.max(0, baseLimit - used),
      baseAvailable: Math.max(0, baseLimit - used),
      pools: [] as { item: ActiveGiftItem; remaining: number }[],
    };
  const allocation = await db.$queryRaw<
    { grant_id: string; item_index: number; total: bigint; in_period: bigint }[]
  >`
    SELECT grant_id,item_index,SUM(amount)::bigint AS total,
    SUM(CASE WHEN period_key=${periodKey} THEN amount ELSE 0 END)::bigint AS in_period
    FROM organization_gift_usage WHERE organization_id=${organizationId} AND resource=${resource} GROUP BY grant_id,item_index`;
  const spentThisPeriod = allocation.reduce((s, a) => s + Number(a.in_period), 0),
    baseAvailable = Math.max(0, baseLimit - (used - spentThisPeriod));
  const pools = items
    .filter((i) => i.kind === 'limit' && i.resource === resource && i.period === 'once')
    .sort((a, b) => a.endsAt.localeCompare(b.endsAt) || a.grantId.localeCompare(b.grantId))
    .map((item) => ({
      item,
      remaining: Math.max(
        0,
        item.quantity! -
          Number(
            allocation.find((a) => a.grant_id === item.grantId && a.item_index === item.itemIndex)
              ?.total ?? 0,
          ),
      ),
    }));
  const remaining = baseAvailable + pools.reduce((s, p) => s + p.remaining, 0);
  return {
    limit: baseLimit + spentThisPeriod + pools.reduce((s, p) => s + p.remaining, 0),
    remaining,
    baseAvailable,
    pools,
  };
}
export async function allocateGiftQuota(
  db: GiftDb,
  organizationId: string,
  resource: string,
  referenceId: string,
  periodKey: string,
  amount: number,
  budget: Awaited<ReturnType<typeof giftUsageBudget>>,
) {
  let needed = Math.max(0, amount - budget.baseAvailable);
  if (amount > budget.remaining) throw new Error('GIFT_QUOTA_EXCEEDED');
  for (const p of budget.pools) {
    if (!needed) break;
    const take = Math.min(needed, p.remaining);
    if (!take) continue;
    await db.$executeRaw`INSERT INTO organization_gift_usage(id,organization_id,grant_id,item_index,resource,reference_id,period_key,amount)
      VALUES (${randomUUID()},${organizationId},${p.item.grantId},${p.item.itemIndex},${resource},${referenceId},${periodKey},${take})`;
    needed -= take;
    p.remaining -= take;
  }
  budget.baseAvailable = Math.max(0, budget.baseAvailable - amount);
  budget.remaining -= amount;
}
export async function releaseGiftQuota(
  db: GiftDb,
  organizationId: string,
  resource: string,
  referenceIds: string[],
) {
  if (!referenceIds.length || !(await giftsInstalled(db))) return;
  await db.$executeRaw`DELETE FROM organization_gift_usage WHERE organization_id=${organizationId} AND resource=${resource} AND reference_id IN (${Prisma.join(referenceIds)})`;
}
