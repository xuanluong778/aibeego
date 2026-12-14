import { Prisma, type PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { currentBillingMonth, planDefinition } from '@marketingspa/shared';
import {
  activeGiftItems,
  giftsInstalled,
  organizationGiftRows,
  type GiftDb,
} from './gift-entitlements';

type Wallet = {
  id: string;
  organizationId: string;
  balance: Prisma.Decimal;
  reservedBalance: Prisma.Decimal;
  lifetimeEarned: Prisma.Decimal;
  lifetimeUsed: Prisma.Decimal;
  planBalance: Prisma.Decimal;
  planPeriodKey: string | null;
};
export type GiftCreditAllocation = { bucketId: string; amount: number };
type Bucket = {
  id: string;
  grant_id: string;
  item_index: number;
  amount: Prisma.Decimal;
  remaining: Prisma.Decimal;
  starts_at: Date;
  ends_at: Date;
  credited_at: Date | null;
  closed_at: Date | null;
  revoked_at: Date | null;
};
const cents = (n: number) => Math.round(n * 100) / 100;

/** Called under the existing wallet lock. Paid credits are never a substitute for expired gift credit. */
export async function syncGiftCreditWallet(
  db: GiftDb,
  wallet: Wallet,
  now = new Date(),
): Promise<Wallet & { giftBalance: number }> {
  if (!(await giftsInstalled(db))) return { ...wallet, giftBalance: 0 };
  const rows = await organizationGiftRows(db, wallet.organizationId),
    products = activeGiftItems(rows, now).filter(
      (i) => ['plan', 'time'].includes(i.kind) && i.monthlyCredits > 0,
    );
  const strongest = products.sort(
    (a, b) => b.monthlyCredits - a.monthlyCredits || a.grantId.localeCompare(b.grantId),
  )[0];
  if (strongest) {
    const paid = await db.subscription.findFirst({
      where: { organizationId: wallet.organizationId, currentPeriodStart: { lte: now } },
      include: { plan: true },
      orderBy: { currentPeriodEnd: 'desc' },
    });
    const paidDefinition =
      paid?.status === 'ACTIVE' && paid.currentPeriodEnd > now
        ? planDefinition(paid.plan.code)
        : null;
    const initial = paidDefinition ? paid!.currentPeriodStart : new Date(strongest.startsAt);
    await db.$executeRaw`INSERT INTO organization_gift_credit_anchors(organization_id,starts_at) VALUES (${wallet.organizationId},${initial}) ON CONFLICT(organization_id) DO NOTHING`;
    const anchors = await db.$queryRaw<
      { starts_at: Date }[]
    >`SELECT starts_at FROM organization_gift_credit_anchors WHERE organization_id=${wallet.organizationId}`;
    const period = currentBillingMonth(anchors[0]!.starts_at, now),
      key = period.start.toISOString();
    await db.$executeRaw`INSERT INTO organization_gift_credit_periods(organization_id,period_key,issued) VALUES (${wallet.organizationId},${key},0) ON CONFLICT DO NOTHING`;
    const periods = await db.$queryRaw<
      { issued: number }[]
    >`SELECT issued FROM organization_gift_credit_periods WHERE organization_id=${wallet.organizationId} AND period_key=${key} FOR UPDATE`;
    const issued = Number(periods[0]!.issued),
      delta = Math.max(
        0,
        strongest.monthlyCredits - (paidDefinition?.monthlyCredits ?? 0) - issued,
      );
    if (delta) {
      const endsAt = new Date(Math.min(new Date(strongest.endsAt).getTime(), period.end.getTime()));
      await db.$executeRaw`INSERT INTO organization_gift_credit_buckets(id,organization_id,grant_id,item_index,period_key,amount,remaining,starts_at,ends_at)
        VALUES (${randomUUID()},${wallet.organizationId},${strongest.grantId},${strongest.itemIndex},${key + ':' + issued},${delta},${delta},${now},${endsAt})`;
      await db.$executeRaw`UPDATE organization_gift_credit_periods SET issued=issued+${delta} WHERE organization_id=${wallet.organizationId} AND period_key=${key}`;
    }
  }
  const buckets = await db.$queryRaw<
    Bucket[]
  >`SELECT b.*,g.revoked_at FROM organization_gift_credit_buckets b JOIN organization_gift_grants g ON g.id=b.grant_id AND g.organization_id=b.organization_id
    WHERE b.organization_id=${wallet.organizationId} AND b.closed_at IS NULL ORDER BY b.ends_at,b.id FOR UPDATE OF b`;
  let current = wallet,
    giftBalance = 0;
  for (const b of buckets) {
    if (b.revoked_at || b.ends_at <= now) {
      const expired = b.credited_at ? Number(b.remaining) : 0;
      if (expired > Number(current.balance) + 0.001) throw new Error('GIFT_CREDIT_BALANCE_INVALID');
      if (expired) {
        current = await db.creditWallet.update({
          where: { id: current.id },
          data: { balance: { decrement: expired } },
        });
        await db.creditTransaction.create({
          data: {
            organizationId: wallet.organizationId,
            walletId: wallet.id,
            type: 'ADMIN_ADJUST',
            amount: expired,
            balanceAfter: current.balance,
            reservedAfter: current.reservedBalance,
            idempotencyKey: 'gift-expire:' + b.id,
            referenceId: b.grant_id,
            source: 'ADMIN_GIFT_EXPIRY',
            reason: b.revoked_at ? 'Thu hồi credit quà chưa dùng' : 'Credit quà hết hạn',
            metadata: { delta: -expired, bucketId: b.id },
          },
        });
      }
      await db.$executeRaw`UPDATE organization_gift_credit_buckets SET remaining=0,closed_at=${now} WHERE id=${b.id}`;
      continue;
    }
    if (b.starts_at > now) continue;
    if (!b.credited_at) {
      current = await db.creditWallet.update({
        where: { id: current.id },
        data: {
          balance: { increment: Number(b.amount) },
          lifetimeEarned: { increment: Number(b.amount) },
        },
      });
      await db.creditTransaction.create({
        data: {
          organizationId: wallet.organizationId,
          walletId: wallet.id,
          type: 'GRANT',
          amount: b.amount,
          balanceAfter: current.balance,
          reservedAfter: current.reservedBalance,
          idempotencyKey: 'gift-credit:' + b.id,
          referenceId: b.grant_id,
          source: 'ADMIN_GIFT',
          reason: 'AI Credit từ quà tặng',
          metadata: { bucketId: b.id, itemIndex: b.item_index, expiresAt: b.ends_at.toISOString() },
        },
      });
      await db.$executeRaw`UPDATE organization_gift_credit_buckets SET credited_at=${now} WHERE id=${b.id}`;
    }
    giftBalance += Number(b.remaining);
  }
  return { ...current, giftBalance: cents(giftBalance) };
}
export async function takeGiftCredits(
  db: GiftDb,
  organizationId: string,
  amount: number,
  now = new Date(),
): Promise<GiftCreditAllocation[]> {
  if (!(await giftsInstalled(db))) return [];
  const rows = await db.$queryRaw<
    Bucket[]
  >`SELECT b.* FROM organization_gift_credit_buckets b JOIN organization_gift_grants g ON g.id=b.grant_id AND g.organization_id=b.organization_id
    WHERE b.organization_id=${organizationId} AND b.closed_at IS NULL AND b.credited_at IS NOT NULL AND b.starts_at<=${now} AND b.ends_at>${now} AND g.revoked_at IS NULL AND b.remaining>0
    ORDER BY b.ends_at,b.id FOR UPDATE OF b`;
  let remaining = amount;
  const allocations: GiftCreditAllocation[] = [];
  for (const row of rows) {
    if (remaining <= 0) break;
    const take = cents(Math.min(remaining, Number(row.remaining)));
    if (!take) continue;
    await db.$executeRaw`UPDATE organization_gift_credit_buckets SET remaining=remaining-${take} WHERE id=${row.id}`;
    allocations.push({ bucketId: row.id, amount: take });
    remaining = cents(remaining - take);
  }
  return allocations;
}
export async function returnGiftCredits(
  db: GiftDb,
  organizationId: string,
  allocations: GiftCreditAllocation[],
  now = new Date(),
): Promise<number> {
  if (!allocations.length) return 0;
  let refunded = 0;
  for (const a of allocations) {
    if (!a || typeof a.bucketId !== 'string' || !Number.isFinite(a.amount) || a.amount <= 0)
      throw new Error('INVALID_GIFT_CREDIT_ALLOCATION');
    const changed =
      await db.$executeRaw`UPDATE organization_gift_credit_buckets b SET remaining=remaining+${a.amount}
      FROM organization_gift_grants g WHERE b.id=${a.bucketId} AND b.organization_id=${organizationId} AND g.id=b.grant_id AND g.organization_id=b.organization_id
      AND b.closed_at IS NULL AND b.starts_at<=${now} AND b.ends_at>${now} AND g.revoked_at IS NULL AND b.remaining+${a.amount}<=b.amount`;
    if (changed) refunded += a.amount;
  }
  return cents(refunded);
}
