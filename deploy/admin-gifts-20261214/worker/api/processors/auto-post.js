"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.processAutoPostPublish = processAutoPostPublish;
exports.processAutoPostScheduledScan = processAutoPostScheduledScan;
const database_1 = require("@marketingspa/database");
const database_2 = require("@marketingspa/database");
const auto_post_publish_1 = require("../lib/auto-post-publish");
const auto_post_publish_errors_1 = require("../lib/auto-post-publish-errors");
const auto_post_publish_lock_1 = require("../lib/auto-post-publish-lock");
async function processAutoPostPublish(job, redis) {
    const { postId, userId, organizationId } = job.data;
    if (!organizationId?.trim()) {
        throw new Error('Job auto-post thiếu organizationId');
    }
    const owner = `job:${job.id ?? 'unknown'}:${process.pid}`;
    let lockKey = null;
    if (redis) {
        const lock = await (0, auto_post_publish_lock_1.acquireAutoPostPublishLock)(redis, organizationId, postId, owner);
        if (!lock.ok) {
            return { skipped: true, reason: 'locked' };
        }
        lockKey = lock.key;
    }
    try {
        const post = await database_2.prisma.autoPost.findFirst({
            where: { id: postId, userId, organizationId },
        });
        if (!post)
            return { skipped: true, reason: 'not_found' };
        // Idempotent: đã đăng rồi thì không gọi Graph lại
        if (post.status === database_1.AutoPostStatus.PUBLISHED && post.facebookPostId) {
            return { ok: true, facebookPostId: post.facebookPostId, idempotent: true };
        }
        if (post.status !== database_1.AutoPostStatus.SCHEDULED) {
            return { skipped: true, reason: 'not_scheduled' };
        }
        if (!post.approvedAt) {
            await database_2.prisma.autoPost.update({
                where: { id: postId },
                data: { status: database_1.AutoPostStatus.FAILED, errorMessage: 'Bài chưa được duyệt' },
            });
            return { skipped: true, reason: 'not_approved' };
        }
        if (!post.fanpageId || !post.caption?.trim()) {
            await database_2.prisma.autoPost.update({
                where: { id: postId },
                data: { status: database_1.AutoPostStatus.FAILED, errorMessage: 'Thiếu Fanpage hoặc nội dung' },
            });
            return { skipped: true, reason: 'invalid_post' };
        }
        const claimed = await database_2.prisma.autoPost.updateMany({
            where: {
                id: postId,
                userId,
                organizationId,
                status: database_1.AutoPostStatus.SCHEDULED,
                facebookPostId: null,
            },
            data: { status: database_1.AutoPostStatus.PUBLISHING },
        });
        if (claimed.count !== 1) {
            return { skipped: true, reason: 'already_claimed' };
        }
        try {
            await require("@marketingspa/database").assertGiftProductFeature(require("@marketingspa/database").prisma,organizationId,"content_auto_post");
const page = await database_2.prisma.autoPostFacebookPage.findFirst({
                where: {
                    id: post.fanpageId,
                    userId,
                    connection: { organizationId },
                },
                include: { connection: true },
            });
            if (!page)
                throw new Error('Fanpage không tồn tại');
            const conn = page.connection;
            if (conn.status === database_1.AutoPostFacebookConnectionStatus.DISCONNECTED ||
                conn.status === database_1.AutoPostFacebookConnectionStatus.ERROR) {
                throw new Error('NEEDS_RECONNECT: Kết nối Facebook chưa sẵn sàng — vui lòng kết nối lại Fanpage');
            }
            if (conn.status === database_1.AutoPostFacebookConnectionStatus.TOKEN_EXPIRED ||
                (conn.tokenExpiresAt && conn.tokenExpiresAt.getTime() < Date.now())) {
                await database_2.prisma.autoPostFacebookConnection.update({
                    where: { id: conn.id },
                    data: {
                        status: database_1.AutoPostFacebookConnectionStatus.TOKEN_EXPIRED,
                        lastError: 'NEEDS_RECONNECT: Token Facebook đã hết hạn',
                    },
                });
                throw new Error('NEEDS_RECONNECT: Token Facebook đã hết hạn — vui lòng kết nối lại');
            }
            const gate = await Promise.resolve().then(() => __importStar(require('../lib/meta-enforcement-gate')));
            const restrictionFile = process.env.META_FACEBOOK_RESTRICTION_FILE || gate.DEFAULT_RESTRICTION_FILE;
            gate.assertStoredFacebookTokenAllowed(conn.scopes, (key) => process.env[key], gate.loadRestrictionState(restrictionFile));
            const isEnv = conn.scopes?.includes('env_page_token');
            if (!isEnv && !conn.scopes?.includes('pages_manage_posts')) {
                throw new Error('MISSING_PERMISSION: pages_manage_posts');
            }
            const accessToken = (0, auto_post_publish_1.decryptSecret)(page.encryptedPageAccessToken);
            const published = await (0, auto_post_publish_1.publishToFacebookPage)(page.pageId, accessToken, {
                message: post.caption.trim(),
                link: post.linkUrl ?? undefined,
                imageUrl: post.imageUrl ?? undefined,
            });
            await database_2.prisma.autoPost.update({
                where: { id: postId },
                data: {
                    status: database_1.AutoPostStatus.PUBLISHED,
                    publishedAt: new Date(),
                    facebookPostId: published.id,
                    facebookPermalink: published.permalinkUrl,
                    errorMessage: null,
                },
            });
            await database_2.prisma.autoPostPublishLog.create({
                data: {
                    userId,
                    postId,
                    action: 'scheduled_publish',
                    status: 'success',
                    facebookPostId: published.id,
                },
            });
            return { ok: true, facebookPostId: published.id };
        }
        catch (e) {
            const raw = e instanceof Error ? e.message : 'Đăng bài thất bại';
            const msg = (0, auto_post_publish_errors_1.sanitizePublishErrorMessage)(raw);
            const display = (0, auto_post_publish_errors_1.friendlyPublishError)(msg);
            await database_2.prisma.autoPostApiLog.create({
                data: { userId, postId, action: 'scheduled_publish', message: msg },
            });
            await database_2.prisma.autoPost.update({
                where: { id: postId },
                data: { status: database_1.AutoPostStatus.FAILED, errorMessage: msg },
            });
            await database_2.prisma.autoPostPublishLog.create({
                data: {
                    userId,
                    postId,
                    action: 'scheduled_publish',
                    status: 'failed',
                    errorMessage: msg,
                },
            });
            // Lỗi vĩnh viễn (token/quyền/media): không throw → BullMQ không retry vô hạn
            if ((0, auto_post_publish_errors_1.isPermanentPublishError)(msg) || (0, auto_post_publish_errors_1.isPermanentPublishError)(display)) {
                return { failed: true, permanent: true, error: msg };
            }
            throw e;
        }
    }
    finally {
        if (redis && lockKey) {
            await (0, auto_post_publish_lock_1.releaseAutoPostPublishLock)(redis, lockKey, owner).catch(() => undefined);
        }
    }
}
async function processAutoPostScheduledScan(redis) {
    const due = await database_2.prisma.autoPost.findMany({
        where: {
            status: database_1.AutoPostStatus.SCHEDULED,
            scheduledAt: { lte: new Date() },
            approvedAt: { not: null },
        },
        take: 20,
    });
    let processed = 0;
    for (const post of due) {
        try {
            await processAutoPostPublish({
                id: `scan-${post.id}`,
                data: {
                    postId: post.id,
                    userId: post.userId,
                    organizationId: post.organizationId,
                },
            }, redis);
            processed++;
        }
        catch {
            /* logged */
        }
    }
    return { due: due.length, processed };
}
//# sourceMappingURL=auto-post.js.map