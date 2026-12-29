const gift_credit_1=require("./gift-credit");
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditLedger = exports.CreditError = exports.CreditIdempotentConflictError = void 0;
const client_1 = require("@prisma/client");
const shared_1 = require("@marketingspa/shared");
const plan_policy_1 = require("./plan-policy");
const node_crypto_1 = require("node:crypto");
const credit_context_1 = require("./credit-context");
class CreditIdempotentConflictError extends Error {
    idempotencyKey;
    constructor(idempotencyKey) {
        super(`Idempotent conflict for key=${idempotencyKey}`);
        this.idempotencyKey = idempotencyKey;
        this.name = 'CreditIdempotentConflictError';
    }
}
exports.CreditIdempotentConflictError = CreditIdempotentConflictError;
function isPrismaUniqueViolation(err) {
    return err?.code === 'P2002';
}
class CreditError extends Error {
    code;
    extra;
    constructor(code, message, extra = {}) {
        super(message);
        this.code = code;
        this.extra = extra;
        this.name = 'CreditError';
    }
}
exports.CreditError = CreditError;
/**
 * Multi-tenant credit ledger (organizationId). Nest-free — dùng được từ API và worker.
 */
class CreditLedger {
    prisma;
    now;
    constructor(prisma, now = () => new Date()) {
        this.prisma = prisma;
        this.now = now;
    }
    async getBalance(organizationId) {
        const wallet = await this.prisma.$transaction((tx) => this.lockWallet(tx, organizationId));
        return this.snapshot(wallet);
    }
    async checkAvailable(organizationId, amount) {
        this.assertPositiveAmount(amount, 'amount');
        return (await this.getBalance(organizationId)).balance >= amount;
    }
    async getFeatureCost(featureCode) {
        const row = await this.prisma.creditFeaturePricing.findFirst({
            where: { featureCode, isActive: true },
        });
        if (!row) {
            throw new CreditError('FEATURE_PRICING_NOT_FOUND', `Chưa cấu hình credit cho featureCode=${featureCode}`, { featureCode });
        }
        return Number(row.creditCost);
    }
    async resolveFeatureAmount(featureCode, overrideAmount) {
        if (overrideAmount != null) {
            this.assertPositiveAmount(overrideAmount, 'overrideAmount');
            return overrideAmount;
        }
        return this.getFeatureCost(featureCode);
    }
    async grant(params, tx) {
        return this.creditIn(params, client_1.CreditTransactionType.GRANT, { trackLifetimeEarned: true }, tx);
    }
    async purchase(params, tx) {
        return this.creditIn(params, client_1.CreditTransactionType.PURCHASE, { trackLifetimeEarned: true }, tx);
    }
    async refund(params) {
        return this.creditIn(params, client_1.CreditTransactionType.REFUND, { trackLifetimeEarned: false });
    }
    async adjust(params, tx) {
        if (!params.delta || params.delta === 0) {
            throw new CreditError('INVALID_AMOUNT', 'delta phải khác 0');
        }
        const metadata = { ...(params.metadata ?? {}), delta: params.delta };
        if (params.delta > 0) {
            return this.creditIn({
                organizationId: params.organizationId,
                amount: params.delta,
                idempotencyKey: params.idempotencyKey,
                referenceId: params.referenceId,
                reason: params.reason,
                metadata,
            }, client_1.CreditTransactionType.ADMIN_ADJUST, { trackLifetimeEarned: true }, tx);
        }
        return this.debitOut({
            organizationId: params.organizationId,
            amount: Math.abs(params.delta),
            idempotencyKey: params.idempotencyKey,
            referenceId: params.referenceId,
            reason: params.reason,
            metadata,
        }, client_1.CreditTransactionType.ADMIN_ADJUST, { trackLifetimeUsed: true, fromBalance: true }, tx);
    }
    async usage(params) {
        let amount = params.amount;
        if (params.featureCode != null) {
            amount = await this.resolveFeatureAmount(params.featureCode, params.amount);
        }
        if (amount == null) {
            throw new CreditError('INVALID_AMOUNT', 'amount hoặc featureCode là bắt buộc');
        }
        return this.debitOut({ ...params, amount }, client_1.CreditTransactionType.USAGE, {
            trackLifetimeUsed: true,
            fromBalance: true,
        });
    }
    async hasCommitted(organizationId, referenceId) {
        const row = await this.prisma.creditTransaction.findFirst({
            where: {
                organizationId,
                referenceId,
                type: client_1.CreditTransactionType.USAGE,
            },
            select: { id: true },
        });
        return Boolean(row);
    }
    async reserve(params) {
        this.assertPositiveAmount(params.amount, 'amount');
        this.requireIdempotencyKey(params.idempotencyKey);
        this.requireReferenceId(params.referenceId);
        return this.prisma
            .$transaction(async (tx) => {
            // Lock first, then re-check idempotency under row lock to avoid double-apply.
            const walletEarly = await this.lockWallet(tx, params.organizationId);
            const existing = await this.findByIdempotency(tx, params.organizationId, params.idempotencyKey);
            if (existing) {
                return {
                    transactionId: existing.id,
                    idempotent: true,
                    balance: this.snapshot(walletEarly),
                };
            }
            const wallet = walletEarly;
            const balance = Number(wallet.balance);
            const reserved = Number(wallet.reservedBalance);
            if (balance < params.amount) {
                throw new CreditError('INSUFFICIENT_CREDITS', 'Không đủ AI Credit', {
                    required: params.amount,
                    available: balance,
                });
            }
            const giftAllocations = await (0, gift_credit_1.takeGiftCredits)(tx, params.organizationId, params.amount, this.now());
            const giftAmount = giftAllocations.reduce((sum, a) => sum + a.amount, 0);
            const updated = await tx.creditWallet.update({
                where: { id: wallet.id },
                data: {
                    balance: this.decimal(balance - params.amount),
                    planBalance: this.decimal(Math.max(0, Number(wallet.planBalance) - (params.amount - giftAmount))),
                    reservedBalance: this.decimal(reserved + params.amount),
                },
            });
            try {
                const txn = await tx.creditTransaction.create({
                    data: {
                        organizationId: params.organizationId,
                        walletId: wallet.id,
                        type: client_1.CreditTransactionType.RESERVE,
                        amount: this.decimal(params.amount),
                        balanceAfter: updated.balance,
                        reservedAfter: updated.reservedBalance,
                        reason: params.reason,
                        referenceId: params.referenceId,
                        idempotencyKey: params.idempotencyKey,
                        featureCode: params.featureCode,
                        metadata: {
                            ...(params.metadata ?? {}),
                            giftCreditAllocations: giftAllocations,
                            planCreditAmount: Math.min(Number(wallet.planBalance), params.amount - giftAmount),
                            planPeriodKey: wallet.planPeriodKey,
                        },
                    },
                });
                return {
                    transactionId: txn.id,
                    idempotent: false,
                    balance: this.snapshot({
                        ...updated,
                        giftBalance: Math.max(0, Number(wallet.giftBalance ?? 0) - giftAmount),
                    }),
                };
            }
            catch (err) {
                // Abort tx so wallet mutation rolls back; outer helper returns idempotent read.
                this.throwIdempotentConflict(params.idempotencyKey, err);
            }
        })
            .catch((err) => this.resolveIdempotentAfterRollback(params.organizationId, params.idempotencyKey, err));
    }
    async commit(params) {
        this.requireIdempotencyKey(params.idempotencyKey);
        this.requireReferenceId(params.referenceId);
        return this.prisma
            .$transaction(async (tx) => {
            const walletEarly = await this.lockWallet(tx, params.organizationId);
            const existing = await this.findByIdempotency(tx, params.organizationId, params.idempotencyKey);
            if (existing) {
                return {
                    transactionId: existing.id,
                    idempotent: true,
                    balance: this.snapshot(walletEarly),
                };
            }
            const reserveTx = await this.findOpenReserve(tx, params.organizationId, params.referenceId);
            if (!reserveTx) {
                throw new CreditError('CREDIT_RESERVATION_NOT_FOUND', `Không tìm thấy reservation cho referenceId=${params.referenceId}`, { referenceId: params.referenceId });
            }
            const amount = Number(reserveTx.amount);
            const wallet = walletEarly;
            const reserved = Number(wallet.reservedBalance);
            if (reserved < amount) {
                throw new CreditError('RESERVE_UNDERFLOW', 'reservedBalance không đủ để commit');
            }
            const updated = await tx.creditWallet.update({
                where: { id: wallet.id },
                data: {
                    reservedBalance: this.decimal(reserved - amount),
                    lifetimeUsed: this.decimal(Number(wallet.lifetimeUsed) + amount),
                },
            });
            try {
                const txn = await tx.creditTransaction.create({
                    data: {
                        organizationId: params.organizationId,
                        walletId: wallet.id,
                        type: client_1.CreditTransactionType.USAGE,
                        amount: reserveTx.amount,
                        balanceAfter: updated.balance,
                        reservedAfter: updated.reservedBalance,
                        reason: params.reason ?? reserveTx.reason,
                        referenceId: params.referenceId,
                        idempotencyKey: params.idempotencyKey,
                        featureCode: params.featureCode ?? reserveTx.featureCode,
                        metadata: (params.metadata ?? reserveTx.metadata ?? {}),
                    },
                });
                return {
                    transactionId: txn.id,
                    idempotent: false,
                    balance: this.snapshot({ ...updated, giftBalance: wallet.giftBalance }),
                };
            }
            catch (err) {
                this.throwIdempotentConflict(params.idempotencyKey, err);
            }
        })
            .catch((err) => this.resolveIdempotentAfterRollback(params.organizationId, params.idempotencyKey, err));
    }
    async release(params) {
        this.requireIdempotencyKey(params.idempotencyKey);
        this.requireReferenceId(params.referenceId);
        return this.prisma
            .$transaction(async (tx) => {
            const walletEarly = await this.lockWallet(tx, params.organizationId);
            const existing = await this.findByIdempotency(tx, params.organizationId, params.idempotencyKey);
            if (existing) {
                return {
                    transactionId: existing.id,
                    idempotent: true,
                    balance: this.snapshot(walletEarly),
                };
            }
            const reserveTx = await this.findOpenReserve(tx, params.organizationId, params.referenceId);
            if (!reserveTx) {
                throw new CreditError('CREDIT_RESERVATION_NOT_FOUND', `Không tìm thấy reservation cho referenceId=${params.referenceId}`, { referenceId: params.referenceId });
            }
            const amount = Number(reserveTx.amount);
            const wallet = walletEarly;
            const balance = Number(wallet.balance);
            const reservationMeta = (reserveTx.metadata ?? {});
            const planAmount = Number(reservationMeta.planCreditAmount ?? 0);
            const giftAllocations = (reservationMeta.giftCreditAllocations ??
                []);
            const giftAmount = giftAllocations.reduce((sum, a) => sum + a.amount, 0);
            const refundableGift = await (0, gift_credit_1.returnGiftCredits)(tx, params.organizationId, giftAllocations, this.now());
            const samePeriod = reservationMeta.planPeriodKey === wallet.planPeriodKey;
            const refundablePlan = samePeriod ? planAmount : 0;
            const refundable = amount - giftAmount - planAmount + refundablePlan + refundableGift;
            const reserved = Number(wallet.reservedBalance);
            if (reserved < amount) {
                throw new CreditError('RESERVE_UNDERFLOW', 'reservedBalance không đủ để release');
            }
            const updated = await tx.creditWallet.update({
                where: { id: wallet.id },
                data: {
                    balance: this.decimal(balance + refundable),
                    planBalance: this.decimal(Number(wallet.planBalance) + refundablePlan),
                    reservedBalance: this.decimal(reserved - amount),
                },
            });
            try {
                const txn = await tx.creditTransaction.create({
                    data: {
                        organizationId: params.organizationId,
                        walletId: wallet.id,
                        type: client_1.CreditTransactionType.RELEASE,
                        amount: this.decimal(refundable),
                        balanceAfter: updated.balance,
                        reservedAfter: updated.reservedBalance,
                        reason: params.reason ?? 'Release reservation',
                        referenceId: params.referenceId,
                        idempotencyKey: params.idempotencyKey,
                        featureCode: reserveTx.featureCode,
                        metadata: (params.metadata ?? {}),
                    },
                });
                return {
                    transactionId: txn.id,
                    idempotent: false,
                    balance: this.snapshot({
                        ...updated,
                        giftBalance: Number(wallet.giftBalance ?? 0) + refundableGift,
                    }),
                };
            }
            catch (err) {
                this.throwIdempotentConflict(params.idempotencyKey, err);
            }
        })
            .catch((err) => this.resolveIdempotentAfterRollback(params.organizationId, params.idempotencyKey, err));
    }
    /**
     * CHECK → RESERVE → RUN → COMMIT.
     * Lỗi trước khi provider bắt đầu → RELEASE.
     * Provider đã chạy (markProviderStarted) → COMMIT (đã phát sinh chi phí).
     * Duplicate/retry cùng referenceId đã USAGE → ALREADY_COMMITTED (không gọi fn).
     */
    async runPaidFeature(params) {
        const amount = await this.resolveFeatureAmount(params.featureCode, params.amount);
        const ref = params.referenceId;
        const commitKey = `${ref}:commit`;
        const resource = params.metadata?.meteringAddon === true
            ? null
            : params.featureCode === 'content_ai.image'
                ? 'images'
                : params.featureCode === 'chatbot.reply'
                    ? 'chatbotReplies'
                    : null;
        const policy = new plan_policy_1.PlanPolicy(this.prisma);
        const feature = params.entitlementFeature ??
            (params.featureCode.startsWith('work_ai.')
                ? 'work_management'
                : params.featureCode === 'email.send'
                    ? 'email_marketing'
                    : params.featureCode === 'video.transcribe'
                        ? 'video_transcription'
                        : params.featureCode.startsWith('landing_page.')
                            ? 'landing_pages'
                            : params.featureCode === 'chatbot.reply'
                                ? 'chatbot_cskh'
                                : params.featureCode === 'ads_ai.creative'
                                    ? 'ads_performance'
                                    : 'content_ai');
        await policy.assertFeature(params.organizationId, feature);
        if (await this.hasCommitted(params.organizationId, ref)) {
            throw new CreditError('ALREADY_COMMITTED', 'Credit đã được trừ cho tác vụ này', {
                referenceId: ref,
            });
        }
        const open = await this.prisma.$transaction((tx) => this.findOpenReserve(tx, params.organizationId, ref));
        if (!open) {
            const ok = await this.checkAvailable(params.organizationId, amount);
            if (!ok) {
                const bal = await this.getBalance(params.organizationId);
                throw new CreditError('INSUFFICIENT_CREDITS', 'Không đủ AI Credit', {
                    required: amount,
                    available: bal.available,
                });
            }
            const releaseCount = await this.prisma.creditTransaction.count({
                where: {
                    organizationId: params.organizationId,
                    referenceId: ref,
                    type: client_1.CreditTransactionType.RELEASE,
                },
            });
            await this.reserve({
                organizationId: params.organizationId,
                amount,
                referenceId: ref,
                idempotencyKey: `${ref}:reserve:${releaseCount}`,
                featureCode: params.featureCode,
                reason: params.reason,
                metadata: params.metadata,
            });
        }
        let providerStarted = false;
        try {
            if (resource)
                await policy.consume(params.organizationId, resource, ref);
            const result = await credit_context_1.creditCallContext.run({
                organizationId: params.organizationId,
                featureCode: params.featureCode,
                referenceId: ref,
                prepaid: true,
                markProviderStarted: () => {
                    providerStarted = true;
                },
            }, () => params.fn({
                markProviderStarted: () => {
                    providerStarted = true;
                },
            }));
            await this.commit({
                organizationId: params.organizationId,
                referenceId: ref,
                idempotencyKey: commitKey,
                featureCode: params.featureCode,
                reason: params.reason,
                metadata: params.metadata,
            });
            return result;
        }
        catch (err) {
            if (err instanceof CreditError && err.code === 'ALREADY_COMMITTED')
                throw err;
            if (providerStarted) {
                await this.commit({
                    organizationId: params.organizationId,
                    referenceId: ref,
                    idempotencyKey: commitKey,
                    featureCode: params.featureCode,
                    reason: params.reason ?? 'Commit after provider started',
                    metadata: params.metadata,
                }).catch(() => undefined);
            }
            else {
                await this.release({
                    organizationId: params.organizationId,
                    referenceId: ref,
                    idempotencyKey: `${ref}:release:${Date.now()}`,
                    reason: params.reason ?? 'Release — provider chưa chạy',
                    metadata: params.metadata,
                }).catch(() => undefined);
                if (resource)
                    await policy.release(params.organizationId, resource, ref);
            }
            throw err;
        }
    }
    async creditIn(params, type, opts, existingTx) {
        this.assertPositiveAmount(params.amount, 'amount');
        this.requireIdempotencyKey(params.idempotencyKey);
        const run = async (tx) => {
            const walletEarly = await this.lockWallet(tx, params.organizationId);
            const existing = await this.findByIdempotency(tx, params.organizationId, params.idempotencyKey);
            if (existing) {
                return {
                    transactionId: existing.id,
                    idempotent: true,
                    balance: this.snapshot(walletEarly),
                };
            }
            const wallet = walletEarly;
            const balanceBefore = Number(wallet.balance);
            const data = {
                balance: this.decimal(balanceBefore + params.amount),
            };
            if (opts.trackLifetimeEarned) {
                data.lifetimeEarned = this.decimal(Number(wallet.lifetimeEarned) + params.amount);
            }
            const updated = await tx.creditWallet.update({ where: { id: wallet.id }, data });
            try {
                const txn = await tx.creditTransaction.create({
                    data: {
                        organizationId: params.organizationId,
                        walletId: wallet.id,
                        type,
                        amount: this.decimal(params.amount),
                        balanceBefore: this.decimal(balanceBefore),
                        balanceAfter: updated.balance,
                        reservedAfter: updated.reservedBalance,
                        reason: params.reason,
                        referenceId: params.referenceId,
                        idempotencyKey: params.idempotencyKey,
                        metadata: {
                            ...(params.metadata ?? {}),
                            ...(params.source ? { source: params.source } : {}),
                        },
                        source: params.source,
                        userId: params.userId,
                        subscriptionId: params.subscriptionId,
                        paymentId: params.paymentId,
                    },
                });
                return {
                    transactionId: txn.id,
                    idempotent: false,
                    balance: this.snapshot({ ...updated, giftBalance: wallet.giftBalance }),
                };
            }
            catch (err) {
                this.throwIdempotentConflict(params.idempotencyKey, err);
            }
        };
        if (existingTx)
            return run(existingTx);
        return this.prisma
            .$transaction(run)
            .catch((err) => this.resolveIdempotentAfterRollback(params.organizationId, params.idempotencyKey, err));
    }
    async debitOut(params, type, opts, existingTx) {
        this.assertPositiveAmount(params.amount, 'amount');
        this.requireIdempotencyKey(params.idempotencyKey);
        const run = async (tx) => {
            // Lock first, then re-check idempotency under row lock (same pattern as creditIn/reserve).
            const walletEarly = await this.lockWallet(tx, params.organizationId);
            const existing = await this.findByIdempotency(tx, params.organizationId, params.idempotencyKey);
            if (existing) {
                return {
                    transactionId: existing.id,
                    idempotent: true,
                    balance: this.snapshot(walletEarly),
                };
            }
            const wallet = walletEarly;
            const balance = Number(wallet.balance);
            if (opts.fromBalance && balance < params.amount) {
                throw new CreditError('INSUFFICIENT_CREDITS', 'Không đủ AI Credit', {
                    required: params.amount,
                    available: balance,
                });
            }
            const giftAllocations = await (0, gift_credit_1.takeGiftCredits)(tx, params.organizationId, params.amount, this.now());
            const giftAmount = giftAllocations.reduce((sum, a) => sum + a.amount, 0);
            const data = {
                balance: this.decimal(balance - params.amount),
                planBalance: this.decimal(Math.max(0, Number(wallet.planBalance) - (params.amount - giftAmount))),
            };
            if (opts.trackLifetimeUsed) {
                data.lifetimeUsed = this.decimal(Number(wallet.lifetimeUsed) + params.amount);
            }
            const updated = await tx.creditWallet.update({ where: { id: wallet.id }, data });
            try {
                const txn = await tx.creditTransaction.create({
                    data: {
                        organizationId: params.organizationId,
                        walletId: wallet.id,
                        type,
                        amount: this.decimal(params.amount),
                        balanceAfter: updated.balance,
                        reservedAfter: updated.reservedBalance,
                        reason: params.reason,
                        referenceId: params.referenceId,
                        idempotencyKey: params.idempotencyKey,
                        featureCode: params.featureCode,
                        metadata: {
                            ...(params.metadata ?? {}),
                            giftCreditAllocations: giftAllocations,
                        },
                    },
                });
                return {
                    transactionId: txn.id,
                    idempotent: false,
                    balance: this.snapshot({
                        ...updated,
                        giftBalance: Math.max(0, Number(wallet.giftBalance ?? 0) - giftAmount),
                    }),
                };
            }
            catch (err) {
                this.throwIdempotentConflict(params.idempotencyKey, err);
            }
        };
        if (existingTx)
            return run(existingTx);
        return this.prisma
            .$transaction(run)
            .catch((err) => this.resolveIdempotentAfterRollback(params.organizationId, params.idempotencyKey, err));
    }
    async ensureWallet(organizationId, tx) {
        const client = tx ?? this.prisma;
        const existing = await client.creditWallet.findUnique({ where: { organizationId } });
        if (existing)
            return existing;
        if (tx) {
            return tx.creditWallet.create({ data: { organizationId, balance: 0 } });
        }
        return this.prisma.creditWallet.upsert({
            where: { organizationId },
            update: {},
            create: { organizationId, balance: 0 },
        });
    }
    async lockWallet(tx, organizationId) {
        // Also serialize the first request, when no wallet row exists yet.
        const walletId = (0, node_crypto_1.randomUUID)();
        await tx.$executeRaw `INSERT INTO credit_wallets(id, organization_id, updated_at) VALUES (${walletId}, ${organizationId}, NOW()) ON CONFLICT(organization_id) DO NOTHING`;
        await tx.$executeRaw `SELECT id FROM credit_wallets WHERE organization_id = ${organizationId} FOR UPDATE`;
        let wallet = await tx.creditWallet.findUnique({ where: { organizationId } });
        if (!wallet) {
            wallet = await tx.creditWallet.create({ data: { organizationId, balance: 0 } });
            await tx.$executeRaw `SELECT id FROM credit_wallets WHERE organization_id = ${organizationId} FOR UPDATE`;
            wallet = await tx.creditWallet.findUniqueOrThrow({ where: { organizationId } });
        }
        const refreshed = await this.syncMonthlyPlanCredits(tx, wallet);
        return (0, gift_credit_1.syncGiftCreditWallet)(tx, refreshed, this.now());
    }
    /** Lazy monthly refresh under the wallet lock: no cron and no advance annual grant. */
    async syncMonthlyPlanCredits(tx, wallet) {
        const now = this.now();
        const sub = await tx.subscription.findFirst({
            where: {
                organizationId: wallet.organizationId,
                status: 'ACTIVE',
                currentPeriodStart: { lte: now },
                currentPeriodEnd: { gt: now },
            },
            include: { plan: true },
            orderBy: { currentPeriodEnd: 'desc' },
        });
        const definition = (0, shared_1.planDefinition)(sub?.plan.code);
        const period = sub && definition ? (0, shared_1.currentBillingMonth)(sub.currentPeriodStart, now) : null;
        const key = sub && period ? `${sub.id}:${period.start.toISOString()}` : null;
        if (wallet.planPeriodKey === key) {
            if (!key || !definition || !sub)
                return wallet;
            const original = await tx.creditTransaction.findUnique({
                where: {
                    organizationId_idempotencyKey: {
                        organizationId: wallet.organizationId,
                        idempotencyKey: `plan-month:${key}`,
                    },
                },
            });
            if (!original)
                return wallet;
            if (Number(original.amount) >= definition.monthlyCredits)
                return wallet;
            const previous = await tx.creditTransaction.aggregate({
                where: {
                    organizationId: wallet.organizationId,
                    referenceId: key,
                    source: 'PLAN_MONTHLY_UPGRADE',
                },
                _sum: { amount: true },
            });
            const delta = definition.monthlyCredits - Number(original.amount) - Number(previous._sum.amount || 0);
            if (delta <= 0)
                return wallet;
            // Increase only the current month's allowance; spent/purchased credit stays intact.
            const upgraded = await tx.creditWallet.update({
                where: { id: wallet.id },
                data: {
                    balance: { increment: delta },
                    planBalance: { increment: delta },
                    lifetimeEarned: { increment: delta },
                },
            });
            await tx.creditTransaction.create({
                data: {
                    organizationId: wallet.organizationId,
                    walletId: wallet.id,
                    type: client_1.CreditTransactionType.GRANT,
                    amount: this.decimal(delta),
                    balanceAfter: upgraded.balance,
                    reservedAfter: upgraded.reservedBalance,
                    idempotencyKey: `plan-allowance:${key}:${definition.monthlyCredits}`,
                    referenceId: key,
                    subscriptionId: sub.id,
                    source: 'PLAN_MONTHLY_UPGRADE',
                    reason: 'Tăng hạn mức credit tháng',
                    metadata: { planCode: sub.plan.code, monthlyAllowance: definition.monthlyCredits },
                },
            });
            return upgraded;
        }
        const expired = Number(wallet.planBalance);
        const alreadyGranted = key
            ? await tx.creditTransaction.findUnique({
                where: {
                    organizationId_idempotencyKey: {
                        organizationId: wallet.organizationId,
                        idempotencyKey: `plan-month:${key}`,
                    },
                },
            })
            : null;
        const credits = alreadyGranted ? 0 : (definition?.monthlyCredits ?? 0);
        const balance = Number(wallet.balance) - expired + credits;
        const updated = await tx.creditWallet.update({
            where: { id: wallet.id },
            data: {
                balance: this.decimal(balance),
                planBalance: this.decimal(credits),
                planPeriodKey: key,
                lifetimeEarned: { increment: credits },
            },
        });
        if (expired > 0)
            await tx.creditTransaction.create({
                data: {
                    organizationId: wallet.organizationId,
                    walletId: wallet.id,
                    type: client_1.CreditTransactionType.ADMIN_ADJUST,
                    amount: this.decimal(expired),
                    balanceAfter: this.decimal(Number(wallet.balance) - expired),
                    reservedAfter: wallet.reservedBalance,
                    idempotencyKey: `plan-expire:${wallet.planPeriodKey}`,
                    reason: 'Credit theo gói hết kỳ tháng',
                    metadata: { delta: -expired, source: 'PLAN_EXPIRY' },
                },
            });
        if (credits > 0 && key)
            await tx.creditTransaction.create({
                data: {
                    organizationId: wallet.organizationId,
                    walletId: wallet.id,
                    type: client_1.CreditTransactionType.GRANT,
                    amount: this.decimal(credits),
                    balanceAfter: updated.balance,
                    reservedAfter: updated.reservedBalance,
                    idempotencyKey: `plan-month:${key}`,
                    subscriptionId: sub.id,
                    reason: `Credit tháng gói ${definition.name}`,
                    source: 'PLAN_MONTHLY',
                    metadata: { planCode: sub.plan.code, expiresAt: period.end.toISOString() },
                },
            });
        return updated;
    }
    async findByIdempotency(tx, organizationId, idempotencyKey) {
        return tx.creditTransaction.findUnique({
            where: { organizationId_idempotencyKey: { organizationId, idempotencyKey } },
        });
    }
    throwIdempotentConflict(idempotencyKey, err) {
        if (isPrismaUniqueViolation(err) || err instanceof CreditIdempotentConflictError) {
            throw new CreditIdempotentConflictError(idempotencyKey);
        }
        throw err;
    }
    async resolveIdempotentAfterRollback(organizationId, idempotencyKey, err) {
        if (!(err instanceof CreditIdempotentConflictError) && !isPrismaUniqueViolation(err)) {
            throw err;
        }
        const existing = await this.prisma.creditTransaction.findUnique({
            where: { organizationId_idempotencyKey: { organizationId, idempotencyKey } },
        });
        if (!existing)
            throw err;
        const wallet = await this.prisma.creditWallet.findUniqueOrThrow({ where: { organizationId } });
        return { transactionId: existing.id, idempotent: true, balance: this.snapshot(wallet) };
    }
    async findOpenReserve(tx, organizationId, referenceId) {
        const reserve = await tx.creditTransaction.findFirst({
            where: { organizationId, referenceId, type: client_1.CreditTransactionType.RESERVE },
            orderBy: { createdAt: 'desc' },
        });
        if (!reserve)
            return null;
        const settled = await tx.creditTransaction.findFirst({
            where: {
                organizationId,
                referenceId,
                type: { in: [client_1.CreditTransactionType.USAGE, client_1.CreditTransactionType.RELEASE] },
                createdAt: { gte: reserve.createdAt },
            },
        });
        return settled ? null : reserve;
    }
    snapshot(wallet) {
        const balance = Number(wallet.balance);
        const reservedBalance = Number(wallet.reservedBalance);
        return {
            organizationId: wallet.organizationId,
            balance,
            reservedBalance,
            available: Math.max(0, balance),
            lifetimeEarned: Number(wallet.lifetimeEarned),
            lifetimeUsed: Number(wallet.lifetimeUsed),
            planBalance: Number(wallet.planBalance),
            purchasedBalance: Math.max(0, balance - Number(wallet.planBalance) - Number(wallet.giftBalance ?? 0)),
            giftBalance: Number(wallet.giftBalance ?? 0),
        };
    }
    decimal(value) {
        return new client_1.Prisma.Decimal(value);
    }
    assertPositiveAmount(amount, field) {
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new CreditError('INVALID_AMOUNT', `${field} phải là số dương`);
        }
    }
    requireIdempotencyKey(key) {
        if (!key?.trim())
            throw new CreditError('INVALID_IDEMPOTENCY', 'idempotencyKey là bắt buộc');
    }
    requireReferenceId(referenceId) {
        if (!referenceId?.trim())
            throw new CreditError('INVALID_REFERENCE', 'referenceId là bắt buộc');
    }
}
exports.CreditLedger = CreditLedger;
//# sourceMappingURL=credit-ledger.js.map