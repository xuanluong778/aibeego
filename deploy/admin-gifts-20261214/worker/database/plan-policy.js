const gift_entitlements_1=require("./gift-entitlements");
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanPolicy = exports.PlanPolicyError = void 0;
exports.planFanpageIds = planFanpageIds;
exports.organizationPlan = organizationPlan;
exports.assertPlanResource = assertPlanResource;
const shared_1 = require("@marketingspa/shared");
class PlanPolicyError extends Error {
    code;
    details;
    constructor(code, message, details = {}) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = 'PlanPolicyError';
    }
}
exports.PlanPolicyError = PlanPolicyError;
/** Count a Page only once even when used by Auto Post, Inbox and Chatbot. */
async function planFanpageIds(tx, organizationId) {
    const [posting, chatbot, inbox] = await Promise.all([
        tx.autoPostFacebookPage.findMany({
            where: { connection: { organizationId } },
            select: { pageId: true },
        }),
        tx.chatbotFacebookPage.findMany({
            where: { organizationId, status: 'connected' },
            select: { pageId: true },
        }),
        tx.messagingChannelConnection.findMany({
            where: { organizationId, channel: 'MESSENGER', status: 'ACTIVE' },
            select: { accountRef: true },
        }),
    ]);
    return new Set([
        ...posting.map((row) => row.pageId),
        ...chatbot.map((row) => row.pageId),
        ...inbox.map((row) => row.accountRef),
    ]);
}
async function organizationPlan(db, organizationId, now = new Date()) {
    const subscription = await db.subscription.findFirst({
        where: {
            organizationId,
            status: 'ACTIVE',
            currentPeriodStart: { lte: now },
            currentPeriodEnd: { gt: now },
        },
        include: { plan: true },
        orderBy: { currentPeriodEnd: 'desc' },
    });
    return (0, gift_entitlements_1.effectiveOrganizationGifts)(db, organizationId, subscription, (0, shared_1.planDefinition)(subscription?.plan.code), now);
}
async function assertPlanResource(tx, organizationId, resource, count, additional = 1) {
    await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtext(${`plan:${organizationId}`}))`;
    await (0, gift_entitlements_1.lockGiftOrganization)(tx, organizationId);
    const { definition } = await organizationPlan(tx, organizationId);
    if (!definition)
        return;
    const used = await count();
    if (used + additional > definition.limits[resource])
        throw new PlanPolicyError('PLAN_LIMIT_REACHED', 'Đã đạt giới hạn của gói. Vui lòng nâng gói.', {
            resource,
            used,
            limit: definition.limits[resource],
        });
}
/** Shared by HTTP, background jobs and public chatbot handlers. Legacy plans are unrestricted. */
class PlanPolicy {
    db;
    constructor(db, now = () => new Date()) {
        this.db = db;
        this.now = now;
    }
    async usage(organizationId, resource) {
        const { subscription, definition, items } = await organizationPlan(this.db, organizationId, this.now());
        if (!subscription || !definition)
            return null;
        const period = (0, shared_1.currentBillingMonth)(subscription.currentPeriodStart, this.now());
        const periodKey = `${subscription.id}:${period.start.toISOString()}`;
        const result = await this.db.planUsage.aggregate({
            where: { organizationId, resource, periodKey },
            _sum: { amount: true },
        });
        const used = result._sum.amount ?? 0;
        const budget = await (0, gift_entitlements_1.giftUsageBudget)(this.db, organizationId, resource, periodKey, definition.limits[resource], items, used);
        const limit = budget.limit;
        return {
            used,
            limit,
            remaining: budget.remaining,
            allowed: budget.remaining > 0,
            resetsAt: period.end.toISOString(),
        };
    }
    async assertFeature(organizationId, feature) {
        const { subscription, definition, features } = await organizationPlan(this.db, organizationId, this.now());
        if (!subscription) {
            const now = this.now();
            const trial = await this.db.subscription.findFirst({
                where: {
                    organizationId,
                    status: 'TRIALING',
                    trialEndsAt: { gt: now },
                    currentPeriodEnd: { gt: now },
                },
            });
            if (trial && ['content_ai', 'content_auto_post', 'video_transcription'].includes(feature))
                return;
            throw new PlanPolicyError('SUBSCRIPTION_REQUIRED', 'Gói đã hết hạn hoặc chưa được kích hoạt.');
        }
        if (definition && !features.includes(feature)) {
            throw new PlanPolicyError('FEATURE_NOT_IN_PLAN', 'Tính năng này cần gói Pro hoặc VIP.', {
                feature,
                tier: definition.tier,
            });
        }
    }
    /** Serialize count + write per tenant; callback must use the supplied transaction. */
    async resource(organizationId, limit, count, write, additional = 1) {
        return this.db.$transaction(async (tx) => {
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtext(${`plan:${organizationId}`}))`;
            await (0, gift_entitlements_1.lockGiftOrganization)(tx, organizationId);
            const { definition } = await organizationPlan(tx, organizationId, this.now());
            if (definition) {
                const used = await count(tx);
                if (used + additional > definition.limits[limit]) {
                    throw new PlanPolicyError('PLAN_LIMIT_REACHED', 'Đã đạt giới hạn của gói. Vui lòng nâng gói.', { resource: limit, limit: definition.limits[limit], used, tier: definition.tier });
                }
            }
            return write(tx);
        });
    }
    /** Atomic, idempotent usage admission. Count before calling a billable external provider. */
    async consume(organizationId, resource, referenceId, amount = 1) {
        if (!Number.isFinite(amount) || amount <= 0)
            throw new Error('Invalid plan usage amount');
        return this.db.$transaction(async (tx) => {
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtext(${`plan:${organizationId}`}))`;
            await (0, gift_entitlements_1.lockGiftOrganization)(tx, organizationId);
            const { subscription, definition, items } = await organizationPlan(tx, organizationId, this.now());
            if (!subscription) {
                const trial = await tx.subscription.findFirst({
                    where: {
                        organizationId,
                        status: 'TRIALING',
                        trialEndsAt: { gt: this.now() },
                        currentPeriodEnd: { gt: this.now() },
                    },
                });
                if (trial)
                    return;
                throw new PlanPolicyError('SUBSCRIPTION_REQUIRED', 'Gói đã hết hạn hoặc chưa được kích hoạt.');
            }
            if (!definition)
                return;
            const period = (0, shared_1.currentBillingMonth)(subscription.currentPeriodStart, this.now());
            const periodKey = `${subscription.id}:${period.start.toISOString()}`;
            // A retry of the same operation never consumes again, even across a monthly boundary.
            const previous = await tx.planUsage.findUnique({
                where: { organizationId_resource_referenceId: { organizationId, resource, referenceId } },
            });
            if (previous)
                return;
            const aggregate = await tx.planUsage.aggregate({
                where: { organizationId, resource, periodKey },
                _sum: { amount: true },
            });
            const used = aggregate._sum.amount ?? 0;
            const budget = await (0, gift_entitlements_1.giftUsageBudget)(tx, organizationId, resource, periodKey, definition.limits[resource], items, used);
            if (amount > budget.remaining) {
                throw new PlanPolicyError('PLAN_LIMIT_REACHED', 'Đã hết hạn mức tháng của gói.', {
                    resource,
                    limit: budget.limit,
                    used,
                    resetsAt: period.end.toISOString(),
                });
            }
            await (0, gift_entitlements_1.allocateGiftQuota)(tx, organizationId, resource, referenceId, periodKey, amount, budget);
            await tx.planUsage.create({
                data: { organizationId, resource, referenceId, periodKey, amount },
            });
        });
    }
    async release(organizationId, resource, referenceId) {
        await this.db.$transaction(async (tx) => {
            await (0, gift_entitlements_1.lockGiftOrganization)(tx, organizationId);
            await (0, gift_entitlements_1.releaseGiftQuota)(tx, organizationId, resource, [referenceId]);
            await tx.planUsage.deleteMany({ where: { organizationId, resource, referenceId } });
        });
    }
}
exports.PlanPolicy = PlanPolicy;
//# sourceMappingURL=plan-policy.js.map
async function assertGiftProductFeature(db, organizationId, feature, now = new Date()) {
    const effective = await organizationPlan(db, organizationId, now);
    if (!effective.hasProductGiftHistory)
        return;
    if (!effective.subscription)
        throw new PlanPolicyError('SUBSCRIPTION_REQUIRED', 'Quyền sử dụng tính năng đã hết hạn.');
    if (effective.definition && !effective.features.includes(feature))
        throw new PlanPolicyError('FEATURE_NOT_IN_PLAN', 'Tính năng không còn nằm trong quyền lợi hiện tại.', { feature });
}
exports.assertGiftProductFeature=assertGiftProductFeature;
