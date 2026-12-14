import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  CreditLedger,
  giftsInstalled,
  organizationGiftRows,
  organizationPlan,
  effectiveOrganizationGifts,
  lockGiftOrganization,
  type GiftDb,
  type GiftGrantRow,
} from '@marketingspa/database';
import {
  GIFT_CATALOG_VERSION,
  GIFT_FEATURE_LABELS,
  GIFT_RESOURCE_LABELS,
  GIFT_METERED_RESOURCES,
  GIFT_RESOURCE_FEATURE,
  PLAN_DEFINITIONS,
  expandedGiftFeatures,
  giftPlanSnapshot,
  giftFeatureProfile,
  parseGiftDraft,
  resolveGiftItems,
  planDefinition,
  type GiftDraft,
  type GiftResolvedItem,
} from '@marketingspa/shared';

type PreviewRow = {
  id: string;
  actor_user_id: string;
  organization_id: string;
  draft: GiftDraft;
  items: GiftResolvedItem[];
  baseline_hash: string;
  request_hash: string;
  expires_at: Date;
};
const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const object = (v: unknown) => {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw new BadRequestException('Dữ liệu không hợp lệ.');
  return v as Record<string, unknown>;
};
const command = (v: unknown, keys: string[]) => {
  const o = object(v);
  if (Object.keys(o).some((k) => !keys.includes(k)))
    throw new BadRequestException('Có trường không được hỗ trợ.');
  return o;
};

@Injectable()
export class AdminGiftsService {
  protected clock = () => new Date();
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
  ) {}
  private assertAdmin(actor: AuthUser) {
    if (
      actor.role !== 'SUPER_ADMIN' &&
      (actor as AuthUser & { platformRole?: string }).platformRole !== 'SUPER_ADMIN'
    )
      throw new ForbiddenException('Chỉ quản trị viên nền tảng được cấp hoặc thu hồi quà.');
  }
  private async organization(organizationId: string, db: GiftDb = this.db) {
    if (!(await giftsInstalled(db)))
      throw new ServiceUnavailableException('Tính năng quà tặng đang chờ cập nhật dữ liệu.');
    const org = await db.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, isActive: true },
    });
    if (!org) throw new NotFoundException('Không tìm thấy tổ chức.');
    if (!org.isActive) throw new BadRequestException('Tổ chức đang bị khóa. Không thể cấp quà.');
    return org;
  }
  private async state(organizationId: string, db: GiftDb = this.db, now = this.clock()) {
    const effective = await organizationPlan(db, organizationId, now),
      rows = await organizationGiftRows(db, organizationId);
    const last =
      effective.baseSubscription ??
      (await db.subscription.findFirst({
        where: { organizationId, status: { not: 'CANCELLED' }, currentPeriodStart: { lte: now } },
        include: { plan: true },
        orderBy: { currentPeriodEnd: 'desc' },
      }));
    const full = effective.items.filter((i) => i.kind === 'plan' || i.kind === 'time');
    const historical =
      !effective.baseSubscription && !full.length && last ? planDefinition(last.plan.code) : null;
    const legacy =
      effective.baseLegacy ||
      Boolean(!effective.baseSubscription && !full.length && last && !historical);
    const definition = historical ?? effective.definition;
    const features = historical
      ? expandedGiftFeatures(historical.features)
      : legacy
        ? expandedGiftFeatures(PLAN_DEFINITIONS.VIP.features)
        : effective.features;
    const ends = [last?.currentPeriodEnd, ...full.map((i) => new Date(i.endsAt))].filter(
      (d): d is Date => Boolean(d),
    );
    const currentEnd = ends.length ? new Date(Math.max(...ends.map((d) => d.getTime()))) : null;
    const queued = rows
      .filter((g) => !g.revoked_at)
      .flatMap((g) => g.items)
      .filter((i) => (i.kind === 'plan' || i.kind === 'time') && new Date(i.endsAt) > now);
    const tail = new Date(
      Math.max(
        now.getTime(),
        currentEnd?.getTime() ?? 0,
        ...queued.map((i) => new Date(i.endsAt).getTime()),
      ),
    );
    const wallet = await db.creditWallet.findUnique({ where: { organizationId } });
    const fingerprint = hash({
      last: last
        ? {
            id: last.id,
            code: last.plan.code,
            status: last.status,
            start: last.currentPeriodStart,
            end: last.currentPeriodEnd,
          }
        : null,
      rows: rows.map((g) => ({ id: g.id, revoked: g.revoked_at, items: g.items })),
      active: effective.items.map((i) => [i.grantId, i.itemIndex]),
      wallet: wallet
        ? {
            balance: String(wallet.balance),
            reserved: String(wallet.reservedBalance),
            period: wallet.planPeriodKey,
          }
        : null,
    });
    return {
      effective,
      rows,
      last,
      definition,
      currentEnd,
      tail,
      legacy,
      features,
      wallet,
      fingerprint,
      context: {
        endsAt: currentEnd,
        features,
        limits: historical ? giftPlanSnapshot(historical.tier).limits : effective.limits,
        monthlyCredits: historical?.monthlyCredits ?? effective.monthlyCredits,
        active: Boolean(effective.subscription),
        tier: definition?.tier,
        legacyUnlimited: legacy,
      },
    };
  }
  private present(g: GiftGrantRow, now = this.clock()) {
    const active = g.items.some((i) => new Date(i.startsAt) <= now && new Date(i.endsAt) > now),
      future = g.items.some((i) => new Date(i.startsAt) > now);
    return {
      id: g.id,
      organizationId: g.organization_id,
      createdAt: g.created_at,
      createdBy: g.actor_user_id,
      reason: g.reason,
      note: g.note,
      items: g.items,
      status: g.revoked_at ? 'REVOKED' : active ? 'ACTIVE' : future ? 'SCHEDULED' : 'EXPIRED',
      revokedAt: g.revoked_at,
      revokedBy: g.revoked_by_user_id,
      revokeReason: g.revoke_reason,
    };
  }
  private summary(s: Awaited<ReturnType<AdminGiftsService['state']>>) {
    return {
      planName: s.effective.subscription?.plan.name ?? s.last?.plan.name ?? 'Chưa có gói',
      tier: s.effective.definition?.tier ?? (s.effective.baseLegacy ? 'LEGACY' : null),
      active: Boolean(s.effective.subscription),
      currentEndsAt: s.currentEnd?.toISOString() ?? null,
      scheduledEndsAt: s.tail.toISOString(),
      legacy: s.legacy,
      features: s.effective.features,
      limits: s.effective.baseLegacy ? null : s.effective.limits,
      monthlyCredits: s.effective.monthlyCredits,
      creditBalance: Number(s.wallet?.balance ?? 0),
      seoLimit: s.effective.seoLimit,
      workMembers: s.effective.workMembers,
      projectsLimited: false,
    };
  }
  async bootstrap(actor: AuthUser, organizationId: string) {
    this.assertAdmin(actor);
    const org = await this.organization(organizationId);
    await new CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
    const s = await this.state(organizationId);
    const credits = await this.db.$queryRaw<
      { grant_id: string; remaining: unknown }[]
    >`SELECT grant_id,SUM(remaining) AS remaining FROM organization_gift_credit_buckets WHERE organization_id=${organizationId} AND closed_at IS NULL GROUP BY grant_id`;
    return {
      organization: org,
      current: this.summary(s),
      catalog: {
        version: GIFT_CATALOG_VERSION,
        plans: Object.entries(PLAN_DEFINITIONS).map(([tier, p]) => ({
          tier,
          name: p.name,
          ...giftPlanSnapshot(tier as 'BASIC' | 'PRO' | 'VIP'),
        })),
        features: Object.entries(GIFT_FEATURE_LABELS).map(([code, label]) => ({
          code,
          label,
          ...giftFeatureProfile(code),
        })),
        resources: Object.entries(GIFT_RESOURCE_LABELS).map(([code, label]) => ({
          code,
          label,
          metered: GIFT_METERED_RESOURCES.has(code),
          feature: GIFT_RESOURCE_FEATURE[code] ?? null,
        })),
      },
      history: s.rows
        .slice()
        .reverse()
        .map((g) => ({
          ...this.present(g),
          creditRemaining: Number(credits.find((c) => c.grant_id === g.id)?.remaining ?? 0),
        })),
    };
  }
  async preview(actor: AuthUser, organizationId: string, input: unknown) {
    this.assertAdmin(actor);
    await this.organization(organizationId);
    let draft: GiftDraft;
    try {
      draft = parseGiftDraft(input);
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    await new CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
    return this.db.$transaction(
      async (tx) => {
        await lockGiftOrganization(tx, organizationId);
        await this.organization(organizationId, tx);
        const now = this.clock(),
          s = await this.state(organizationId, tx, now);
        const queued = s.rows
          .filter((g) => !g.revoked_at)
          .flatMap((g) => g.items)
          .some((i) => (i.kind === 'plan' || i.kind === 'time') && new Date(i.startsAt) > now);
        if (draft.items.some((i) => i.kind === 'time') && queued)
          throw new BadRequestException(
            'Đã có gói quà chờ sử dụng. Hãy quản lý lịch quà trước khi gia hạn gói hiện tại.',
          );
        let items: GiftResolvedItem[];
        try {
          items = resolveGiftItems(
            draft,
            {
              ...s.context,
              endsAt: draft.items.some((i) => i.kind === 'plan' && i.activation === 'after_current')
                ? s.tail
                : s.context.endsAt,
            },
            now,
          );
        } catch (e) {
          throw new BadRequestException((e as Error).message);
        }
        const warnings: string[] = [];
        for (const item of items) {
          if (item.kind === 'limit') {
            if (s.effective.baseLegacy && item.resource !== 'seo_articles')
              throw new BadRequestException(
                'Gói legacy hiện không áp dụng trần này; không cần tặng thêm hạn mức.',
              );
            const feature = GIFT_RESOURCE_FEATURE[item.resource!];
            const hasFeature =
              s.effective.features.includes(feature ?? '') ||
              items.some(
                (i) =>
                  i.features.includes(feature ?? '') &&
                  i.startsAt <= item.startsAt &&
                  i.endsAt >= item.endsAt,
              );
            const activeEnd = s.effective.baseSubscription?.currentPeriodEnd;
            if (feature && !hasFeature)
              throw new BadRequestException(
                `Cần mở ${GIFT_FEATURE_LABELS[feature] ?? feature} cùng thời gian với hạn mức được tặng.`,
              );
            if (
              feature &&
              hasFeature &&
              activeEnd &&
              new Date(item.endsAt) > activeEnd &&
              !items.some(
                (i) =>
                  i.features.includes(feature) &&
                  i.startsAt <= item.startsAt &&
                  i.endsAt >= item.endsAt,
              )
            )
              warnings.push('Hạn mức bổ sung cần tính năng/gói tương ứng còn hiệu lực để sử dụng.');
          }
          if (item.kind === 'feature' && s.effective.features.includes(item.feature!))
            warnings.push(
              `${GIFT_FEATURE_LABELS[item.feature!]} đã có; quà này giữ quyền trong thời gian tặng, không cộng số lượng tài nguyên.`,
            );
          if (item.kind === 'plan' && item.activation === 'now' && s.effective.baseSubscription)
            warnings.push('Gói đã mua vẫn tiếp tục thời hạn trong lúc trải nghiệm gói quà.');
        }
        const id = randomUUID(),
          expiresAt = new Date(now.getTime() + 5 * 60000),
          requestHash = hash(draft);
        await tx.$executeRaw`INSERT INTO organization_gift_previews(id,organization_id,actor_user_id,draft,items,baseline_hash,request_hash,expires_at,created_at)
        VALUES (${id},${organizationId},${actor.id},${JSON.stringify(draft)}::jsonb,${JSON.stringify(items)}::jsonb,${s.fingerprint},${requestHash},${expiresAt},${now})`;
        const points = [
          now,
          ...items.map((i) => new Date(i.startsAt)),
          ...items.map((i) => new Date(i.endsAt)),
        ].filter((d) => d >= now);
        const moments = [...new Set(points.map((d) => d.toISOString()))].sort();
        const hypothetical: GiftGrantRow = {
          id: 'preview',
          organization_id: organizationId,
          actor_user_id: actor.id,
          items,
          draft,
          reason: draft.reason,
          note: draft.note ?? null,
          created_at: now,
          revoked_at: null,
          revoked_by_user_id: null,
          revoke_reason: null,
          idempotency_key: '',
          request_hash: requestHash,
        };
        const timeline = [];
        for (const at of moments) {
          const when = new Date(at),
            base = await organizationPlan(tx, organizationId, when);
          const after = await effectiveOrganizationGifts(
            tx,
            organizationId,
            base.baseSubscription,
            base.baseDefinition,
            when,
            [...s.rows, hypothetical],
          );
          timeline.push({
            at,
            before: {
              tier: base.definition?.tier ?? null,
              features: base.features,
              limits: base.baseLegacy ? null : base.limits,
              monthlyCredits: base.monthlyCredits,
              seoLimit: base.seoLimit,
              workMembers: base.workMembers,
            },
            after: {
              tier: after.definition?.tier ?? null,
              features: after.features,
              limits: after.baseLegacy ? null : after.limits,
              monthlyCredits: after.monthlyCredits,
              seoLimit: after.seoLimit,
              workMembers: after.workMembers,
            },
          });
        }
        await tx.$executeRaw`DELETE FROM organization_gift_previews WHERE expires_at<${new Date(now.getTime() - 7 * 86400000)}`;
        return {
          previewId: id,
          expiresAt,
          items,
          reason: draft.reason,
          note: draft.note ?? null,
          current: this.summary(s),
          timeline,
          warnings: [...new Set(warnings)],
        };
      },
      { timeout: 20000, maxWait: 10000 },
    );
  }
  async confirm(actor: AuthUser, organizationId: string, input: unknown) {
    this.assertAdmin(actor);
    const body = command(input, ['previewId', 'idempotencyKey']);
    if (
      typeof body.previewId !== 'string' ||
      typeof body.idempotencyKey !== 'string' ||
      !/^[a-zA-Z0-9-]{16,128}$/.test(body.idempotencyKey)
    )
      throw new BadRequestException('Mã xác nhận hoặc mã chống trùng không hợp lệ.');
    await this.organization(organizationId);
    const grant = await this.db.$transaction(
      async (tx) => {
        await lockGiftOrganization(tx, organizationId);
        const existing = await tx.$queryRaw<
          GiftGrantRow[]
        >`SELECT * FROM organization_gift_grants WHERE organization_id=${organizationId} AND actor_user_id=${actor.id} AND idempotency_key=${body.idempotencyKey as string}`;
        if (existing[0]) {
          const original = await tx.$queryRaw<
            { preview_id: string }[]
          >`SELECT preview_id FROM organization_gift_grants WHERE id=${existing[0].id}`;
          if (original[0]!.preview_id !== body.previewId)
            throw new ConflictException('Mã chống trùng đã dùng cho nội dung quà khác.');
          return { gift: this.present(existing[0]), idempotent: true };
        }
        await this.organization(organizationId, tx);
        const previews = await tx.$queryRaw<
          PreviewRow[]
        >`SELECT * FROM organization_gift_previews WHERE id=${body.previewId as string} AND organization_id=${organizationId} AND actor_user_id=${actor.id} FOR UPDATE`;
        const p = previews[0],
          now = this.clock();
        if (!p || p.expires_at <= now)
          throw new ConflictException('Bản xem trước đã hết hạn. Hãy xem lại quà tặng.');
        await tx.$executeRaw`SELECT id FROM credit_wallets WHERE organization_id=${organizationId} FOR UPDATE`;
        const current = await this.state(organizationId, tx, now);
        if (current.fingerprint !== p.baseline_hash)
          throw new ConflictException(
            'Quyền lợi hoặc số dư vừa thay đổi. Hãy xem trước lại để nhận số liệu mới.',
          );
        const already = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM organization_gift_grants WHERE organization_id=${organizationId} AND preview_id=${p.id}`;
        if (already.length) throw new ConflictException('Bản xem trước này đã được cấp quà.');
        const id = randomUUID();
        await tx.$executeRaw`INSERT INTO organization_gift_grants(id,organization_id,actor_user_id,catalog_version,draft,items,reason,note,idempotency_key,request_hash,preview_id,created_at)
        VALUES (${id},${organizationId},${actor.id},${GIFT_CATALOG_VERSION},${JSON.stringify(p.draft)}::jsonb,${JSON.stringify(p.items)}::jsonb,${p.draft.reason},${p.draft.note ?? null},${body.idempotencyKey as string},${p.request_hash},${p.id},${now})`;
        for (const [index, item] of p.items.entries())
          if (item.kind === 'credit')
            await tx.$executeRaw`INSERT INTO organization_gift_credit_buckets(id,organization_id,grant_id,item_index,amount,remaining,starts_at,ends_at)
        VALUES (${randomUUID()},${organizationId},${id},${index},${item.quantity!},${item.quantity!},${new Date(item.startsAt)},${new Date(item.endsAt)})`;
        await this.audit.log(
          {
            organizationId,
            userId: actor.id,
            action: 'PLATFORM_GIFT_GRANTED',
            entityType: 'GIFT_GRANT',
            entityId: id,
            metadata: {
              catalogVersion: GIFT_CATALOG_VERSION,
              reason: p.draft.reason,
              items: p.items,
            } as never,
          },
          tx,
        );
        const rows = await tx.$queryRaw<
          GiftGrantRow[]
        >`SELECT * FROM organization_gift_grants WHERE id=${id}`;
        return { gift: this.present(rows[0]!), idempotent: false };
      },
      { timeout: 20000, maxWait: 10000 },
    );
    const balance = await new CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
    return { ...grant, balance };
  }
  async revoke(actor: AuthUser, organizationId: string, grantId: string, input: unknown) {
    this.assertAdmin(actor);
    const body = command(input, ['reason']);
    if (
      typeof body.reason !== 'string' ||
      body.reason.trim().length < 3 ||
      body.reason.length > 200
    )
      throw new BadRequestException('Nhập lý do thu hồi từ 3 đến 200 ký tự.');
    const reason = body.reason.trim();
    await this.organization(organizationId);
    const result = await this.db.$transaction(async (tx) => {
      await lockGiftOrganization(tx, organizationId);
      const rows = await tx.$queryRaw<
        GiftGrantRow[]
      >`SELECT * FROM organization_gift_grants WHERE id=${grantId} AND organization_id=${organizationId} FOR UPDATE`;
      if (!rows[0]) throw new NotFoundException('Không tìm thấy quà trong tổ chức này.');
      if (rows[0].revoked_at) return { idempotent: true, gift: this.present(rows[0]) };
      await tx.$executeRaw`UPDATE organization_gift_grants SET revoked_at=${this.clock()},revoked_by_user_id=${actor.id},revoke_reason=${reason} WHERE id=${grantId} AND organization_id=${organizationId}`;
      await this.audit.log(
        {
          organizationId,
          userId: actor.id,
          action: 'PLATFORM_GIFT_REVOKED',
          entityType: 'GIFT_GRANT',
          entityId: grantId,
          metadata: { reason },
        },
        tx,
      );
      return {
        idempotent: false,
        gift: this.present({
          ...rows[0],
          revoked_at: this.clock(),
          revoked_by_user_id: actor.id,
          revoke_reason: reason,
        }),
      };
    });
    return {
      ...result,
      balance: await new CreditLedger(this.db, () => this.clock()).getBalance(organizationId),
    };
  }
}
