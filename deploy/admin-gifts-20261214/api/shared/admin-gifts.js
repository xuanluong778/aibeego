"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GiftContractError = exports.GIFT_RESOURCE_FEATURE = exports.GIFT_FEATURE_RESOURCES = exports.GIFT_METERED_RESOURCES = exports.GIFT_RESOURCE_LABELS = exports.GIFT_FEATURE_DEPENDENCIES = exports.GIFT_FEATURE_LABELS = exports.GIFT_CATALOG_VERSION = void 0;
exports.parseGiftDraft = parseGiftDraft;
exports.addGiftDuration = addGiftDuration;
exports.expandedGiftFeatures = expandedGiftFeatures;
exports.giftPlanSnapshot = giftPlanSnapshot;
exports.giftFeatureProfile = giftFeatureProfile;
exports.resolveGiftItems = resolveGiftItems;
exports.giftFeatureForPath = giftFeatureForPath;
const subscription_catalog_1 = require("./subscription-catalog");
const work_collaboration_policy_1 = require("./work-collaboration-policy");
exports.GIFT_CATALOG_VERSION = 1;
exports.GIFT_FEATURE_LABELS = {
    ...Object.fromEntries(Object.entries(subscription_catalog_1.PLAN_FEATURE_LABELS).filter(([code]) => !['priority_support', 'onboarding'].includes(code))),
    content_ai: 'Content AI & thương hiệu',
    content_seo: 'Content SEO',
    content_ads_check: 'Kiểm tra Content Ads',
    fanpage_connection: 'Kết nối Fanpage',
};
exports.GIFT_FEATURE_DEPENDENCIES = {
    marketing_autopilot: ['marketing_automation', 'crm', 'email_marketing', 'content_ai'],
    marketing_automation: ['crm', 'email_marketing'],
    email_automation: ['email_marketing', 'crm'],
    messaging_campaigns: ['chatbot_cskh', 'fanpage_connection', 'content_ai'],
    inventory: ['sales'],
    sales: ['crm'],
    appointments_services: ['crm'],
};
exports.GIFT_RESOURCE_LABELS = {
    ...subscription_catalog_1.PLAN_LIMIT_LABELS,
    seo_articles: 'Bài Content SEO',
    workMembers: 'Tài khoản cộng tác Công việc & Dự án',
};
exports.GIFT_METERED_RESOURCES = new Set([
    'posts',
    'images',
    'chatbotReplies',
    'transcriptionMinutes',
    'sourcePages',
    'emails',
    'automationSteps',
    'seo_articles',
]);
exports.GIFT_FEATURE_RESOURCES = {
    chatbot_cskh: { bots: 1, knowledgeBases: 1, chatbotReplies: 300, sourcePages: 50 },
    fanpage_connection: { fanpages: 2 },
    content_seo: { seo_articles: 30, domains: 1 },
    content_ai: { images: 10 },
    content_auto_post: { fanpages: 2, posts: 100 },
    video_transcription: { transcriptionMinutes: 30 },
    crm: { customers: 2000 },
    landing_pages: { landingPages: 3, domains: 1 },
    work_management: { workMembers: 2 },
    email_marketing: { emails: 1000 },
    zalo_marketing: { zaloOas: 1 },
    marketing_autopilot: { flows: 3, automationSteps: 1000 },
    marketing_automation: { flows: 3, automationSteps: 1000 },
    ads_performance: { adAccounts: 1 },
};
exports.GIFT_RESOURCE_FEATURE = {
    fanpages: 'fanpage_connection',
    bots: 'chatbot_cskh',
    knowledgeBases: 'chatbot_cskh',
    chatbotReplies: 'chatbot_cskh',
    sourcePages: 'chatbot_cskh',
    seo_articles: 'content_seo',
    workMembers: 'work_management',
    landingPages: 'landing_pages',
    domains: 'content_seo',
    emails: 'email_marketing',
    posts: 'content_auto_post',
    images: 'content_ai',
    transcriptionMinutes: 'video_transcription',
    flows: 'marketing_automation',
    automationSteps: 'marketing_automation',
    customers: 'crm',
    zaloOas: 'zalo_marketing',
    adAccounts: 'ads_performance',
};
class GiftContractError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'GiftContractError';
    }
}
exports.GiftContractError = GiftContractError;
const fail = (message) => {
    throw new GiftContractError('INVALID_GIFT', message);
};
const object = (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v))
        return fail('Dữ liệu quà tặng không hợp lệ.');
    return v;
};
function keys(o, allowed) {
    if (Object.keys(o).some((k) => !allowed.includes(k)))
        fail('Quà tặng có trường không được hỗ trợ.');
}
function integer(v, max) {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 1 || v > max)
        return fail(`Số lượng phải là số nguyên từ 1 đến ${max}.`);
    return v;
}
function parseGiftDraft(value) {
    const raw = object(value);
    keys(raw, ['items', 'reason', 'note']);
    if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > 20)
        fail('Chọn từ 1 đến 20 quyền lợi.');
    if (typeof raw.reason !== 'string' || raw.reason.trim().length < 3 || raw.reason.length > 200)
        fail('Lý do tặng cần từ 3 đến 200 ký tự.');
    if (raw.note !== undefined && (typeof raw.note !== 'string' || raw.note.length > 1000))
        fail('Ghi chú tối đa 1.000 ký tự.');
    const seen = new Set();
    let plan = false, time = false;
    const items = raw.items.map((v) => {
        const r = object(v), d = object(r.duration);
        keys(d, ['unit', 'amount']);
        if (!['days', 'months', 'years'].includes(String(d.unit)))
            fail('Đơn vị thời gian không hợp lệ.');
        const duration = {
            unit: d.unit,
            amount: integer(d.amount, d.unit === 'years' ? 10 : d.unit === 'months' ? 120 : 3660),
        };
        const common = { duration };
        if (r.startsAt !== undefined) {
            if (typeof r.startsAt !== 'string' ||
                !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(r.startsAt) ||
                !Number.isFinite(Date.parse(r.startsAt)))
                fail('Ngày bắt đầu cần có múi giờ hợp lệ.');
            common.startsAt = new Date(r.startsAt).toISOString();
        }
        let item;
        if (r.kind === 'plan') {
            keys(r, ['kind', 'tier', 'activation', 'duration', 'startsAt']);
            if (!['BASIC', 'PRO', 'VIP'].includes(String(r.tier)) ||
                !['now', 'after_current'].includes(String(r.activation)))
                fail('Gói hoặc thời điểm nhận gói không hợp lệ.');
            plan = true;
            item = {
                ...common,
                kind: 'plan',
                tier: r.tier,
                activation: r.activation,
            };
        }
        else if (r.kind === 'feature') {
            keys(r, ['kind', 'feature', 'duration', 'startsAt']);
            if (typeof r.feature !== 'string' || !Object.hasOwn(exports.GIFT_FEATURE_LABELS, r.feature))
                fail('Tính năng không nằm trong danh mục quà tặng.');
            item = { ...common, kind: 'feature', feature: r.feature };
        }
        else if (r.kind === 'limit') {
            keys(r, ['kind', 'resource', 'quantity', 'period', 'duration', 'startsAt']);
            if (typeof r.resource !== 'string' || !Object.hasOwn(exports.GIFT_RESOURCE_LABELS, r.resource))
                fail('Hạn mức chưa được hỗ trợ. Số dự án hiện chưa áp dụng trần.');
            if (!['once', 'recurring'].includes(String(r.period)))
                fail('Cách cấp hạn mức không hợp lệ.');
            if (!exports.GIFT_METERED_RESOURCES.has(String(r.resource)) && r.period !== 'recurring')
                fail('Hạn mức sức chứa có hiệu lực trong thời gian tặng.');
            item = {
                ...common,
                kind: 'limit',
                resource: r.resource,
                quantity: integer(r.quantity, 1000000),
                period: r.period,
            };
        }
        else if (r.kind === 'credit') {
            keys(r, ['kind', 'quantity', 'duration', 'startsAt']);
            item = { ...common, kind: 'credit', quantity: integer(r.quantity, 10000000) };
        }
        else if (r.kind === 'time') {
            keys(r, ['kind', 'duration', 'startsAt']);
            time = true;
            item = { ...common, kind: 'time' };
        }
        else
            return fail('Loại quà không hợp lệ.');
        const key = item.kind +
            ':' +
            (item.kind === 'feature' ? item.feature : item.kind === 'limit' ? item.resource : '');
        if (seen.has(key))
            fail('Mỗi loại quyền lợi chỉ có một dòng. Hãy chỉnh dòng đã thêm.');
        seen.add(key);
        return item;
    });
    if (plan && time)
        fail('Tặng gói mới và gia hạn gói hiện tại cần thực hiện thành hai lượt riêng.');
    return {
        items,
        reason: raw.reason.trim(),
        note: raw.note?.trim() || undefined,
    };
}
/** Calendar months, clamped at month-end. Preserve the same local time in Vietnam. */
function addGiftDuration(start, duration) {
    const local = new Date(start.getTime() + 7 * 3600000);
    if (duration.unit === 'days')
        local.setUTCDate(local.getUTCDate() + duration.amount);
    else {
        const day = local.getUTCDate();
        local.setUTCDate(1);
        local.setUTCMonth(local.getUTCMonth() + duration.amount * (duration.unit === 'years' ? 12 : 1));
        const last = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0)).getUTCDate();
        local.setUTCDate(Math.min(day, last));
    }
    return new Date(local.getTime() - 7 * 3600000);
}
function expandedGiftFeatures(features, separateModules = false) {
    const set = new Set(features);
    for (const feature of set)
        for (const dep of exports.GIFT_FEATURE_DEPENDENCIES[feature] ?? [])
            set.add(dep);
    if (set.has('content_ai') && !separateModules) {
        set.add('content_seo');
        set.add('content_ads_check');
    }
    if (set.has('content_auto_post'))
        set.add('fanpage_connection');
    return [...set].sort();
}
function giftPlanSnapshot(tier) {
    const plan = subscription_catalog_1.PLAN_DEFINITIONS[tier];
    return {
        features: expandedGiftFeatures(plan.features),
        limits: {
            ...plan.limits,
            seo_articles: { BASIC: 30, PRO: 120, VIP: 500 }[tier],
            workMembers: work_collaboration_policy_1.WORK_COLLABORATION_POLICY.members[tier],
        },
        monthlyCredits: plan.monthlyCredits,
    };
}
function giftFeatureProfile(feature) {
    const features = expandedGiftFeatures([feature], true);
    const files = [
        'content_ai',
        'content_auto_post',
        'content_seo',
        'content_ads_check',
        'chatbot_cskh',
        'crm',
        'landing_pages',
        'work_management',
        'hrm',
        'sales',
        'inventory',
        'marketing_autopilot',
        'email_marketing',
        'video_transcription',
    ];
    const limits = features.some((f) => files.includes(f))
        ? { storageMb: 2048, uploadMb: 20 }
        : {};
    for (const f of features)
        for (const [key, n] of Object.entries(exports.GIFT_FEATURE_RESOURCES[f] ?? {}))
            limits[key] = Math.max(limits[key] ?? 0, n);
    return { features, limits, dependencies: features.filter((f) => f !== feature) };
}
function resolveGiftItems(draft, current, now = new Date()) {
    return draft.items.map((item) => {
        let start = item.startsAt ? new Date(item.startsAt) : now;
        if (start.getTime() < now.getTime() - 60000)
            fail('Không thể tặng lùi ngày bắt đầu.');
        if (start.getTime() > now.getTime() + 3660 * 86400000)
            fail('Ngày bắt đầu quá xa.');
        if ((item.kind === 'plan' && item.activation === 'after_current') || item.kind === 'time') {
            if (current.endsAt && current.endsAt > start)
                start = current.endsAt;
        }
        if (item.kind === 'time' && !current.features.length)
            fail('Chọn gói Basic/Pro/VIP trước khi tặng thời hạn cho tổ chức chưa có gói.');
        if (item.kind === 'plan' &&
            item.activation === 'now' &&
            current.active &&
            (!current.endsAt || current.endsAt > start)) {
            if (current.legacyUnlimited)
                fail('Gói legacy đang giữ quyền không giới hạn. Hãy chọn nhận gói quà sau kỳ hiện tại.');
            const target = giftPlanSnapshot(item.tier);
            const lower = current.tier
                ? ['BASIC', 'PRO', 'VIP'].indexOf(item.tier) < ['BASIC', 'PRO', 'VIP'].indexOf(current.tier)
                : Object.entries(current.limits).some(([key, n]) => n > (target.limits[key] ?? 0)) || current.features.some((f) => !target.features.includes(f));
            if (lower)
                fail('Gói quà thấp hơn quyền lợi đang dùng. Hãy chọn nhận sau gói hiện tại.');
        }
        const features = item.kind === 'plan'
            ? giftPlanSnapshot(item.tier).features
            : item.kind === 'time'
                ? current.features
                : item.kind === 'feature'
                    ? giftFeatureProfile(item.feature).features
                    : [];
        const limits = item.kind === 'plan'
            ? giftPlanSnapshot(item.tier).limits
            : item.kind === 'time'
                ? current.limits
                : item.kind === 'feature'
                    ? giftFeatureProfile(item.feature).limits
                    : {};
        const monthlyCredits = item.kind === 'plan'
            ? subscription_catalog_1.PLAN_DEFINITIONS[item.tier].monthlyCredits
            : item.kind === 'time'
                ? current.monthlyCredits
                : 0;
        return {
            ...item,
            ...(item.kind === 'time'
                ? { tier: current.tier, legacyUnlimited: current.legacyUnlimited }
                : {}),
            startsAt: start.toISOString(),
            endsAt: addGiftDuration(start, item.duration).toISOString(),
            features: [...features],
            limits: { ...limits },
            monthlyCredits,
        };
    });
}
/** Explicit mapping for gifts without a subscription. Unmapped routes do not grant product access. */
function giftFeatureForPath(raw) {
    const p = raw
        .split('?')[0]
        .replace(/^\/api\/v1\//, '')
        .replace(/^\//, '');
    const controlled = (0, subscription_catalog_1.requiredPlanFeature)(p);
    if (controlled)
        return controlled;
    const rules = [
        ['content-marketing/facebook-check', 'content_ads_check'],
        ['content-marketing/facebook-policy', 'content_ads_check'],
        ['content-marketing/check-policy', 'content_ads_check'],
        ['content-marketing/content-ads-studio', 'content_ads_check'],
        ['content-ai', 'content_seo'],
        ['seo-settings', 'content_seo'],
        ['wordpress-plugin', 'content_seo'],
        ['auto-post/status', 'fanpage_connection'],
        ['auto-post/facebook', 'fanpage_connection'],
        ['auto-post/meta', 'fanpage_connection'],
        ['auto-post', 'content_auto_post'],
        ['content-marketing', 'content_ai'],
        ['video-transcriptions', 'video_transcription'],
        ['chatbot-cskh', 'chatbot_cskh'],
        ['rag-kb', 'chatbot_cskh'],
        ['messaging', 'chatbot_cskh'],
        ['work-management', 'work_management'],
        ['work-workspaces', 'work_management'],
        ['work-plans', 'work_management'],
        ['automation/eligibility', 'messaging_campaigns'],
        ['automation/messaging-policy', 'messaging_campaigns'],
        ['automation/channel-connections', 'chatbot_cskh'],
        ['messaging-identities', 'chatbot_cskh'],
        ['leads', 'crm'],
        ['customers', 'crm'],
        ['crm', 'crm'],
        ['landing-pages', 'landing_pages'],
        ['appointments', 'appointments_services'],
        ['services', 'appointments_services'],
        ['email-marketing', 'email_marketing'],
        ['zalo-marketing', 'zalo_marketing'],
        ['zalo', 'zalo_marketing'],
        ['marketing-autopilot', 'marketing_autopilot'],
        ['automation', 'marketing_automation'],
        ['marketing', 'marketing_automation'],
        ['campaigns', 'marketing_automation'],
        ['funnel-builder', 'marketing_automation'],
        ['hrm', 'hrm'],
        ['employees', 'hrm'],
        ['sales', 'sales'],
        ['finance', 'finance'],
        ['business-goals', 'business_goals'],
        ['ad-performance', 'ads_performance'],
        ['ai-ads-manager', 'ads_performance'],
        ['ads-actions', 'ads_performance'],
        ['attribution', 'ads_performance'],
        ['dashboard', 'overview'],
        ['reports', 'reports'],
    ];
    return rules.find(([prefix]) => p === prefix || p.startsWith(prefix + '/'))?.[1] ?? null;
}
