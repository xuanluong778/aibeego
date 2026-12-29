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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ChatbotCskhService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatbotCskhService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const database_1 = require("@marketingspa/database");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const chatbot_constants_1 = require("./utils/chatbot-constants");
const chatbot_fanpage_bot_util_1 = require("./utils/chatbot-fanpage-bot.util");
const token_security_util_1 = require("../common/utils/token-security.util");
const encryption_util_1 = require("../common/utils/encryption.util");
const chatbot_fb_errors_1 = require("./utils/chatbot-fb-errors");
const chatbot_facebook_webhook_service_1 = require("./chatbot-facebook-webhook.service");
const shared_1 = require("@marketingspa/shared");
const shared_2 = require("@marketingspa/shared");
const channel_connections_service_1 = require("../messaging/channel-connections.service");
const rag_kb_service_1 = require("../rag-kb/rag-kb.service");
const events_gateway_1 = require("../events/events.gateway");
const MAX_BOTS = 10;
const MAX_CHANNELS = 30;
let ChatbotCskhService = class ChatbotCskhService {
    static { ChatbotCskhService_1 = this; }
    prisma;
    config;
    facebookWebhook;
    channelConnections;
    events;
    ragKb;
    logger = new common_1.Logger(ChatbotCskhService_1.name);
    constructor(prisma, config, facebookWebhook, channelConnections, events, ragKb) {
        this.prisma = prisma;
        this.config = config;
        this.facebookWebhook = facebookWebhook;
        this.channelConnections = channelConnections;
        this.events = events;
        this.ragKb = ragKb;
    }
    appBaseUrl() {
        return (this.config.get('NEXT_PUBLIC_APP_URL') ??
            this.config.get('APP_BASE_URL') ??
            'http://localhost:3000');
    }
    apiBaseUrl() {
        return (this.config.get('CHATBOT_PUBLIC_API_URL') ??
            this.config.get('NEXT_PUBLIC_API_URL') ??
            this.config.get('API_BASE_URL') ??
            'http://localhost:4000');
    }
    embedApiUrl(websiteUrl) {
        const tunnel = this.config.get('CHATBOT_TUNNEL_URL')?.trim();
        if (tunnel)
            return tunnel.replace(/\/$/, '');
        return (0, chatbot_constants_1.resolveEmbedApiUrl)(websiteUrl, {
            explicitUrl: this.config.get('CHATBOT_PUBLIC_API_URL'),
            fallbackUrl: this.apiBaseUrl(),
            proxyPath: this.config.get('CHATBOT_PROXY_PATH') ?? 'chatbot-api',
        });
    }
    async getOverview(organizationId) {
        const [bots, kbDocs, channels, conversations, leadsToday, usage] = await Promise.all([
            this.prisma.chatbotBot.findMany({ where: { organizationId } }),
            this.prisma.ragKbDocument.count({ where: { organizationId } }),
            this.prisma.chatbotChannel.count({ where: { organizationId } }),
            this.prisma.chatbotConversation.count({ where: { organizationId } }),
            this.prisma.chatbotLead.count({
                where: {
                    organizationId,
                    createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
                },
            }),
            this.getUsageSnapshot(organizationId),
        ]);
        return {
            botsTotal: bots.length,
            botsActive: bots.filter((b) => b.status === database_1.ChatbotBotStatus.ACTIVE).length,
            sourcesTotal: kbDocs,
            channelsTotal: channels,
            conversationsTotal: conversations,
            leadsToday,
            monthlyRepliesUsed: usage.used,
            monthlyReplyLimit: usage.limit,
            repliesRemaining: usage.remaining,
        };
    }
    async listBots(organizationId) {
        const bots = await this.prisma.chatbotBot.findMany({
            where: { organizationId },
            orderBy: { updatedAt: 'desc' },
        });
        return bots.map((b) => this.enrichBot(b));
    }
    async getBot(organizationId, id) {
        const bot = await this.findBotOrThrow(organizationId, id);
        return this.enrichBot(bot);
    }
    async createBot(organizationId, dto) {
        const count = await this.prisma.chatbotBot.count({ where: { organizationId } });
        if (count >= MAX_BOTS) {
            throw new common_1.BadRequestException(`Tối đa ${MAX_BOTS} chatbot.`);
        }
        await this.validateKnowledgeBaseId(organizationId, dto.knowledgeBaseId);
        const bot = await this.prisma.chatbotBot.create({
            data: {
                organizationId,
                botName: dto.botName,
                websiteUrl: dto.websiteUrl,
                businessName: dto.businessName,
                industry: dto.industry,
                hotline: dto.hotline,
                mainServices: dto.mainServices,
                consultationTone: dto.consultationTone ?? 'friendly',
                greeting: dto.greeting,
                allowedDomains: dto.allowedDomains,
                status: dto.status ?? database_1.ChatbotBotStatus.DRAFT,
                knowledgeBaseId: dto.knowledgeBaseId ?? undefined,
            },
        });
        await this.prisma.chatbotChannel.create({
            data: {
                organizationId,
                botId: bot.id,
                name: 'Website Widget',
                channelType: 'WEBSITE_WIDGET',
                status: 'PENDING',
            },
        });
        return this.enrichBot(bot);
    }
    async updateBot(organizationId, id, dto) {
        await this.findBotOrThrow(organizationId, id);
        if (dto.knowledgeBaseId !== undefined) {
            await this.validateKnowledgeBaseId(organizationId, dto.knowledgeBaseId);
        }
        const bot = await this.prisma.chatbotBot.update({
            where: { id },
            data: dto,
        });
        return this.enrichBot(bot);
    }
    async deleteBot(organizationId, id) {
        await this.findBotOrThrow(organizationId, id);
        await this.prisma.chatbotBot.delete({ where: { id } });
        return { success: true };
    }
    async getEmbedCode(organizationId, id) {
        const bot = await this.findBotOrThrow(organizationId, id);
        const apiUrl = this.embedApiUrl(bot.websiteUrl);
        return {
            botId: bot.id,
            embedCode: (0, chatbot_constants_1.buildEmbedCode)(bot.id, apiUrl),
            widgetUrl: `${apiUrl}/chatbot/widget.js`,
            publicApiUrl: `${apiUrl}/api/v1/chatbot-cskh/public`,
            proxyRequired: (() => {
                try {
                    return new URL(apiUrl).protocol === 'https:';
                }
                catch {
                    return false;
                }
            })(),
        };
    }
    async listKnowledge(_organizationId, _botId) {
        throw new common_1.BadRequestException('Tab Kiến thức đã được thay bằng Knowledge Base (Settings). Quản lý tại /settings/knowledge-base.');
    }
    async createKnowledge(_organizationId, _dto) {
        throw new common_1.BadRequestException('Không còn upload kiến thức tại Chatbot CSKH. Dùng Knowledge Base trong Settings.');
    }
    async deleteKnowledge(_organizationId, _id) {
        throw new common_1.BadRequestException('Nguồn kiến thức cũ đã ngừng. Xóa tài liệu tại Knowledge Base trong Settings.');
    }
    /**
     * @deprecated Dùng Knowledge Base (Settings) để upload sơ đồ tri thức.
     */
    async uploadKnowledgeDiagram(_organizationId, _params) {
        throw new common_1.BadRequestException('Upload sơ đồ tri thức đã chuyển sang Knowledge Base (Settings).');
    }
    /**
     * @deprecated Dùng Knowledge Base (Settings) để import URL.
     */
    async crawlKnowledgeFromUrl(_organizationId, _dto) {
        throw new common_1.BadRequestException('Quét website đã chuyển sang Knowledge Base (Settings).');
    }
    async listChannels(organizationId) {
        return this.prisma.chatbotChannel.findMany({
            where: { organizationId },
            include: { bot: { select: { id: true, botName: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
    async createChannel(organizationId, dto) {
        const count = await this.prisma.chatbotChannel.count({ where: { organizationId } });
        if (count >= MAX_CHANNELS) {
            throw new common_1.BadRequestException(`Tối đa ${MAX_CHANNELS} kênh.`);
        }
        if (dto.botId)
            await this.findBotOrThrow(organizationId, dto.botId);
        return this.prisma.chatbotChannel.create({
            data: {
                organizationId,
                botId: dto.botId,
                name: dto.name,
                channelType: dto.channelType,
                status: 'PENDING',
            },
            include: { bot: { select: { id: true, botName: true } } },
        });
    }
    async attachZaloOaToBot(organizationId, dto) {
        const bot = await this.findBotOrThrow(organizationId, dto.botId);
        const connection = await this.prisma.messagingChannelConnection.findFirst({
            where: {
                organizationId,
                channel: database_1.MessageChannel.ZALO,
                providerKind: database_1.MessagingProviderKind.ZALO_OA,
                ...(dto.connectionId
                    ? { id: dto.connectionId }
                    : dto.accountRef
                        ? { accountRef: dto.accountRef }
                        : {}),
                status: 'ACTIVE',
                isPaused: false,
            },
            orderBy: { updatedAt: 'desc' },
        });
        if (!connection) {
            throw new common_1.NotFoundException('Không tìm thấy Zalo OA ACTIVE trong tổ chức — kết nối OA trước tại Zalo Marketing / Cài đặt');
        }
        const prevMeta = connection.metadata || {};
        await this.prisma.messagingChannelConnection.update({
            where: { id: connection.id },
            data: {
                metadata: {
                    ...prevMeta,
                    botId: bot.id,
                },
            },
        });
        const existingChannel = await this.prisma.chatbotChannel.findFirst({
            where: {
                organizationId,
                botId: bot.id,
                channelType: 'ZALO',
            },
        });
        const channelConfig = {
            accountRef: connection.accountRef,
            connectionId: connection.id,
            oaName: connection.displayName || connection.accountRef,
        };
        let channel = existingChannel;
        if (existingChannel) {
            channel = await this.prisma.chatbotChannel.update({
                where: { id: existingChannel.id },
                data: {
                    name: connection.displayName || 'Zalo OA',
                    status: 'CONNECTED',
                    config: channelConfig,
                },
            });
        }
        else {
            channel = await this.prisma.chatbotChannel.create({
                data: {
                    organizationId,
                    botId: bot.id,
                    name: connection.displayName || 'Zalo OA',
                    channelType: 'ZALO',
                    status: 'CONNECTED',
                    config: channelConfig,
                },
            });
        }
        return {
            success: true,
            bot: { id: bot.id, botName: bot.botName },
            oa: {
                connectionId: connection.id,
                accountRef: connection.accountRef,
                oaName: connection.displayName,
                status: connection.status,
            },
            channel: { id: channel.id, status: channel.status },
        };
    }
    async deleteChannel(organizationId, id) {
        const row = await this.prisma.chatbotChannel.findFirst({
            where: { id, organizationId },
        });
        if (!row)
            throw new common_1.NotFoundException('Không tìm thấy kênh');
        await this.prisma.chatbotChannel.delete({ where: { id } });
        return { success: true };
    }
    isInboundMessage(m) {
        if (m.direction === 'INBOUND')
            return true;
        if (m.direction === 'OUTBOUND')
            return false;
        if (m.senderType === 'CUSTOMER')
            return true;
        return m.role === 'user';
    }
    /** Unread = tin inbound sau staffReadAt (PostgreSQL là source of truth). */
    unreadInboundMessages(messages, staffReadAt) {
        const cutoff = staffReadAt?.getTime() ?? 0;
        return (messages || []).filter((m) => this.isInboundMessage(m) && m.createdAt.getTime() > cutoff);
    }
    /** Throttle Meta profile/picture maintenance so inbox list is never blocked. */
    inboxMaintenanceAt = new Map();
    static INBOX_MAINTENANCE_TTL_MS = 90_000;
    scheduleInboxProfileMaintenance(organizationId) {
        const now = Date.now();
        const last = this.inboxMaintenanceAt.get(organizationId) ?? 0;
        if (now - last < ChatbotCskhService_1.INBOX_MAINTENANCE_TTL_MS)
            return;
        this.inboxMaintenanceAt.set(organizationId, now);
        void this.backfillMessengerProfiles(organizationId, 6).catch((e) => this.logger.warn(`backfillMessengerProfiles: ${e instanceof Error ? e.message : String(e)}`));
    }
    encodeInboxCursor(row) {
        return Buffer.from(`${row.updatedAt.toISOString()}|${row.id}`, 'utf8').toString('base64url');
    }
    decodeInboxCursor(cursor) {
        try {
            const raw = Buffer.from(cursor, 'base64url').toString('utf8');
            const sep = raw.lastIndexOf('|');
            if (sep <= 0)
                return null;
            const iso = raw.slice(0, sep);
            const id = raw.slice(sep + 1);
            const updatedAt = new Date(iso);
            if (!id || Number.isNaN(updatedAt.getTime()))
                return null;
            return { updatedAt, id };
        }
        catch {
            return null;
        }
    }
    /**
     * Danh sách hội thoại inbox — chỉ last message + unread count (SQL).
     * Không await Graph API; pagination cursor theo updatedAt+id.
     */
    async listConversations(organizationId, limit = 25, cursor, opts) {
        this.scheduleInboxProfileMaintenance(organizationId);
        const maxLimit = opts?.maxLimit ?? 200;
        const take = Math.min(Math.max(Number(limit) || 25, 1), maxLimit);
        const decoded = cursor ? this.decodeInboxCursor(cursor) : null;
        const botId = opts?.botId?.trim() || null;
        const channel = this.normalizeInboxChannel(opts?.channel);
        const channelId = opts?.channelId?.trim() || null;
        // Không chọn Project → không trả hộp thư chung (tránh trộn)
        if (!botId) {
            return { items: [], nextCursor: null, hasMore: false, requiresBotId: true };
        }
        const scopeWhere = {
            organizationId,
            botId,
            ...(channel ? { channel } : {}),
            ...(channelId
                ? channel === 'website' || (!channel && channelId.includes('.'))
                    ? {
                        OR: [
                            { channelRef: channelId },
                            { channelRef: { endsWith: channelId } },
                            { channelRef: `www.${channelId}` },
                        ],
                    }
                    : { channelRef: channelId }
                : {}),
        };
        const rows = await this.prisma.chatbotConversation.findMany({
            where: {
                ...scopeWhere,
                ...(decoded
                    ? {
                        OR: [
                            { updatedAt: { lt: decoded.updatedAt } },
                            {
                                AND: [{ updatedAt: decoded.updatedAt }, { id: { lt: decoded.id } }],
                            },
                        ],
                    }
                    : {}),
            },
            include: {
                bot: { select: { id: true, botName: true } },
                messages: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
            orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
            take: take + 1,
        });
        const hasMore = rows.length > take;
        const pageRows = hasMore ? rows.slice(0, take) : rows;
        const unreadCounts = await this.countUnreadByConversationIds(organizationId, pageRows.map((r) => r.id));
        const pageIds = [
            ...new Set(pageRows
                .filter((r) => r.channel === 'facebook' && r.channelRef)
                .map((r) => r.channelRef)),
        ];
        const pages = pageIds.length
            ? await this.prisma.chatbotFacebookPage.findMany({
                where: { organizationId, botId, pageId: { in: pageIds } },
                select: { pageId: true, pageName: true, pagePictureUrl: true },
            })
            : [];
        const pageMap = new Map(pages.map((p) => [p.pageId, p]));
        const oaRefs = [
            ...new Set(pageRows
                .filter((r) => r.channel === 'zalo' && r.channelRef)
                .map((r) => r.channelRef)),
        ];
        const oaRows = oaRefs.length
            ? await this.prisma.messagingChannelConnection.findMany({
                where: {
                    organizationId,
                    channel: database_1.MessageChannel.ZALO,
                    providerKind: database_1.MessagingProviderKind.ZALO_OA,
                    accountRef: { in: oaRefs },
                },
                select: { accountRef: true, displayName: true, metadata: true },
            })
            : [];
        const oaMap = new Map(oaRows.map((o) => [
            o.accountRef,
            {
                accountRef: o.accountRef,
                oaName: o.displayName,
                avatarUrl: typeof o.metadata?.avatar === 'string'
                    ? String(o.metadata.avatar).slice(0, 2000)
                    : null,
            },
        ]));
        const items = pageRows.map((c) => this.serializeConversation(c, pageMap.get(c.channelRef || ''), false, {
            unreadMessageCount: unreadCounts.get(c.id) ?? 0,
            zaloOa: oaMap.get(c.channelRef || '') || null,
        }));
        const last = pageRows[pageRows.length - 1];
        return {
            items,
            nextCursor: hasMore && last ? this.encodeInboxCursor(last) : null,
            hasMore,
            requiresBotId: false,
        };
    }
    /**
     * Badge header + dropdown — scope theo Project/Bot (+ channel).
     * Trả thêm unreadByBot để UI badge từng Project.
     */
    async getUnreadInboxSummary(organizationId, limit = 15, opts) {
        const take = Math.min(Math.max(limit, 1), 40);
        const botId = opts?.botId?.trim() || null;
        const channel = this.normalizeInboxChannel(opts?.channel);
        const channelId = opts?.channelId?.trim() || null;
        const scopeWhere = {
            organizationId,
            lastUserMessageAt: { not: null },
            ...(botId ? { botId } : {}),
            ...(channel ? { channel } : {}),
            ...(channelId ? { channelRef: channelId } : {}),
        };
        const rows = await this.prisma.chatbotConversation.findMany({
            where: scopeWhere,
            select: {
                id: true,
                botId: true,
                visitorName: true,
                visitorAvatarUrl: true,
                channel: true,
                channelRef: true,
                externalUserId: true,
                lastUserMessageAt: true,
            },
            orderBy: { lastUserMessageAt: 'desc' },
            take: botId ? 150 : 300,
        });
        const unreadCounts = await this.countUnreadByConversationIds(organizationId, rows.map((r) => r.id));
        const unreadRows = rows.filter((r) => (unreadCounts.get(r.id) ?? 0) > 0);
        const unreadByBot = {};
        const unreadByChannel = {};
        let unreadCount = 0;
        for (const r of unreadRows) {
            const n = unreadCounts.get(r.id) ?? 0;
            unreadCount += n;
            unreadByBot[r.botId] = (unreadByBot[r.botId] || 0) + n;
            const chKey = `${r.botId}:${r.channel}:${r.channelRef || ''}`;
            unreadByChannel[chKey] = (unreadByChannel[chKey] || 0) + n;
        }
        const top = unreadRows.slice(0, take);
        const previewById = new Map();
        if (top.length) {
            const topIds = top.map((r) => r.id);
            const previews = await this.prisma.$queryRawUnsafe(`
        SELECT DISTINCT ON (m.conversation_id)
          m.conversation_id AS conversation_id,
          m.message,
          m.created_at
        FROM chatbot_messages m
        INNER JOIN chatbot_conversations c ON c.id = m.conversation_id
        WHERE m.conversation_id = ANY($1::text[])
          AND (
            m.direction = 'INBOUND'
            OR (m.direction IS NULL AND (m.sender_type = 'CUSTOMER' OR m.role = 'user'))
          )
          AND (c.staff_read_at IS NULL OR m.created_at > c.staff_read_at)
        ORDER BY m.conversation_id, m.created_at DESC
        `, topIds);
            for (const p of previews) {
                previewById.set(p.conversation_id, {
                    message: p.message,
                    createdAt: p.created_at,
                });
            }
        }
        const pageIds = [
            ...new Set(top
                .filter((r) => r.channel === 'facebook' && r.channelRef)
                .map((r) => r.channelRef)),
        ];
        const pages = pageIds.length
            ? await this.prisma.chatbotFacebookPage.findMany({
                where: {
                    organizationId,
                    ...(botId ? { botId } : {}),
                    pageId: { in: pageIds },
                },
                select: { pageId: true, pageName: true, pagePictureUrl: true },
            })
            : [];
        const pageMap = new Map(pages.map((p) => [p.pageId, p]));
        const items = top.map((row) => {
            const preview = previewById.get(row.id);
            const page = pageMap.get(row.channelRef || '');
            const name = row.channel === 'zalo'
                ? (0, shared_2.pickBetterZaloDisplayName)(row.visitorName, null, row.externalUserId)
                : row.visitorName && !/^Khách Messenger$/i.test(row.visitorName)
                    ? row.visitorName
                    : row.externalUserId
                        ? `PSID …${row.externalUserId.slice(-4)}`
                        : row.visitorName || 'Khách';
            return {
                conversationId: row.id,
                botId: row.botId,
                visitorName: name,
                visitorAvatarUrl: row.visitorAvatarUrl || null,
                preview: String(preview?.message || '').slice(0, 160),
                channel: row.channel,
                channelRef: row.channelRef,
                pageName: page?.pageName || null,
                pagePictureUrl: page?.pagePictureUrl || null,
                lastMessageAt: (preview?.createdAt || row.lastUserMessageAt || new Date()).toISOString(),
                unreadMessageCount: unreadCounts.get(row.id) ?? 0,
                isUnread: true,
            };
        });
        return {
            unreadCount,
            unreadConversationCount: unreadRows.length,
            items,
            unreadByBot,
            unreadByChannel,
            requiresBotId: !botId,
        };
    }
    async markConversationRead(organizationId, conversationId) {
        const conv = await this.prisma.chatbotConversation.findFirst({
            where: { id: conversationId, organizationId },
            select: { id: true, staffReadAt: true },
        });
        if (!conv)
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        const now = new Date();
        await this.prisma.chatbotConversation.update({
            where: { id: conv.id },
            data: { staffReadAt: now },
        });
        return {
            ok: true,
            conversationId: conv.id,
            staffReadAt: now.toISOString(),
        };
    }
    /** SQL COUNT unread inbound — không load toàn bộ messages vào Node. */
    async countUnreadByConversationIds(organizationId, ids) {
        const map = new Map();
        if (!ids.length)
            return map;
        for (const id of ids)
            map.set(id, 0);
        const rows = await this.prisma.$queryRawUnsafe(`
      SELECT c.id AS id, COUNT(m.id)::int AS cnt
      FROM chatbot_conversations c
      LEFT JOIN chatbot_messages m
        ON m.conversation_id = c.id
       AND (
         m.direction = 'INBOUND'
         OR (m.direction IS NULL AND (m.sender_type = 'CUSTOMER' OR m.role = 'user'))
       )
       AND (c.staff_read_at IS NULL OR m.created_at > c.staff_read_at)
      WHERE c.organization_id = $1
        AND c.id = ANY($2::text[])
      GROUP BY c.id
      `, organizationId, ids);
        for (const row of rows) {
            map.set(row.id, Number(row.cnt) || 0);
        }
        return map;
    }
    /** Chi tiết 1 hội thoại — chỉ fetch messages khi mở (limit gần nhất). */
    async getConversation(organizationId, id) {
        const MESSAGE_TAKE = 200;
        const conv = await this.prisma.chatbotConversation.findFirst({
            where: { id, organizationId },
            include: {
                bot: { select: { id: true, botName: true } },
                messages: { orderBy: { createdAt: 'desc' }, take: MESSAGE_TAKE },
            },
        });
        if (!conv)
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        const fanpage = conv.channel === 'facebook' && conv.channelRef
            ? await this.prisma.chatbotFacebookPage.findFirst({
                where: { organizationId, pageId: conv.channelRef },
                select: { pageId: true, pageName: true, pagePictureUrl: true },
            })
            : null;
        const zaloOa = conv.channel === 'zalo' && conv.channelRef
            ? await this.prisma.messagingChannelConnection.findFirst({
                where: {
                    organizationId,
                    channel: database_1.MessageChannel.ZALO,
                    providerKind: database_1.MessagingProviderKind.ZALO_OA,
                    accountRef: conv.channelRef,
                },
                select: { accountRef: true, displayName: true, metadata: true },
            })
            : null;
        const messagesAsc = [...conv.messages].reverse();
        const unreadCounts = await this.countUnreadByConversationIds(organizationId, [conv.id]);
        return this.serializeConversation({ ...conv, messages: messagesAsc }, fanpage || undefined, true, {
            unreadMessageCount: unreadCounts.get(conv.id) ?? 0,
            zaloOa: zaloOa
                ? {
                    accountRef: zaloOa.accountRef,
                    oaName: zaloOa.displayName,
                    avatarUrl: typeof zaloOa.metadata?.avatar === 'string'
                        ? String(zaloOa.metadata.avatar).slice(0, 2000)
                        : null,
                }
                : null,
        });
    }
    normalizeInboxChannel(raw) {
        const channelRaw = (raw || '').trim().toLowerCase();
        if (channelRaw === 'messenger' || channelRaw === 'facebook' || channelRaw === 'fanpage') {
            return 'facebook';
        }
        if (channelRaw === 'website' || channelRaw === 'web')
            return 'website';
        if (channelRaw === 'zalo' || channelRaw === 'zalo_oa' || channelRaw === 'oa')
            return 'zalo';
        return null;
    }
    serializeConversation(conv, fanpage, includeAllMessages = false, extras) {
        const psid = conv.externalUserId || null;
        const isZalo = conv.channel === 'zalo';
        const customerName = isZalo
            ? (0, shared_2.pickBetterZaloDisplayName)(conv.visitorName, null, psid)
            : conv.visitorName && !/^Khách Messenger$/i.test(conv.visitorName)
                ? conv.visitorName
                : psid
                    ? `PSID …${psid.slice(-4)}`
                    : conv.visitorName;
        const cleanVisitorAvatar = conv.visitorAvatarUrl ?? null;
        const cleanPageAvatar = fanpage?.pagePictureUrl ?? extras?.zaloOa?.avatarUrl ?? null;
        const messages = (conv.messages || []).map((m) => {
            const direction = m.direction ||
                (m.role === 'user'
                    ? 'INBOUND'
                    : m.role === 'assistant' || m.role === 'system'
                        ? 'OUTBOUND'
                        : null);
            const senderType = m.senderType ||
                (m.role === 'user'
                    ? 'CUSTOMER'
                    : m.role === 'assistant'
                        ? 'BOT'
                        : m.role === 'system'
                            ? 'SYSTEM'
                            : null);
            return {
                id: m.id,
                role: m.role,
                message: m.message,
                status: m.status,
                direction,
                senderType,
                externalMessageId: m.externalMessageId ?? null,
                errorCode: m.errorCode,
                createdAt: m.createdAt,
            };
        });
        const unreadMessageCount = extras?.unreadMessageCount ??
            this.unreadInboundMessages(conv.messages, conv.staffReadAt).length;
        return {
            id: conv.id,
            organizationId: conv.organizationId,
            botId: conv.botId,
            sessionId: conv.sessionId,
            visitorName: customerName,
            visitorPhone: conv.visitorPhone,
            visitorAvatarUrl: cleanVisitorAvatar ?? null,
            channel: conv.channel,
            externalUserId: psid,
            channelRef: conv.channelRef,
            status: conv.status,
            humanTakeover: conv.humanTakeover,
            updatedAt: conv.updatedAt,
            createdAt: conv.createdAt,
            lastUserMessageAt: conv.lastUserMessageAt ?? null,
            staffReadAt: conv.staffReadAt?.toISOString() ?? null,
            isUnread: unreadMessageCount > 0,
            unreadMessageCount,
            bot: conv.bot ?? undefined,
            _count: conv._count,
            customer: {
                name: customerName,
                avatarUrl: cleanVisitorAvatar ?? null,
                psid,
                zaloUid: isZalo ? psid : null,
            },
            fanpage: conv.channel === 'facebook'
                ? {
                    pageId: fanpage?.pageId || conv.channelRef,
                    pageName: fanpage?.pageName || null,
                    avatarUrl: cleanPageAvatar ?? null,
                }
                : null,
            zaloOa: isZalo
                ? {
                    accountRef: extras?.zaloOa?.accountRef || conv.channelRef,
                    oaName: extras?.zaloOa?.oaName || null,
                    avatarUrl: extras?.zaloOa?.avatarUrl || cleanPageAvatar || null,
                }
                : null,
            messages: includeAllMessages || messages.length ? messages : messages,
        };
    }
    /**
     * Backfill tên/avatar Messenger cho hội thoại còn «Khách Messenger» khi đủ pageId+PSID.
     * Không log token.
     */
    async backfillMessengerProfiles(organizationId, limit = 10) {
        const rows = await this.prisma.chatbotConversation.findMany({
            where: {
                organizationId,
                channel: 'facebook',
                externalUserId: { not: null },
                channelRef: { not: null },
                OR: [
                    { visitorName: null },
                    { visitorName: 'Khách Messenger' },
                    { visitorName: { startsWith: 'PSID' } },
                    { visitorAvatarUrl: null },
                ],
            },
            orderBy: { updatedAt: 'desc' },
            take: Math.min(limit, 30),
        });
        if (!rows.length)
            return { updated: 0 };
        let updated = 0;
        for (const row of rows) {
            const pageId = row.channelRef;
            const psid = row.externalUserId;
            const page = await this.prisma.chatbotFacebookPage.findFirst({
                where: { organizationId, pageId, status: 'connected' },
            });
            if (!page)
                continue;
            const token = this.facebookWebhook.decodePageToken(page.pageAccessTokenEncrypted);
            if (!token)
                continue;
            try {
                const profile = await this.facebookWebhook.resolveMessengerProfile(pageId, psid, token);
                if (!profile?.name && !profile?.profilePic) {
                    if (!row.visitorName || row.visitorName === 'Khách Messenger') {
                        await this.prisma.chatbotConversation.update({
                            where: { id: row.id },
                            data: { visitorName: `PSID …${psid.slice(-4)}` },
                        });
                        updated += 1;
                    }
                    continue;
                }
                await this.prisma.chatbotConversation.update({
                    where: { id: row.id },
                    data: {
                        ...(profile.name ? { visitorName: profile.name.slice(0, 190) } : {}),
                        ...(profile.profilePic ? { visitorAvatarUrl: profile.profilePic.slice(0, 2000) } : {}),
                    },
                });
                updated += 1;
                if (!page.pagePictureUrl) {
                    const pUrl = new URL(`https://graph.facebook.com/${this.config.get('META_API_VERSION') || 'v21.0'}/${encodeURIComponent(pageId)}`);
                    pUrl.searchParams.set('fields', 'picture.width(200).height(200)');
                    pUrl.searchParams.set('access_token', token);
                    const pRes = await fetch(pUrl.toString());
                    const pData = (await pRes.json().catch(() => ({})));
                    const pic = pData.picture?.data?.url;
                    if (pic) {
                        await this.prisma.chatbotFacebookPage.update({
                            where: { id: page.id },
                            data: { pagePictureUrl: pic.slice(0, 2000) },
                        });
                    }
                }
            }
            catch {
                /* ignore single row */
            }
        }
        return { updated };
    }
    /** Nhân viên tiếp quản — dừng bot, gán NV, cập nhật lead CRM nếu có */
    async takeoverConversation(organizationId, conversationId, opts = {}) {
        const raw = await this.prisma.chatbotConversation.findFirst({
            where: { id: conversationId, organizationId },
        });
        if (!raw)
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        if (opts.resumeBot) {
            const updated = await this.prisma.chatbotConversation.update({
                where: { id: raw.id },
                data: {
                    humanTakeover: false,
                    status: 'OPEN',
                },
            });
            await this.prisma.chatbotMessage.create({
                data: {
                    conversationId: raw.id,
                    role: 'system',
                    message: 'Đã bật lại AI cho hội thoại này.',
                    direction: 'OUTBOUND',
                    senderType: 'SYSTEM',
                },
            });
            return this.getConversation(organizationId, updated.id);
        }
        const updated = await this.prisma.chatbotConversation.update({
            where: { id: raw.id },
            data: {
                humanTakeover: true,
                status: 'NEEDS_STAFF',
                assignedEmployeeId: opts.employeeId,
            },
        });
        if (raw.linkedLeadId && opts.employeeId) {
            await this.prisma.lead.updateMany({
                where: { id: raw.linkedLeadId, organizationId },
                data: { assignedToId: opts.employeeId },
            });
        }
        await this.prisma.chatbotMessage.create({
            data: {
                conversationId: raw.id,
                role: 'system',
                message: 'Nhân viên đã tiếp quản hội thoại. Bot tạm dừng.',
                direction: 'OUTBOUND',
                senderType: 'SYSTEM',
            },
        });
        return this.getConversation(organizationId, updated.id);
    }
    /**
     * Nhân viên trả lời từ Hộp thư → đúng kênh (Zalo OA / Messenger / Website).
     * Tenant-scoped; auto humanTakeover; không log token.
     */
    async replyInboxMessage(organizationId, conversationId, dto) {
        const text = String(dto.text || '').trim();
        if (!text)
            throw new common_1.BadRequestException('Nội dung trả lời trống');
        const conv = await this.prisma.chatbotConversation.findFirst({
            where: { id: conversationId, organizationId },
        });
        if (!conv)
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        const channel = this.normalizeInboxChannel(conv.channel) || String(conv.channel || '').toLowerCase();
        if (channel !== 'zalo' && channel !== 'facebook' && channel !== 'website') {
            throw new common_1.BadRequestException(`Kênh "${conv.channel}" chưa hỗ trợ trả lời từ Hộp thư`);
        }
        if (!conv.humanTakeover) {
            await this.prisma.chatbotConversation.update({
                where: { id: conv.id },
                data: { humanTakeover: true, status: 'NEEDS_STAFF' },
            });
        }
        const pending = await this.prisma.chatbotMessage.create({
            data: {
                conversationId: conv.id,
                role: 'assistant',
                message: text.slice(0, 2000),
                status: 'SENDING',
                direction: 'OUTBOUND',
                senderType: 'STAFF',
            },
        });
        try {
            if (channel === 'zalo') {
                await this.replyViaZalo(organizationId, conv, pending.id, text);
            }
            else if (channel === 'facebook') {
                await this.replyViaMessenger(organizationId, conv, pending.id, text);
            }
            else {
                await this.replyViaWebsite(organizationId, conv, pending.id, text);
            }
        }
        catch (err) {
            const existing = await this.prisma.chatbotMessage.findUnique({
                where: { id: pending.id },
                select: { status: true },
            });
            if (existing && existing.status !== 'FAILED') {
                await this.prisma.chatbotMessage.update({
                    where: { id: pending.id },
                    data: {
                        status: 'FAILED',
                        errorCode: 'SEND_ERROR',
                    },
                });
            }
            throw err instanceof common_1.BadRequestException
                ? err
                : new common_1.BadRequestException(err.message || 'Gửi tin thất bại');
        }
        await this.prisma.chatbotConversation.update({
            where: { id: conv.id },
            data: { updatedAt: new Date(), status: 'NEEDS_STAFF', humanTakeover: true },
        });
        this.events.emitToOrg(organizationId, shared_1.WS_EVENTS.CHATBOT_MESSAGE_NEW, {
            conversationId: conv.id,
            channel,
            channelRef: conv.channelRef || undefined,
            externalUserId: conv.externalUserId || undefined,
            direction: 'OUTBOUND',
            preview: text.slice(0, 120),
            botId: conv.botId,
        });
        return this.getConversation(organizationId, conv.id);
    }
    async replyViaZalo(organizationId, conv, messageId, text) {
        const accountRef = String(conv.channelRef || '').trim();
        const userId = String(conv.externalUserId || '').trim();
        if (!accountRef || !userId) {
            throw new common_1.BadRequestException('Thiếu OA hoặc UID Zalo trên hội thoại');
        }
        const connection = await this.prisma.messagingChannelConnection.findFirst({
            where: {
                organizationId,
                channel: database_1.MessageChannel.ZALO,
                providerKind: database_1.MessagingProviderKind.ZALO_OA,
                accountRef,
                isPaused: false,
            },
        });
        if (!connection) {
            throw new common_1.BadRequestException('Không tìm thấy kết nối Zalo OA cho hội thoại này');
        }
        let sendResult;
        try {
            const { accessToken } = await this.channelConnections.ensureFreshZaloAccessToken(organizationId, connection.id);
            if (!accessToken) {
                throw new common_1.BadRequestException('Thiếu access token Zalo OA');
            }
            sendResult = await (0, shared_1.sendZaloOaHttp)({
                accessToken,
                recipientId: userId,
                text,
            });
        }
        catch (err) {
            await this.prisma.chatbotMessage.update({
                where: { id: messageId },
                data: { status: 'FAILED', errorCode: 'ZALO_SEND_ERROR' },
            });
            this.logger.warn(`Zalo inbox reply failed conv=${conv.id.slice(0, 8)}…: ${err.message}`);
            throw err instanceof common_1.BadRequestException
                ? err
                : new common_1.BadRequestException(err.message || 'Gửi Zalo thất bại');
        }
        if (!sendResult.success) {
            const tierBlocked = /upgrade OA Tier|-224|chưa đủ gói Zalo/i.test(sendResult.message || '');
            await this.prisma.chatbotMessage.update({
                where: { id: messageId },
                data: {
                    status: 'FAILED',
                    errorCode: String(tierBlocked ? 'ZALO_OA_TIER' : sendResult.reasonCode || 'ZALO_SEND_FAILED').slice(0, 64),
                },
            });
            throw new common_1.BadRequestException(sendResult.message || 'Gửi Zalo thất bại');
        }
        await this.prisma.chatbotMessage.update({
            where: { id: messageId },
            data: {
                status: 'SENT',
                externalMessageId: sendResult.messageId?.slice(0, 128) || null,
                errorCode: null,
            },
        });
    }
    async replyViaMessenger(organizationId, conv, messageId, text) {
        const pageId = String(conv.channelRef || '').trim();
        const psid = String(conv.externalUserId || '').trim();
        if (!pageId || !psid) {
            throw new common_1.BadRequestException('Thiếu Fanpage hoặc PSID trên hội thoại');
        }
        const pageForBot = await this.prisma.chatbotFacebookPage.findFirst({
            where: { organizationId, pageId, botId: conv.botId },
        });
        const page = pageForBot ||
            (await this.prisma.chatbotFacebookPage.findFirst({
                where: { organizationId, pageId },
                orderBy: { updatedAt: 'desc' },
            }));
        if (!page?.pageAccessTokenEncrypted) {
            throw new common_1.BadRequestException('Không tìm thấy Fanpage hoặc thiếu page token');
        }
        const pageToken = this.facebookWebhook.decodePageToken(page.pageAccessTokenEncrypted);
        if (!pageToken) {
            throw new common_1.BadRequestException('Không giải mã được page access token');
        }
        // Local Graph send — do not call private facebookWebhook.sendText (FB freeze)
        const graphVersion = this.config.get('META_API_VERSION') || 'v21.0';
        const url = `https://graph.facebook.com/${graphVersion}/me/messages?access_token=${encodeURIComponent(pageToken)}`;
        let sendResult = { ok: false };
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    recipient: { id: psid },
                    messaging_type: 'RESPONSE',
                    message: { text: String(text || '').slice(0, 2000) },
                }),
            });
            const body = (await res.json().catch(() => ({})));
            if (!res.ok || body.error) {
                sendResult = {
                    ok: false,
                    errorMessage: body.error?.message || 'Gửi Messenger thất bại',
                };
            }
            else {
                sendResult = { ok: true, messageId: body.message_id };
            }
        }
        catch (err) {
            sendResult = { ok: false, errorMessage: err.message };
        }
        if (!sendResult.ok) {
            const classified = this.facebookWebhook.classifyMessengerSendFailure(JSON.stringify({
                error: {
                    message: sendResult.errorMessage,
                },
            }));
            await this.prisma.chatbotMessage.update({
                where: { id: messageId },
                data: {
                    status: 'FAILED',
                    errorCode: String(classified || 'MESSENGER_SEND_FAILED').slice(0, 64),
                },
            });
            throw new common_1.BadRequestException(sendResult.errorMessage || 'Gửi Messenger thất bại');
        }
        await this.prisma.chatbotMessage.update({
            where: { id: messageId },
            data: {
                status: 'SENT',
                externalMessageId: sendResult.messageId?.slice(0, 128) || null,
                errorCode: null,
            },
        });
    }
    async replyViaWebsite(_organizationId, _conv, messageId, _text) {
        // Website widget nhận tin qua poll public API; staff UI qua org Socket.IO
        await this.prisma.chatbotMessage.update({
            where: { id: messageId },
            data: {
                status: 'SENT',
                errorCode: null,
            },
        });
    }
    async listInboxChannelOptions(organizationId, botId) {
        // Luôn trả toàn bộ Fanpage + Website của org (kèm botId) — UI hiển thị hết, tự đổi Project khi chọn
        const [pages, bots, fromConv, messengerConns, autoPages] = await Promise.all([
            this.prisma.chatbotFacebookPage.findMany({
                where: { organizationId },
                include: { bot: { select: { id: true, botName: true, businessName: true } } },
                orderBy: [{ pageName: 'asc' }, { createdAt: 'desc' }],
            }),
            this.prisma.chatbotBot.findMany({
                where: { organizationId },
                select: {
                    id: true,
                    botName: true,
                    businessName: true,
                    websiteUrl: true,
                    allowedDomains: true,
                },
            }),
            this.prisma.chatbotConversation.findMany({
                where: {
                    organizationId,
                    channel: 'website',
                    channelRef: { not: null },
                },
                distinct: ['channelRef', 'botId'],
                select: { channelRef: true, botId: true },
                take: 200,
            }),
            this.prisma.messagingChannelConnection.findMany({
                where: { organizationId, channel: database_1.MessageChannel.MESSENGER },
                select: { accountRef: true, displayName: true, status: true },
                orderBy: [{ displayName: 'asc' }, { createdAt: 'desc' }],
            }),
            this.prisma.autoPostFacebookPage.findMany({
                where: {
                    connection: {
                        organizationId,
                        status: database_1.AutoPostFacebookConnectionStatus.CONNECTED,
                    },
                },
                select: { pageId: true, pageName: true },
                orderBy: { pageName: 'asc' },
            }),
        ]);
        const webMap = new Map();
        const fanpageMap = new Map();
        const botNameOf = (id) => {
            const b = bots.find((x) => x.id === id);
            return b?.botName || b?.businessName || id.slice(0, 8);
        };
        const defaultBotId = botId || bots[0]?.id || '';
        const pageById = new Map(pages.map((p) => [p.pageId, p]));
        const addFanpage = (row) => {
            if (!/^\d{5,}$/.test(row.pageId))
                return;
            const existing = fanpageMap.get(row.pageId);
            if (!existing) {
                fanpageMap.set(row.pageId, row);
                return;
            }
            // Ưu tiên bản ghi có botId khớp Project đang chọn hoặc có trong ChatbotFacebookPage
            if (botId && row.botId === botId && existing.botId !== botId) {
                fanpageMap.set(row.pageId, row);
            }
        };
        for (const p of pages) {
            addFanpage({
                pageId: p.pageId,
                pageName: p.pageName,
                status: p.status,
                botId: p.botId,
                botName: p.bot?.botName || p.bot?.businessName || p.botId.slice(0, 8),
            });
        }
        for (const m of messengerConns) {
            const linked = pageById.get(m.accountRef);
            addFanpage({
                pageId: m.accountRef,
                pageName: m.displayName || linked?.pageName || m.accountRef,
                status: String(m.status),
                botId: linked?.botId || defaultBotId,
                botName: linked ? botNameOf(linked.botId) : botNameOf(defaultBotId),
            });
        }
        for (const ap of autoPages) {
            const linked = pageById.get(ap.pageId);
            addFanpage({
                pageId: ap.pageId,
                pageName: ap.pageName || linked?.pageName || ap.pageId,
                status: linked?.status,
                botId: linked?.botId || defaultBotId,
                botName: linked ? botNameOf(linked.botId) : botNameOf(defaultBotId),
            });
        }
        const isLikelyDomain = (host) => {
            if (!host || host.length < 3)
                return false;
            if (/[\s]/.test(host))
                return false;
            if (host === 'localhost' || host.endsWith('.local'))
                return true;
            return host.includes('.') && /^[a-z0-9.-]+$/i.test(host);
        };
        for (const row of fromConv) {
            const domain = (row.channelRef || '').trim();
            if (!domain || !isLikelyDomain(domain.replace(/^www\./, '')))
                continue;
            const key = `${row.botId}::${domain}`;
            if (!webMap.has(key)) {
                webMap.set(key, { domain, botId: row.botId, botName: botNameOf(row.botId) });
            }
        }
        for (const bot of bots) {
            const addDomain = (raw) => {
                const s = String(raw || '').trim();
                if (!s)
                    return;
                let host = s;
                try {
                    host = new URL(s.includes('://') ? s : `https://${s}`).hostname;
                }
                catch {
                    host = s.replace(/^https?:\/\//, '').split('/')[0] || s;
                }
                host = host.replace(/^www\./, '').slice(0, 128);
                if (!host || !isLikelyDomain(host))
                    return;
                const key = `${bot.id}::${host}`;
                if (!webMap.has(key)) {
                    webMap.set(key, {
                        domain: host,
                        botId: bot.id,
                        botName: bot.botName || bot.businessName || bot.id.slice(0, 8),
                    });
                }
            };
            addDomain(bot.websiteUrl);
            for (const d of (bot.allowedDomains || '').split(/[\s,;]+/))
                addDomain(d);
        }
        const fanpages = [...fanpageMap.values()].sort((a, b) => {
            const nameA = (a.pageName || a.pageId).localeCompare(b.pageName || b.pageId);
            if (botId) {
                const aMine = a.botId === botId ? 0 : 1;
                const bMine = b.botId === botId ? 0 : 1;
                if (aMine !== bMine)
                    return aMine - bMine;
            }
            return nameA;
        });
        const websites = [...webMap.values()].sort((a, b) => {
            if (botId) {
                const aMine = a.botId === botId ? 0 : 1;
                const bMine = b.botId === botId ? 0 : 1;
                if (aMine !== bMine)
                    return aMine - bMine;
            }
            return a.domain.localeCompare(b.domain);
        });
        const oaConnections = await this.prisma.messagingChannelConnection.findMany({
            where: {
                organizationId,
                channel: database_1.MessageChannel.ZALO,
                providerKind: database_1.MessagingProviderKind.ZALO_OA,
            },
            select: {
                id: true,
                accountRef: true,
                displayName: true,
                status: true,
                metadata: true,
            },
            orderBy: [{ displayName: 'asc' }, { createdAt: 'desc' }],
        });
        const oas = oaConnections.map((o) => {
            const meta = o.metadata || {};
            const mappedBotId = typeof meta.botId === 'string' && bots.some((b) => b.id === meta.botId)
                ? meta.botId
                : botId || bots[0]?.id || '';
            return {
                accountRef: o.accountRef,
                oaName: o.displayName || o.accountRef,
                status: o.status,
                botId: mappedBotId,
                botName: mappedBotId ? botNameOf(mappedBotId) : undefined,
                avatarUrl: typeof meta.avatar === 'string' ? meta.avatar.slice(0, 2000) : null,
                connectionId: o.id,
            };
        });
        const sortedOas = botId
            ? [...oas.filter((o) => o.botId === botId), ...oas.filter((o) => o.botId !== botId)]
            : oas;
        return {
            fanpages,
            websites,
            oas: sortedOas,
            /** Số Fanpage thuộc Project đang chọn (tiện UI) */
            projectFanpageCount: botId
                ? fanpages.filter((p) => p.botId === botId).length
                : fanpages.length,
            projectWebsiteCount: botId
                ? websites.filter((w) => w.botId === botId).length
                : websites.length,
            projectOaCount: botId ? oas.filter((o) => o.botId === botId).length : oas.length,
        };
    }
    async listLeads(organizationId, limit = 50) {
        return this.prisma.chatbotLead.findMany({
            where: { organizationId },
            include: { bot: { select: { id: true, botName: true } } },
            orderBy: { createdAt: 'desc' },
            take: Math.min(limit, 200),
        });
    }
    async getSettings(organizationId) {
        return this.ensureSettings(organizationId);
    }
    async updateSettings(organizationId, dto) {
        await this.ensureSettings(organizationId);
        return this.prisma.chatbotOrgSettings.update({
            where: { organizationId },
            data: dto,
        });
    }
    async listFacebookPages(organizationId) {
        const pages = await this.prisma.chatbotFacebookPage.findMany({
            where: { organizationId },
            include: { bot: { select: { id: true, botName: true } } },
            orderBy: { createdAt: 'desc' },
        });
        return pages.map((p) => ({
            id: p.id,
            organizationId: p.organizationId,
            botId: p.botId,
            pageId: p.pageId,
            pageName: p.pageName,
            aiEnabled: p.aiEnabled,
            status: p.status,
            webhookSubscribed: p.webhookSubscribed,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            hasPageToken: Boolean(p.pageAccessTokenEncrypted),
            bot: p.bot,
        }));
    }
    async connectFacebookPage(organizationId, dto) {
        await this.findBotOrThrow(organizationId, dto.botId);
        // Ưu tiên token/pageId gửi kèm (reconnect), fallback env server
        const pageAccessToken = (dto.pageAccessToken?.trim() || this.facebookWebhook.getMessengerPageToken()).trim();
        const pageId = (dto.pageId?.trim() || this.facebookWebhook.getEnvPageId()).trim();
        let pageName = (dto.pageName ||
            this.config.get('META_PAGE_NAME') ||
            'Trang Facebook').trim();
        if (!pageAccessToken || !pageId) {
            throw new common_1.BadRequestException('Thiếu Page ID hoặc Page Access Token. Dán token mới từ Meta (Page Access Token) rồi thử lại.');
        }
        const probe = await this.facebookWebhook.validatePageToken(pageId, pageAccessToken);
        if (!probe.ok) {
            const code = probe.errorCode || chatbot_fb_errors_1.CSKH_FB_ERROR.TOKEN_INVALID;
            throw new common_1.BadRequestException({
                code,
                message: code === chatbot_fb_errors_1.CSKH_FB_ERROR.TOKEN_EXPIRED
                    ? 'Page Access Token hết hạn. Kết nối lại Fanpage qua Auto Post OAuth.'
                    : code === chatbot_fb_errors_1.CSKH_FB_ERROR.MISSING_SCOPE
                        ? 'Thiếu quyền pages_messaging / pages_manage_metadata. Kết nối lại OAuth với đủ quyền.'
                        : `Token Fanpage không hợp lệ: ${probe.error}`,
            });
        }
        if (probe.pageName)
            pageName = probe.pageName;
        const scopes = await this.facebookWebhook.checkRequiredScopes(pageAccessToken);
        if (!scopes.ok) {
            throw new common_1.BadRequestException({
                code: scopes.errorCode || chatbot_fb_errors_1.CSKH_FB_ERROR.MISSING_SCOPE,
                message: `Thiếu quyền: ${(scopes.missing.length ? scopes.missing : [...chatbot_fb_errors_1.CSKH_FB_REQUIRED_SCOPES]).join(', ')}`,
                missing: scopes.missing,
            });
        }
        const subscribed = await this.facebookWebhook.subscribePageWebhook(pageId, pageAccessToken);
        if (!subscribed) {
            throw new common_1.BadRequestException({
                code: chatbot_fb_errors_1.CSKH_FB_ERROR.WEBHOOK_NOT_SUBSCRIBED,
                message: 'Không subscribe được webhook (messages, messaging_postbacks, message_deliveries, message_reads). Kiểm tra quyền pages_manage_metadata / pages_messaging và Callback URL Meta App.',
            });
        }
        const encryptionKey = this.config.get('ENCRYPTION_KEY');
        if (!encryptionKey || encryptionKey.length < 16) {
            throw new common_1.BadRequestException('ENCRYPTION_KEY chưa được cấu hình trên server');
        }
        const tokenStored = (0, token_security_util_1.encodeStoredSecret)(pageAccessToken, encryptionKey);
        const existing = await this.prisma.chatbotFacebookPage.findUnique({ where: { pageId } });
        if (existing && existing.organizationId !== organizationId) {
            const canReclaim = await this.canReclaimPageFromOtherOrg(existing.organizationId, pageId);
            if (!canReclaim) {
                throw new common_1.BadRequestException('Fanpage đang kết nối ở tổ chức khác — hãy Ngắt kết nối Facebook ở tổ chức cũ trước.');
            }
            this.logger.warn(`Reclaiming orphaned ChatbotFacebookPage page=••••${pageId.slice(-4)} from org=${existing.organizationId} to org=${organizationId}`);
        }
        const page = await this.prisma.chatbotFacebookPage.upsert({
            where: { pageId },
            create: {
                organizationId,
                botId: dto.botId,
                pageId,
                pageName,
                pageAccessTokenEncrypted: tokenStored,
                aiEnabled: dto.aiEnabled ?? true,
                status: 'connected',
                webhookSubscribed: subscribed,
            },
            update: {
                organizationId,
                botId: dto.botId,
                pageName,
                pageAccessTokenEncrypted: tokenStored,
                aiEnabled: dto.aiEnabled ?? true,
                status: 'connected',
                webhookSubscribed: subscribed,
            },
            include: { bot: { select: { id: true, botName: true } } },
        });
        // Chuẩn hóa channelRef cũ (từng lưu nhầm pageName) → pageId
        await this.prisma.chatbotConversation.updateMany({
            where: {
                organizationId,
                channel: 'facebook',
                OR: [{ channelRef: pageName }, { sessionId: { startsWith: `fb:${pageId}:` } }],
            },
            data: { channelRef: pageId },
        });
        // Đồng bộ sang MessagingChannelConnection để nhắn tin hàng loạt dùng chung Page
        try {
            await this.channelConnections.upsertMessengerFromChatbot(organizationId, {
                pageId,
                pageAccessToken,
                pageName,
                subscribeWebhook: subscribed,
            });
        }
        catch (e) {
            this.logger.warn(`Sync chatbot page → messaging connection failed: ${e instanceof Error ? e.message : String(e)}`);
        }
        return {
            id: page.id,
            organizationId: page.organizationId,
            botId: page.botId,
            pageId: page.pageId,
            pageName: page.pageName,
            aiEnabled: page.aiEnabled,
            status: page.status,
            webhookSubscribed: page.webhookSubscribed,
            createdAt: page.createdAt,
            updatedAt: page.updatedAt,
            hasPageToken: true,
            bot: page.bot,
            syncedToMessaging: true,
            tokenValidated: true,
        };
    }
    async assignFacebookPageBot(organizationId, id, dto) {
        await this.findBotOrThrow(organizationId, dto.botId);
        const existing = await this.prisma.chatbotFacebookPage.findFirst({
            where: { id, organizationId },
        });
        if (!existing)
            throw new common_1.NotFoundException('Không tìm thấy Fanpage');
        const page = await this.prisma.chatbotFacebookPage.update({
            where: { id },
            data: {
                botId: dto.botId,
                ...(dto.aiEnabled !== undefined ? { aiEnabled: dto.aiEnabled } : {}),
            },
            include: { bot: { select: { id: true, botName: true } } },
        });
        return {
            id: page.id,
            organizationId: page.organizationId,
            botId: page.botId,
            pageId: page.pageId,
            pageName: page.pageName,
            aiEnabled: page.aiEnabled,
            status: page.status,
            webhookSubscribed: page.webhookSubscribed,
            createdAt: page.createdAt,
            updatedAt: page.updatedAt,
            hasPageToken: Boolean(page.pageAccessTokenEncrypted),
            bot: page.bot,
        };
    }
    async disconnectFacebookPage(organizationId, id) {
        const page = await this.prisma.chatbotFacebookPage.findFirst({
            where: { id, organizationId },
        });
        if (!page)
            throw new common_1.NotFoundException('Không tìm thấy Fanpage');
        await this.channelConnections.disableMessengerPageAccess(page.pageId, {
            organizationId,
            reason: 'Chatbot Fanpage disconnected',
        });
        await this.prisma.chatbotFacebookPage.delete({ where: { id } });
        return { success: true };
    }
    /**
     * Đồng bộ mọi Fanpage/OA đã kết nối (Chatbot + Content OAuth) → MessagingChannelConnection
     * để Nhắn tin hàng loạt dùng chung kênh. Đồng thời bridge Auto Post → ChatbotFacebookPage
     * + subscribed_apps để webhook Messenger tới được Chatbot CSKH.
     */
    async syncMessagingFromChatbotPages(organizationId, userId) {
        const result = await this.channelConnections.syncFromOrgSources(organizationId, userId);
        const bridge = await this.ensureChatbotPagesFromAutoPost(organizationId, userId);
        const repair = await this.repairFanpageBotMappings(organizationId);
        if (result.synced === 0 && result.failed === 0 && bridge.linked === 0 && bridge.failed === 0) {
            throw new common_1.BadRequestException('Chưa có Fanpage/Zalo OA nào để đồng bộ. Kết nối Fanpage tại Chatbot CSKH hoặc Nội dung → Kết nối kênh trước.');
        }
        return { ...result, chatbotBridge: bridge, fanpageBotRepair: repair };
    }
    /**
     * Source of truth Auto Post → ChatbotFacebookPage (idempotent) + Graph subscribed_apps.
     * Không tạo bản ghi trùng; không log token.
     */
    async ensureChatbotPagesFromAutoPost(organizationId, userId) {
        const results = [];
        const bot = await this.prisma.chatbotBot.findFirst({
            where: { organizationId, status: database_1.ChatbotBotStatus.ACTIVE },
            orderBy: { updatedAt: 'desc' },
        });
        if (!bot) {
            return { linked: 0, failed: 0, results, skippedReason: 'no_active_bot' };
        }
        const activeBots = await this.prisma.chatbotBot.findMany({
            where: { organizationId, status: database_1.ChatbotBotStatus.ACTIVE },
            orderBy: { updatedAt: 'desc' },
        });
        const encryptionKey = this.config.get('ENCRYPTION_KEY');
        if (!encryptionKey || encryptionKey.length < 16) {
            throw new common_1.BadRequestException('ENCRYPTION_KEY chưa được cấu hình trên server');
        }
        const autoPages = await this.prisma.autoPostFacebookPage.findMany({
            where: {
                connection: {
                    organizationId,
                    status: database_1.AutoPostFacebookConnectionStatus.CONNECTED,
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        for (const page of autoPages) {
            // Bỏ pageId giả (test fixture)
            if (!/^\d{5,}$/.test(page.pageId)) {
                results.push({
                    pageId: page.pageId,
                    pageName: page.pageName,
                    ok: false,
                    error: 'invalid_page_id',
                });
                continue;
            }
            try {
                let token = '';
                try {
                    token = (0, encryption_util_1.decryptSecret)(page.encryptedPageAccessToken, encryptionKey).trim();
                }
                catch {
                    token = '';
                }
                if (!token) {
                    results.push({
                        pageId: page.pageId,
                        pageName: page.pageName,
                        ok: false,
                        error: 'missing_token',
                    });
                    continue;
                }
                const probe = await this.facebookWebhook.validatePageToken(page.pageId, token);
                if (!probe.ok) {
                    results.push({
                        pageId: page.pageId,
                        pageName: page.pageName,
                        ok: false,
                        error: probe.errorCode || probe.error || chatbot_fb_errors_1.CSKH_FB_ERROR.TOKEN_INVALID,
                    });
                    continue;
                }
                const scopes = await this.facebookWebhook.checkRequiredScopes(token);
                if (!scopes.ok) {
                    results.push({
                        pageId: page.pageId,
                        pageName: page.pageName,
                        ok: false,
                        error: `${scopes.errorCode || chatbot_fb_errors_1.CSKH_FB_ERROR.MISSING_SCOPE}:${scopes.missing.join(',')}`,
                    });
                    continue;
                }
                const subscribed = await this.facebookWebhook.subscribePageWebhook(page.pageId, token);
                const pageName = probe.pageName || page.pageName;
                const tokenStored = (0, token_security_util_1.encodeStoredSecret)(token, encryptionKey);
                const existing = await this.prisma.chatbotFacebookPage.findUnique({
                    where: { pageId: page.pageId },
                });
                let transferredFromOtherOrg = false;
                if (existing && existing.organizationId !== organizationId) {
                    const canReclaim = await this.canReclaimPageFromOtherOrg(existing.organizationId, page.pageId);
                    if (!canReclaim) {
                        results.push({
                            pageId: page.pageId,
                            pageName,
                            ok: false,
                            error: 'page_owned_by_other_org',
                        });
                        continue;
                    }
                    transferredFromOtherOrg = true;
                    this.logger.warn(`Reclaiming orphaned ChatbotFacebookPage page=••••${page.pageId.slice(-4)} from org=${existing.organizationId} to org=${organizationId}`);
                }
                const targetBotId = (0, chatbot_fanpage_bot_util_1.resolveBotIdForFanpageName)(pageName, activeBots, transferredFromOtherOrg ? undefined : existing?.botId) ?? bot.id;
                await this.prisma.chatbotFacebookPage.upsert({
                    where: { pageId: page.pageId },
                    create: {
                        organizationId,
                        botId: targetBotId,
                        pageId: page.pageId,
                        pageName,
                        pageAccessTokenEncrypted: tokenStored,
                        aiEnabled: true,
                        status: 'connected',
                        webhookSubscribed: subscribed,
                    },
                    update: {
                        organizationId,
                        botId: targetBotId,
                        pageName,
                        pageAccessTokenEncrypted: tokenStored,
                        status: 'connected',
                        webhookSubscribed: subscribed,
                    },
                });
                try {
                    await this.channelConnections.upsertMessengerFromChatbot(organizationId, {
                        pageId: page.pageId,
                        pageAccessToken: token,
                        pageName,
                        subscribeWebhook: subscribed,
                    }, userId);
                }
                catch (e) {
                    this.logger.warn(`ensureChatbotPages messaging upsert failed page=••••${page.pageId.slice(-4)}: ${e instanceof Error ? e.message : String(e)}`);
                }
                results.push({
                    pageId: page.pageId,
                    pageName,
                    ok: true,
                    webhookSubscribed: subscribed,
                });
            }
            catch (e) {
                results.push({
                    pageId: page.pageId,
                    pageName: page.pageName,
                    ok: false,
                    error: e instanceof Error ? e.message : String(e),
                });
            }
        }
        const repair = await this.repairFanpageBotMappings(organizationId);
        return {
            linked: results.filter((r) => r.ok).length,
            failed: results.filter((r) => !r.ok).length,
            results,
            repair,
        };
    }
    /**
     * Sửa mapping Fanpage → Bot theo tên (vd. «Thế Giới DIGI» → bot cùng tên, không gán bot spa mặc định).
     */
    async repairFanpageBotMappings(organizationId) {
        const pages = await this.prisma.chatbotFacebookPage.findMany({
            where: { organizationId },
            select: { id: true, pageId: true, pageName: true, botId: true },
        });
        const activeBots = await this.prisma.chatbotBot.findMany({
            where: { organizationId, status: database_1.ChatbotBotStatus.ACTIVE },
            orderBy: { updatedAt: 'desc' },
        });
        if (!pages.length || !activeBots.length) {
            return {
                repaired: 0,
                details: [],
            };
        }
        const details = [];
        for (const page of pages) {
            const target = (0, chatbot_fanpage_bot_util_1.resolveBotIdForFanpageName)(page.pageName || '', activeBots, page.botId);
            if (!target || target === page.botId)
                continue;
            await this.prisma.chatbotFacebookPage.update({
                where: { id: page.id },
                data: { botId: target },
            });
            details.push({
                pageId: page.pageId,
                pageName: page.pageName,
                from: page.botId,
                to: target,
            });
        }
        if (details.length) {
            this.logger.log(`repairFanpageBotMappings org=${organizationId.slice(0, 8)} repaired=${details.length}`);
        }
        // Sửa hội thoại FB bị humanTakeover do chiến dịch + đồng bộ botId theo Fanpage
        const fbRepair = await this.repairFacebookInboxConversations(organizationId);
        return { repaired: details.length, details, fbInboxRepair: fbRepair };
    }
    /**
     * Gỡ humanTakeover sai (chiến dịch bulk) + gán đúng botId Fanpage cho mọi hội thoại FB.
     */
    async repairFacebookInboxConversations(organizationId) {
        const pages = await this.prisma.chatbotFacebookPage.findMany({
            where: { organizationId },
            select: { pageId: true, botId: true },
        });
        let resumed = 0;
        let botSynced = 0;
        let merged = 0;
        for (const page of pages) {
            const convs = await this.prisma.chatbotConversation.findMany({
                where: {
                    organizationId,
                    channel: 'facebook',
                    channelRef: page.pageId,
                },
                select: { id: true, botId: true, humanTakeover: true, sessionId: true },
                orderBy: { updatedAt: 'desc' },
            });
            const bySession = new Map();
            for (const conv of convs) {
                const list = bySession.get(conv.sessionId) ?? [];
                list.push(conv);
                bySession.set(conv.sessionId, list);
            }
            for (const [, group] of bySession) {
                if (group.length <= 1)
                    continue;
                const canonical = group.find((c) => c.botId === page.botId) ?? group[0];
                for (const dup of group) {
                    if (dup.id === canonical.id)
                        continue;
                    await this.mergeFbConversationRecords(canonical.id, dup.id);
                    merged += 1;
                }
            }
            const refreshed = await this.prisma.chatbotConversation.findMany({
                where: {
                    organizationId,
                    channel: 'facebook',
                    channelRef: page.pageId,
                },
                select: {
                    id: true,
                    botId: true,
                    humanTakeover: true,
                    sessionId: true,
                    lastUserMessageAt: true,
                },
            });
            for (const conv of refreshed) {
                if (conv.botId !== page.botId) {
                    const conflict = await this.prisma.chatbotConversation.findFirst({
                        where: { botId: page.botId, sessionId: conv.sessionId },
                    });
                    if (conflict && conflict.id !== conv.id) {
                        await this.mergeFbConversationRecords(conflict.id, conv.id);
                        merged += 1;
                        continue;
                    }
                    await this.prisma.chatbotConversation.update({
                        where: { id: conv.id },
                        data: { botId: page.botId },
                    });
                    botSynced += 1;
                }
                if (!conv.humanTakeover)
                    continue;
                const staffSinceUser = await this.prisma.chatbotMessage.findFirst({
                    where: {
                        conversationId: conv.id,
                        senderType: 'STAFF',
                        ...(conv.lastUserMessageAt ? { createdAt: { gte: conv.lastUserMessageAt } } : {}),
                    },
                    select: { id: true },
                });
                if (staffSinceUser)
                    continue;
                await this.prisma.chatbotConversation.update({
                    where: { id: conv.id },
                    data: { humanTakeover: false, status: 'OPEN' },
                });
                resumed += 1;
            }
        }
        return { resumed, botSynced, merged };
    }
    async mergeFbConversationRecords(keepId, mergeId) {
        if (keepId === mergeId)
            return;
        await this.prisma.chatbotMessage.updateMany({
            where: { conversationId: mergeId },
            data: { conversationId: keepId },
        });
        await this.prisma.chatbotLead.updateMany({
            where: { conversationId: mergeId },
            data: { conversationId: keepId },
        });
        await this.prisma.messagingContactIdentity.updateMany({
            where: { chatbotConversationId: mergeId },
            data: { chatbotConversationId: keepId },
        });
        await this.prisma.chatbotConversation.delete({ where: { id: mergeId } });
    }
    async getUsageSnapshot(organizationId) {
        const settings = await this.ensureSettings(organizationId);
        const month = new Date().toISOString().slice(0, 7);
        const rows = await this.prisma.chatbotUsage.findMany({
            where: { organizationId, month },
        });
        const used = rows.reduce((sum, r) => sum + r.aiReplies, 0);
        const limit = settings.monthlyLimit;
        return { used, limit, remaining: Math.max(0, limit - used), allowed: used < limit };
    }
    async canReclaimPageFromOtherOrg(existingOrganizationId, pageId) {
        const activeInOtherOrg = await this.prisma.autoPostFacebookPage.findFirst({
            where: {
                pageId,
                connection: {
                    organizationId: existingOrganizationId,
                    status: database_1.AutoPostFacebookConnectionStatus.CONNECTED,
                },
            },
            select: { id: true },
        });
        return !activeInOtherOrg;
    }
    async findBotOrThrow(organizationId, id) {
        const bot = await this.prisma.chatbotBot.findFirst({
            where: { id, organizationId },
        });
        if (!bot)
            throw new common_1.NotFoundException('Không tìm thấy chatbot');
        return bot;
    }
    async findBotPublic(botId) {
        return this.prisma.chatbotBot.findUnique({ where: { id: botId } });
    }
    async ensureSettings(organizationId) {
        return this.prisma.chatbotOrgSettings.upsert({
            where: { organizationId },
            create: { organizationId },
            update: {},
        });
    }
    async validateKnowledgeBaseId(organizationId, knowledgeBaseId) {
        if (knowledgeBaseId === undefined || knowledgeBaseId === null || knowledgeBaseId === '') {
            return;
        }
        const kb = await this.prisma.ragKnowledgeBase.findFirst({
            where: { id: knowledgeBaseId, organizationId },
            select: { id: true },
        });
        if (!kb) {
            throw new common_1.BadRequestException('Knowledge Base không thuộc tổ chức này');
        }
    }
    enrichBot(bot) {
        const greeting = bot.greeting?.trim() ||
            (0, chatbot_constants_1.defaultGreeting)(bot.botName, bot.businessName ?? '', bot.consultationTone);
        const apiUrl = this.embedApiUrl(bot.websiteUrl);
        return {
            ...bot,
            greeting,
            embedCode: (0, chatbot_constants_1.buildEmbedCode)(bot.id, apiUrl),
        };
    }
    async getReadyKnowledge(organizationId, botId) {
        return this.prisma.chatbotKnowledgeSource.findMany({
            where: { organizationId, botId, status: { in: ['ready', 'active'] } },
            orderBy: { updatedAt: 'desc' },
        });
    }
    getReplyKnowledge(organizationId, botId, text, history = []) {
        return this.ragKb.forBot(organizationId, botId, text, history);
    }
    async guardReplyKnowledge(organizationId, botId, packet, result) {
        if (!packet || (await this.ragKb.isRetrievalCurrent(organizationId, botId, packet)))
            return result;
        return {
            ...result,
            reply: 'Nguồn tri thức vừa được cập nhật hoặc tắt/gỡ. Vui lòng hỏi lại để sử dụng dữ liệu hiện hành.',
            noData: true,
            showLead: false,
            blockedCode: 'knowledge_changed',
            evidence: [],
        };
    }
    async recordAiReplyUsage(organizationId, botId) {
        const month = new Date().toISOString().slice(0, 7);
        await this.prisma.chatbotUsage.upsert({
            where: { organizationId_month_botId: { organizationId, month, botId } },
            create: { organizationId, botId, month, aiReplies: 1 },
            update: { aiReplies: { increment: 1 } },
        });
    }
    newSessionId() {
        return (0, crypto_1.randomBytes)(16).toString('hex');
    }
};
exports.ChatbotCskhService = ChatbotCskhService;
exports.ChatbotCskhService = ChatbotCskhService = ChatbotCskhService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Inject)((0, common_1.forwardRef)(() => chatbot_facebook_webhook_service_1.ChatbotFacebookWebhookService))),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService,
        chatbot_facebook_webhook_service_1.ChatbotFacebookWebhookService,
        channel_connections_service_1.ChannelConnectionsService,
        events_gateway_1.EventsGateway,
        rag_kb_service_1.RagKbService])
], ChatbotCskhService);
//# sourceMappingURL=chatbot-cskh.service.js.map
(()=>{const C=exports.ChatbotCskhService,d=require('@marketingspa/database'),{ForbiddenException}=require('@nestjs/common');const find=C.prototype.findBotPublic,usage=C.prototype.getUsageSnapshot;
async function check(self,org){try{await d.assertGiftProductFeature(self.prisma,org,'chatbot_cskh')}catch(e){if(e instanceof d.PlanPolicyError)throw new ForbiddenException({code:e.code,message:e.message});throw e}}
C.prototype.findBotPublic=async function(){const bot=await find.apply(this,arguments);if(bot)await check(this,bot.organizationId);return bot};
C.prototype.getUsageSnapshot=async function(org){await check(this,org);return usage.apply(this,arguments)};})();
