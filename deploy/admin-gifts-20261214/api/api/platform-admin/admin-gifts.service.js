"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminGiftsService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const database_1 = require("@marketingspa/database");
const shared_1 = require("@marketingspa/shared");
const hash = (v) => (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(v)).digest('hex');
const object = (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v))
        throw new common_1.BadRequestException('Dữ liệu không hợp lệ.');
    return v;
};
const command = (v, keys) => {
    const o = object(v);
    if (Object.keys(o).some((k) => !keys.includes(k)))
        throw new common_1.BadRequestException('Có trường không được hỗ trợ.');
    return o;
};
let AdminGiftsService = class AdminGiftsService {
    db;
    audit;
    clock = () => new Date();
    constructor(db, audit) {
        this.db = db;
        this.audit = audit;
    }
    assertAdmin(actor) {
        if (actor.role !== 'SUPER_ADMIN' &&
            actor.platformRole !== 'SUPER_ADMIN')
            throw new common_1.ForbiddenException('Chỉ quản trị viên nền tảng được cấp hoặc thu hồi quà.');
    }
    async organization(organizationId, db = this.db) {
        if (!(await (0, database_1.giftsInstalled)(db)))
            throw new common_1.ServiceUnavailableException('Tính năng quà tặng đang chờ cập nhật dữ liệu.');
        const org = await db.organization.findUnique({
            where: { id: organizationId },
            select: { id: true, name: true, isActive: true },
        });
        if (!org)
            throw new common_1.NotFoundException('Không tìm thấy tổ chức.');
        if (!org.isActive)
            throw new common_1.BadRequestException('Tổ chức đang bị khóa. Không thể cấp quà.');
        return org;
    }
    async state(organizationId, db = this.db, now = this.clock()) {
        const effective = await (0, database_1.organizationPlan)(db, organizationId, now), rows = await (0, database_1.organizationGiftRows)(db, organizationId);
        const last = effective.baseSubscription ??
            (await db.subscription.findFirst({
                where: { organizationId, status: { not: 'CANCELLED' }, currentPeriodStart: { lte: now } },
                include: { plan: true },
                orderBy: { currentPeriodEnd: 'desc' },
            }));
        const full = effective.items.filter((i) => i.kind === 'plan' || i.kind === 'time');
        const historical = !effective.baseSubscription && !full.length && last ? (0, shared_1.planDefinition)(last.plan.code) : null;
        const legacy = effective.baseLegacy ||
            Boolean(!effective.baseSubscription && !full.length && last && !historical);
        const definition = historical ?? effective.definition;
        const features = historical
            ? (0, shared_1.expandedGiftFeatures)(historical.features)
            : legacy
                ? (0, shared_1.expandedGiftFeatures)(shared_1.PLAN_DEFINITIONS.VIP.features)
                : effective.features;
        const ends = [last?.currentPeriodEnd, ...full.map((i) => new Date(i.endsAt))].filter((d) => Boolean(d));
        const currentEnd = ends.length ? new Date(Math.max(...ends.map((d) => d.getTime()))) : null;
        const queued = rows
            .filter((g) => !g.revoked_at)
            .flatMap((g) => g.items)
            .filter((i) => (i.kind === 'plan' || i.kind === 'time') && new Date(i.endsAt) > now);
        const tail = new Date(Math.max(now.getTime(), currentEnd?.getTime() ?? 0, ...queued.map((i) => new Date(i.endsAt).getTime())));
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
                limits: historical ? (0, shared_1.giftPlanSnapshot)(historical.tier).limits : effective.limits,
                monthlyCredits: historical?.monthlyCredits ?? effective.monthlyCredits,
                active: Boolean(effective.subscription),
                tier: definition?.tier,
                legacyUnlimited: legacy,
            },
        };
    }
    present(g, now = this.clock()) {
        const active = g.items.some((i) => new Date(i.startsAt) <= now && new Date(i.endsAt) > now), future = g.items.some((i) => new Date(i.startsAt) > now);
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
    summary(s) {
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
    async bootstrap(actor, organizationId) {
        this.assertAdmin(actor);
        const org = await this.organization(organizationId);
        await new database_1.CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
        const s = await this.state(organizationId);
        const credits = await this.db.$queryRaw `SELECT grant_id,SUM(remaining) AS remaining FROM organization_gift_credit_buckets WHERE organization_id=${organizationId} AND closed_at IS NULL GROUP BY grant_id`;
        return {
            organization: org,
            current: this.summary(s),
            catalog: {
                version: shared_1.GIFT_CATALOG_VERSION,
                plans: Object.entries(shared_1.PLAN_DEFINITIONS).map(([tier, p]) => ({
                    tier,
                    name: p.name,
                    ...(0, shared_1.giftPlanSnapshot)(tier),
                })),
                features: Object.entries(shared_1.GIFT_FEATURE_LABELS).map(([code, label]) => ({
                    code,
                    label,
                    ...(0, shared_1.giftFeatureProfile)(code),
                })),
                resources: Object.entries(shared_1.GIFT_RESOURCE_LABELS).map(([code, label]) => ({
                    code,
                    label,
                    metered: shared_1.GIFT_METERED_RESOURCES.has(code),
                    feature: shared_1.GIFT_RESOURCE_FEATURE[code] ?? null,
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
    async preview(actor, organizationId, input) {
        this.assertAdmin(actor);
        await this.organization(organizationId);
        let draft;
        try {
            draft = (0, shared_1.parseGiftDraft)(input);
        }
        catch (e) {
            throw new common_1.BadRequestException(e.message);
        }
        await new database_1.CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
        return this.db.$transaction(async (tx) => {
            await (0, database_1.lockGiftOrganization)(tx, organizationId);
            await this.organization(organizationId, tx);
            const now = this.clock(), s = await this.state(organizationId, tx, now);
            const queued = s.rows
                .filter((g) => !g.revoked_at)
                .flatMap((g) => g.items)
                .some((i) => (i.kind === 'plan' || i.kind === 'time') && new Date(i.startsAt) > now);
            if (draft.items.some((i) => i.kind === 'time') && queued)
                throw new common_1.BadRequestException('Đã có gói quà chờ sử dụng. Hãy quản lý lịch quà trước khi gia hạn gói hiện tại.');
            let items;
            try {
                items = (0, shared_1.resolveGiftItems)(draft, {
                    ...s.context,
                    endsAt: draft.items.some((i) => i.kind === 'plan' && i.activation === 'after_current')
                        ? s.tail
                        : s.context.endsAt,
                }, now);
            }
            catch (e) {
                throw new common_1.BadRequestException(e.message);
            }
            const warnings = [];
            for (const item of items) {
                if (item.kind === 'limit') {
                    if (s.effective.baseLegacy && item.resource !== 'seo_articles')
                        throw new common_1.BadRequestException('Gói legacy hiện không áp dụng trần này; không cần tặng thêm hạn mức.');
                    const feature = shared_1.GIFT_RESOURCE_FEATURE[item.resource];
                    const hasFeature = s.effective.features.includes(feature ?? '') ||
                        items.some((i) => i.features.includes(feature ?? '') &&
                            i.startsAt <= item.startsAt &&
                            i.endsAt >= item.endsAt);
                    const activeEnd = s.effective.baseSubscription?.currentPeriodEnd;
                    if (feature && !hasFeature)
                        throw new common_1.BadRequestException(`Cần mở ${shared_1.GIFT_FEATURE_LABELS[feature] ?? feature} cùng thời gian với hạn mức được tặng.`);
                    if (feature &&
                        hasFeature &&
                        activeEnd &&
                        new Date(item.endsAt) > activeEnd &&
                        !items.some((i) => i.features.includes(feature) &&
                            i.startsAt <= item.startsAt &&
                            i.endsAt >= item.endsAt))
                        warnings.push('Hạn mức bổ sung cần tính năng/gói tương ứng còn hiệu lực để sử dụng.');
                }
                if (item.kind === 'feature' && s.effective.features.includes(item.feature))
                    warnings.push(`${shared_1.GIFT_FEATURE_LABELS[item.feature]} đã có; quà này giữ quyền trong thời gian tặng, không cộng số lượng tài nguyên.`);
                if (item.kind === 'plan' && item.activation === 'now' && s.effective.baseSubscription)
                    warnings.push('Gói đã mua vẫn tiếp tục thời hạn trong lúc trải nghiệm gói quà.');
            }
            const id = (0, node_crypto_1.randomUUID)(), expiresAt = new Date(now.getTime() + 5 * 60000), requestHash = hash(draft);
            await tx.$executeRaw `INSERT INTO organization_gift_previews(id,organization_id,actor_user_id,draft,items,baseline_hash,request_hash,expires_at,created_at)
        VALUES (${id},${organizationId},${actor.id},${JSON.stringify(draft)}::jsonb,${JSON.stringify(items)}::jsonb,${s.fingerprint},${requestHash},${expiresAt},${now})`;
            const points = [
                now,
                ...items.map((i) => new Date(i.startsAt)),
                ...items.map((i) => new Date(i.endsAt)),
            ].filter((d) => d >= now);
            const moments = [...new Set(points.map((d) => d.toISOString()))].sort();
            const hypothetical = {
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
                const when = new Date(at), base = await (0, database_1.organizationPlan)(tx, organizationId, when);
                const after = await (0, database_1.effectiveOrganizationGifts)(tx, organizationId, base.baseSubscription, base.baseDefinition, when, [...s.rows, hypothetical]);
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
            await tx.$executeRaw `DELETE FROM organization_gift_previews WHERE expires_at<${new Date(now.getTime() - 7 * 86400000)}`;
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
        }, { timeout: 20000, maxWait: 10000 });
    }
    async confirm(actor, organizationId, input) {
        this.assertAdmin(actor);
        const body = command(input, ['previewId', 'idempotencyKey']);
        if (typeof body.previewId !== 'string' ||
            typeof body.idempotencyKey !== 'string' ||
            !/^[a-zA-Z0-9-]{16,128}$/.test(body.idempotencyKey))
            throw new common_1.BadRequestException('Mã xác nhận hoặc mã chống trùng không hợp lệ.');
        await this.organization(organizationId);
        const grant = await this.db.$transaction(async (tx) => {
            await (0, database_1.lockGiftOrganization)(tx, organizationId);
            const existing = await tx.$queryRaw `SELECT * FROM organization_gift_grants WHERE organization_id=${organizationId} AND actor_user_id=${actor.id} AND idempotency_key=${body.idempotencyKey}`;
            if (existing[0]) {
                const original = await tx.$queryRaw `SELECT preview_id FROM organization_gift_grants WHERE id=${existing[0].id}`;
                if (original[0].preview_id !== body.previewId)
                    throw new common_1.ConflictException('Mã chống trùng đã dùng cho nội dung quà khác.');
                return { gift: this.present(existing[0]), idempotent: true };
            }
            await this.organization(organizationId, tx);
            const previews = await tx.$queryRaw `SELECT * FROM organization_gift_previews WHERE id=${body.previewId} AND organization_id=${organizationId} AND actor_user_id=${actor.id} FOR UPDATE`;
            const p = previews[0], now = this.clock();
            if (!p || p.expires_at <= now)
                throw new common_1.ConflictException('Bản xem trước đã hết hạn. Hãy xem lại quà tặng.');
            await tx.$executeRaw `SELECT id FROM credit_wallets WHERE organization_id=${organizationId} FOR UPDATE`;
            const current = await this.state(organizationId, tx, now);
            if (current.fingerprint !== p.baseline_hash)
                throw new common_1.ConflictException('Quyền lợi hoặc số dư vừa thay đổi. Hãy xem trước lại để nhận số liệu mới.');
            const already = await tx.$queryRaw `SELECT id FROM organization_gift_grants WHERE organization_id=${organizationId} AND preview_id=${p.id}`;
            if (already.length)
                throw new common_1.ConflictException('Bản xem trước này đã được cấp quà.');
            const id = (0, node_crypto_1.randomUUID)();
            await tx.$executeRaw `INSERT INTO organization_gift_grants(id,organization_id,actor_user_id,catalog_version,draft,items,reason,note,idempotency_key,request_hash,preview_id,created_at)
        VALUES (${id},${organizationId},${actor.id},${shared_1.GIFT_CATALOG_VERSION},${JSON.stringify(p.draft)}::jsonb,${JSON.stringify(p.items)}::jsonb,${p.draft.reason},${p.draft.note ?? null},${body.idempotencyKey},${p.request_hash},${p.id},${now})`;
            for (const [index, item] of p.items.entries())
                if (item.kind === 'credit')
                    await tx.$executeRaw `INSERT INTO organization_gift_credit_buckets(id,organization_id,grant_id,item_index,amount,remaining,starts_at,ends_at)
        VALUES (${(0, node_crypto_1.randomUUID)()},${organizationId},${id},${index},${item.quantity},${item.quantity},${new Date(item.startsAt)},${new Date(item.endsAt)})`;
            await this.audit.log({
                organizationId,
                userId: actor.id,
                action: 'PLATFORM_GIFT_GRANTED',
                entityType: 'GIFT_GRANT',
                entityId: id,
                metadata: {
                    catalogVersion: shared_1.GIFT_CATALOG_VERSION,
                    reason: p.draft.reason,
                    items: p.items,
                },
            }, tx);
            const rows = await tx.$queryRaw `SELECT * FROM organization_gift_grants WHERE id=${id}`;
            return { gift: this.present(rows[0]), idempotent: false };
        }, { timeout: 20000, maxWait: 10000 });
        const balance = await new database_1.CreditLedger(this.db, () => this.clock()).getBalance(organizationId);
        return { ...grant, balance };
    }
    async revoke(actor, organizationId, grantId, input) {
        this.assertAdmin(actor);
        const body = command(input, ['reason']);
        if (typeof body.reason !== 'string' ||
            body.reason.trim().length < 3 ||
            body.reason.length > 200)
            throw new common_1.BadRequestException('Nhập lý do thu hồi từ 3 đến 200 ký tự.');
        const reason = body.reason.trim();
        await this.organization(organizationId);
        const result = await this.db.$transaction(async (tx) => {
            await (0, database_1.lockGiftOrganization)(tx, organizationId);
            const rows = await tx.$queryRaw `SELECT * FROM organization_gift_grants WHERE id=${grantId} AND organization_id=${organizationId} FOR UPDATE`;
            if (!rows[0])
                throw new common_1.NotFoundException('Không tìm thấy quà trong tổ chức này.');
            if (rows[0].revoked_at)
                return { idempotent: true, gift: this.present(rows[0]) };
            await tx.$executeRaw `UPDATE organization_gift_grants SET revoked_at=${this.clock()},revoked_by_user_id=${actor.id},revoke_reason=${reason} WHERE id=${grantId} AND organization_id=${organizationId}`;
            await this.audit.log({
                organizationId,
                userId: actor.id,
                action: 'PLATFORM_GIFT_REVOKED',
                entityType: 'GIFT_GRANT',
                entityId: grantId,
                metadata: { reason },
            }, tx);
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
            balance: await new database_1.CreditLedger(this.db, () => this.clock()).getBalance(organizationId),
        };
    }
};
exports.AdminGiftsService = AdminGiftsService;
exports.AdminGiftsService = AdminGiftsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeof (_a = typeof prisma_service_1.PrismaService !== "undefined" && prisma_service_1.PrismaService) === "function" ? _a : Object, typeof (_b = typeof audit_service_1.AuditService !== "undefined" && audit_service_1.AuditService) === "function" ? _b : Object])
], AdminGiftsService);
