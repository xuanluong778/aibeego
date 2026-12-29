"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeoArticleQuota = exports.SEO_ARTICLE_LIMITS = void 0;
const common_1 = require("@nestjs/common");
const shared_1 = require("@marketingspa/shared");
const database_1 = require("@marketingspa/database");
exports.SEO_ARTICLE_LIMITS = { BASIC: 30, PRO: 120, VIP: 500 };
const RESOURCE = 'seo_articles';
/** One quota per organization, shared by single/bulk/rewrite and every connected site. */
class SeoArticleQuota {
    db;
    clock;
    constructor(db, clock = () => new Date()) {
        this.db = db;
        this.clock = clock;
    }
    async policy(userId, db = this.db, now = this.clock()) {
        const user = await db.user.findUnique({
            where: { id: userId }, include: { organization: true, role: true },
        });
        const eligible = Boolean(user?.isActive && !user.deletedAt && user.accountScope !== 'WORK_ONLY' && user.organization?.isActive);
        const admin = eligible && user?.role?.code === 'SUPER_ADMIN';
        const subscription = user ? await db.subscription.findFirst({
            where: { organizationId: user.organizationId, status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodStart: { lte: now }, currentPeriodEnd: { gt: now } },
            include: { plan: true }, orderBy: { currentPeriodEnd: 'desc' },
        }) : null;
        const definition = (0, shared_1.planDefinition)(subscription?.plan.code);
        // Old AiBeeGo msp plans keep access, with the Pro SEO article allowance.
        const tier = definition?.tier ?? (subscription?.plan.code?.startsWith('msp-') ? 'PRO' : null);
        let allowed = Boolean(eligible && subscription?.plan.isActive && tier);
        if (subscription?.status === 'TRIALING') {
            const trial = await db.trialSetting.findUnique({ where: { id: 'default' } });
            allowed = Boolean(eligible && subscription.plan.isActive && trial?.enabled && subscription.trialEndsAt && subscription.trialEndsAt > now && Array.isArray(trial.allowedFeaturePrefixes) && trial.allowedFeaturePrefixes.some(p => ['content-ai', 'seo-settings'].includes(String(p))));
        }
        const gifts = user && eligible && !admin ? await (0, database_1.organizationPlan)(db, user.organizationId, now) : null;
        if (gifts?.hasProductGift && gifts.features.includes('content_seo'))
            allowed = true;
        const effectiveLimit = gifts?.subscription ? gifts.seoLimit : allowed ? exports.SEO_ARTICLE_LIMITS[tier ?? 'BASIC'] : 0;
        const giftTier = gifts?.giftOnly ? gifts.items.some(i => i.kind === 'plan' || i.kind === 'time') ? gifts.definition?.tier ?? 'GIFT' : 'GIFT' : gifts?.definition?.tier ?? tier;
        return { user, subscription, definition, giftItems: gifts?.items ?? [], tier: admin ? 'ADMIN' : giftTier, admin, allowed: admin || allowed,
            reason: !eligible ? 'account_inactive' : admin || allowed ? 'active' : 'subscription_required',
            limit: admin ? null : allowed ? effectiveLimit : 0 };
    }
    /** Calendar month in Vietnam; changing plans or users never resets the organization's usage. */
    period(now = this.clock()) {
        const vn = new Date(now.getTime() + 7 * 3600000);
        return { key: `${vn.getUTCFullYear()}-${String(vn.getUTCMonth() + 1).padStart(2, '0')}`,
            resetsAt: new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth() + 1, 1) - 7 * 3600000).toISOString() };
    }
    async status(userId) {
        const policy = await this.policy(userId);
        const period = this.period();
        const used = policy.user ? (await this.db.planUsage.aggregate({ where: { organizationId: policy.user.organizationId, resource: RESOURCE, periodKey: period.key }, _sum: { amount: true } }))._sum.amount ?? 0 : 0;
        const budget = !policy.admin && policy.allowed && policy.user ? await (0, database_1.giftUsageBudget)(this.db, policy.user.organizationId, RESOURCE, period.key, policy.limit, policy.giftItems, used) : null;
        return { plan: policy.tier ?? 'NONE', allowed: policy.allowed, admin: policy.admin, limit: budget?.limit ?? policy.limit,
            used, remaining: policy.limit === null ? null : budget?.remaining ?? Math.max(0, policy.limit - used), period: period.key,
            resetsAt: period.resetsAt, timezone: 'Asia/Ho_Chi_Minh', subscriptionStatus: policy.admin ? 'ADMIN' : policy.subscription?.status ?? 'NONE' };
    }
    async reserve(userId, references) {
        const unique = [...new Set(references)];
        if (!unique.length)
            return;
        await this.db.$transaction(async (tx) => {
            let policy = await this.policy(userId, tx);
            if (policy.user) {
                await (0, database_1.lockGiftOrganization)(tx, policy.user.organizationId);
                policy = await this.policy(userId, tx);
            }
            if (!policy.allowed || !policy.user)
                throw new common_1.ForbiddenException({ code: 'SEO_SUBSCRIPTION_REQUIRED', message: 'Cần kích hoạt gói Content SEO trên Marketing Auto AZ.', redirectTo: '/pricing' });
            if (policy.admin)
                return;
            const organizationId = policy.user.organizationId;
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtext(${`seo-articles:${organizationId}`}))`;
            const existing = await tx.planUsage.findMany({ where: { organizationId, resource: RESOURCE, referenceId: { in: unique } }, select: { referenceId: true } });
            const pending = unique.filter(r => !existing.some(e => e.referenceId === r));
            const period = this.period();
            const used = (await tx.planUsage.aggregate({ where: { organizationId, resource: RESOURCE, periodKey: period.key }, _sum: { amount: true } }))._sum.amount ?? 0;
            const budget = await (0, database_1.giftUsageBudget)(tx, organizationId, RESOURCE, period.key, policy.limit, policy.giftItems, used);
            if (pending.length > budget.remaining)
                throw new common_1.ForbiddenException({ code: 'SEO_ARTICLE_LIMIT_REACHED', message: `Đã dùng ${used}/${budget.limit} bài SEO trong tháng. Cần ${pending.length} bài cho yêu cầu này.`, limit: budget.limit, used, requested: pending.length, resetsAt: period.resetsAt, redirectTo: '/pricing' });
            for (const referenceId of pending) {
                await (0, database_1.allocateGiftQuota)(tx, organizationId, RESOURCE, referenceId, period.key, 1, budget);
                await tx.planUsage.create({ data: { organizationId, resource: RESOURCE, referenceId, periodKey: period.key, amount: 1 } });
            }
        });
    }
    async release(userId, references) {
        if (!references.length)
            return;
        const user = await this.db.user.findUnique({ where: { id: userId }, select: { organizationId: true } });
        if (user)
            await this.db.$transaction(async (tx) => {
                await (0, database_1.lockGiftOrganization)(tx, user.organizationId);
                await (0, database_1.releaseGiftQuota)(tx, user.organizationId, RESOURCE, references);
                await tx.planUsage.deleteMany({ where: { organizationId: user.organizationId, resource: RESOURCE, referenceId: { in: references } } });
            });
    }
}
exports.SeoArticleQuota = SeoArticleQuota;
