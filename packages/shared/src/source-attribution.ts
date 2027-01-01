import { DEFAULT_SALES_REPORT_TIMEZONE, resolveSalesReportRange } from './sales-report-time';
import { assertUnpaginatedMetricQuery, type ContractOrderFact } from './reporting-kpi-contract';

/**
 * Prompt 11.2 — Hoàn thiện ghi nhận nguồn.
 *
 * Nguyên tắc cốt lõi:
 * 1. Chỉ nối Content / Quảng cáo / Landing Page / Email với Lead, Khách và Giao dịch khi có định danh có căn cứ
 *    (click ID, ad/campaign ID, content trackingCode/utmContent, emailCampaignId, landingPageId, hoặc UTM/referrer hợp lệ).
 * 2. Chống tính trùng giữa các kênh: mỗi giao dịch khách hàng chỉ ghi nhận 100% giá trị vào 1 kênh chính (Primary Winner)
 *    theo quy tắc đã lưu (EXACT_ID_PRIORITY | LAST_GROUNDED_TOUCH | FIRST_GROUNDED_TOUCH); các chạm phụ ghi ở assistedTouches.
 * 3. Nguồn không xác định phải giữ riêng ở bucket UNKNOWN — tuyệt đối không trộn vào kênh đặt tên hoặc tự suy diễn.
 * 4. Chi phí chung (không gắn adCampaignId) phải có quy tắc phân bổ công khai và khớp 100% từng đồng.
 * 5. Không trình bày attribution hoặc so sánh trước–sau thành quan hệ nhân quả.
 */

export const SOURCE_ATTRIBUTION_VERSION = '2026.12.16-p11.2';

export const ATTRIBUTION_DEDUPE_MODES = [
  'EXACT_ID_PRIORITY',
  'LAST_GROUNDED_TOUCH',
  'FIRST_GROUNDED_TOUCH',
] as const;
export type AttributionDedupeMode = (typeof ATTRIBUTION_DEDUPE_MODES)[number];

export const SHARED_COST_ALLOCATION_METHODS = [
  'NONE_KEEP_SEPARATE',
  'PROPORTIONAL_ATTRIBUTED_REVENUE',
  'PROPORTIONAL_DIRECT_AD_SPEND',
  'EQUAL_ACTIVE_CHANNELS',
] as const;
export type SharedCostAllocationMethod = (typeof SHARED_COST_ALLOCATION_METHODS)[number];

export const SOURCE_CHANNEL_BUCKETS = [
  'ADS',
  'CONTENT',
  'LANDING_PAGE',
  'EMAIL',
  'UNKNOWN',
] as const;
export type SourceChannelBucket = (typeof SOURCE_CHANNEL_BUCKETS)[number];

export type GroundedEvidenceType =
  | 'AD_CLICK_ID'
  | 'AD_HIERARCHY_ID'
  | 'CONTENT_TRACKING_CODE'
  | 'EMAIL_CAMPAIGN_TRACKED_LINK'
  | 'LANDING_PAGE_SUBMISSION'
  | 'ORGANIC_UTM_REFERRER'
  | 'NONE';

export const NON_CAUSALITY_NOTICE_VI =
  'Lưu ý: Số liệu ghi nhận nguồn (attribution) và so sánh trước–sau chỉ phản ánh tương quan theo định danh đối chiếu và mốc thời gian; không khẳng định quan hệ nhân quả hay hiệu quả thuần (incrementality).';

export interface SourceAttributionRuleConfig {
  version: string;
  dedupeMode: AttributionDedupeMode;
  sharedCostMethod: SharedCostAllocationMethod;
  /** Bắt buộc luôn giữ riêng nguồn không xác định */
  keepUnknownBucketSeparate: true;
  /** Cấm ghép chỉ vì cùng khoảng thời gian sau khi đăng bài */
  forbidTimeProximityOnlyLinking: true;
  /** Cấm suy diễn quan hệ nhân quả */
  causalClaimBlocked: true;
  crossChannelTieBreaker: 'HIGHER_EVIDENCE_STRENGTH_THEN_LATEST';
  updatedAt?: string;
}

export const DEFAULT_SOURCE_ATTRIBUTION_RULE: SourceAttributionRuleConfig = {
  version: SOURCE_ATTRIBUTION_VERSION,
  dedupeMode: 'LAST_GROUNDED_TOUCH',
  sharedCostMethod: 'NONE_KEEP_SEPARATE',
  keepUnknownBucketSeparate: true,
  forbidTimeProximityOnlyLinking: true,
  causalClaimBlocked: true,
  crossChannelTieBreaker: 'HIGHER_EVIDENCE_STRENGTH_THEN_LATEST',
};

export interface GroundedSourceSignalInput {
  channel?: string | null;
  fbclid?: string | null;
  gclid?: string | null;
  adCampaignId?: string | null;
  adSetId?: string | null;
  adId?: string | null;
  externalCampaignId?: string | null;
  externalAdId?: string | null;
  trackingCode?: string | null;
  contentPublishLinkId?: string | null;
  autoPostId?: string | null;
  facebookPostId?: string | null;
  emailCampaignId?: string | null;
  landingPageId?: string | null;
  landingPageBlockId?: string | null;
  landingPage?: string | null;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  utmTerm?: string | null;
  capturedAt?: Date | string | null;
}

export interface GroundedSourceResolution {
  attributed: boolean;
  sourceCategory: SourceChannelBucket;
  channelKey: string;
  channelLabel: string;
  evidenceType: GroundedEvidenceType;
  /** Mức độ chặt chẽ của định danh đối chiếu (0 = không có căn cứ, 5 = click ID / tracking code chuẩn) */
  evidenceStrength: number;
  matchedIdentifiers: string[];
  capturedAt: string | null;
}

function cleanStr(v: string | null | undefined): string | null {
  const s = String(v ?? '').trim();
  return s.length > 0 ? s : null;
}

function hasValidUtmInUrl(rawUrl: string | null | undefined): boolean {
  const u = cleanStr(rawUrl);
  if (!u) return false;
  return /[?&](utm_source|utm_campaign|utm_content|fbclid|gclid|lp_id|ref)=/i.test(u);
}

export function resolveGroundedSourceEvidence(
  input: GroundedSourceSignalInput,
  knownTrackingCodes?: Set<string>,
): GroundedSourceResolution {
  const capturedAt = input.capturedAt ? new Date(input.capturedAt).toISOString() : null;
  const fbclid = cleanStr(input.fbclid);
  const gclid = cleanStr(input.gclid);
  const adCampaignId = cleanStr(input.adCampaignId);
  const adSetId = cleanStr(input.adSetId);
  const adId = cleanStr(input.adId);
  const extCamp = cleanStr(input.externalCampaignId);
  const extAd = cleanStr(input.externalAdId);
  const trackingCode = cleanStr(input.trackingCode) ?? cleanStr(input.utmContent);
  const contentLinkId = cleanStr(input.contentPublishLinkId);
  const autoPostId = cleanStr(input.autoPostId);
  const fbPostId = cleanStr(input.facebookPostId);
  const emailCampaignId = cleanStr(input.emailCampaignId);
  const landingPageId = cleanStr(input.landingPageId);
  const landingPageUrl = cleanStr(input.landingPage);
  const referrer = cleanStr(input.referrer);
  const utmSource = cleanStr(input.utmSource)?.toLowerCase() ?? null;
  const utmMedium = cleanStr(input.utmMedium)?.toLowerCase() ?? null;
  const utmCampaign = cleanStr(input.utmCampaign);

  const ids: string[] = [];

  // 1. Paid Ads Click IDs (Meta fbclid / Google gclid)
  if (fbclid || gclid) {
    if (fbclid) ids.push(`fbclid:${fbclid}`);
    if (gclid) ids.push(`gclid:${gclid}`);
    const platform = fbclid ? 'META' : 'GOOGLE';
    return {
      attributed: true,
      sourceCategory: 'ADS',
      channelKey: `ADS:${adCampaignId ?? extCamp ?? platform}`,
      channelLabel: `Quảng cáo ${platform}${utmCampaign ? ` · ${utmCampaign}` : ''}`,
      evidenceType: 'AD_CLICK_ID',
      evidenceStrength: 5,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 2. Email Campaign tracked link
  if (emailCampaignId || utmMedium === 'email' || utmSource === 'email') {
    if (emailCampaignId) ids.push(`emailCampaignId:${emailCampaignId}`);
    if (trackingCode) ids.push(`tracking:${trackingCode}`);
    if (utmCampaign) ids.push(`utmCampaign:${utmCampaign}`);
    return {
      attributed: true,
      sourceCategory: 'EMAIL',
      channelKey: `EMAIL:${emailCampaignId ?? utmCampaign ?? 'campaign'}`,
      channelLabel: `Email Marketing${utmCampaign ? ` · ${utmCampaign}` : ''}`,
      evidenceType: 'EMAIL_CAMPAIGN_TRACKED_LINK',
      evidenceStrength: emailCampaignId ? 5 : 4,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 3. Content Publish Tracking / Post ID / Content UTM
  const isKnownContentCode =
    Boolean(contentLinkId || autoPostId || fbPostId) ||
    Boolean(trackingCode && knownTrackingCodes?.has(trackingCode)) ||
    utmMedium === 'social' ||
    utmMedium === 'video';

  if (isKnownContentCode) {
    if (contentLinkId) ids.push(`contentPublishLinkId:${contentLinkId}`);
    if (autoPostId) ids.push(`autoPostId:${autoPostId}`);
    if (fbPostId) ids.push(`facebookPostId:${fbPostId}`);
    if (trackingCode) ids.push(`trackingCode:${trackingCode}`);
    return {
      attributed: true,
      sourceCategory: 'CONTENT',
      channelKey: `CONTENT:${autoPostId ?? fbPostId ?? trackingCode ?? utmCampaign ?? 'post'}`,
      channelLabel: `Nội dung ${utmSource ? utmSource.toUpperCase() : 'Social'}${trackingCode ? ` · ${trackingCode}` : ''}`,
      evidenceType: 'CONTENT_TRACKING_CODE',
      evidenceStrength:
        contentLinkId ||
        autoPostId ||
        fbPostId ||
        (trackingCode && knownTrackingCodes?.has(trackingCode))
          ? 5
          : 4,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 4. Explicit Ad Hierarchy IDs (adCampaignId / adSetId / adId / externalCampaignId)
  if (adCampaignId || adSetId || adId || extCamp || extAd) {
    if (adCampaignId) ids.push(`adCampaignId:${adCampaignId}`);
    if (adSetId) ids.push(`adSetId:${adSetId}`);
    if (adId) ids.push(`adId:${adId}`);
    if (extCamp) ids.push(`externalCampaignId:${extCamp}`);
    if (extAd) ids.push(`externalAdId:${extAd}`);
    const ch = cleanStr(input.channel)?.toUpperCase() || 'ADS';
    return {
      attributed: true,
      sourceCategory: 'ADS',
      channelKey: `ADS:${adCampaignId ?? extCamp ?? ch}`,
      channelLabel: `Quảng cáo (${ch})${utmCampaign ? ` · ${utmCampaign}` : ''}`,
      evidenceType: 'AD_HIERARCHY_ID',
      evidenceStrength: 4,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 5. Grounded Landing Page ID / tracked Landing Page URL
  if (landingPageId || hasValidUtmInUrl(landingPageUrl)) {
    if (landingPageId) ids.push(`landingPageId:${landingPageId}`);
    if (cleanStr(input.landingPageBlockId)) ids.push(`block:${cleanStr(input.landingPageBlockId)}`);
    if (landingPageUrl) ids.push(`landingPageUrl:${landingPageUrl.slice(0, 120)}`);
    return {
      attributed: true,
      sourceCategory: 'LANDING_PAGE',
      channelKey: `LANDING_PAGE:${landingPageId ?? utmCampaign ?? 'page'}`,
      channelLabel: `Landing Page${landingPageId ? ` (${landingPageId.slice(0, 8)})` : ''}${utmCampaign ? ` · ${utmCampaign}` : ''}`,
      evidenceType: 'LANDING_PAGE_SUBMISSION',
      evidenceStrength: landingPageId ? 4 : 3,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 6. Grounded Organic UTM parameters or valid external referrer
  if ((utmSource && utmCampaign) || utmSource || referrer) {
    if (utmSource) ids.push(`utmSource:${utmSource}`);
    if (utmCampaign) ids.push(`utmCampaign:${utmCampaign}`);
    if (referrer) ids.push(`referrer:${referrer.slice(0, 120)}`);
    const bucket: SourceChannelBucket =
      utmSource === 'facebook' ||
      utmSource === 'tiktok' ||
      utmSource === 'zalo' ||
      utmSource === 'video'
        ? 'CONTENT'
        : 'LANDING_PAGE';
    return {
      attributed: true,
      sourceCategory: bucket,
      channelKey: `${bucket}:${utmSource ?? 'referrer'}:${utmCampaign ?? 'organic'}`,
      channelLabel: `${utmSource ?? 'Referrer'}${utmCampaign ? ` · ${utmCampaign}` : ''}`,
      evidenceType: 'ORGANIC_UTM_REFERRER',
      evidenceStrength: utmSource && utmCampaign ? 3 : 2,
      matchedIdentifiers: ids,
      capturedAt,
    };
  }

  // 7. NO grounded identifier -> strictly UNKNOWN_SOURCE_BUCKET
  return {
    attributed: false,
    sourceCategory: 'UNKNOWN',
    channelKey: 'UNKNOWN',
    channelLabel: 'Nguồn không xác định (Unattributed)',
    evidenceType: 'NONE',
    evidenceStrength: 0,
    matchedIdentifiers: [],
    capturedAt,
  };
}

export interface ReconcileLeadSourceFact {
  id: string;
  customerId?: string | null;
  landingPageId?: string | null;
  landingPageBlockId?: string | null;
  createdAt: Date | string;
  touches?: GroundedSourceSignalInput[];
}

export interface ReconcileEvidenceLinkFact {
  targetEntityType: 'LEAD' | 'CUSTOMER' | 'FINANCE_ORDER' | 'SALES_ORDER';
  targetEntityId: string;
  signal: GroundedSourceSignalInput;
}

export interface ReconcileAdSpendFact {
  adCampaignId?: string | null;
  date: Date | string;
  spend: number;
}

export interface ReconcileExpenseFact {
  id: string;
  category: string;
  amount: number;
  expenseDate: Date | string;
  adCampaignId?: string | null;
  isSharedCost?: boolean;
}

function toMs(v: Date | string | null | undefined): number {
  if (!v) return 0;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : 0;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function pickPrimaryResolution(
  candidates: GroundedSourceResolution[],
  dedupeMode: AttributionDedupeMode,
): { winner: GroundedSourceResolution; assisted: GroundedSourceResolution[] } {
  const grounded = candidates.filter((c) => c.attributed);
  if (!grounded.length) {
    return {
      winner: {
        attributed: false,
        sourceCategory: 'UNKNOWN',
        channelKey: 'UNKNOWN',
        channelLabel: 'Nguồn không xác định (Unattributed)',
        evidenceType: 'NONE',
        evidenceStrength: 0,
        matchedIdentifiers: [],
        capturedAt: null,
      },
      assisted: [],
    };
  }

  const sorted = [...grounded].sort((a, b) => {
    const ta = a.capturedAt ? toMs(a.capturedAt) : 0;
    const tb = b.capturedAt ? toMs(b.capturedAt) : 0;
    if (dedupeMode === 'EXACT_ID_PRIORITY') {
      if (b.evidenceStrength !== a.evidenceStrength) return b.evidenceStrength - a.evidenceStrength;
      return tb - ta;
    }
    if (dedupeMode === 'FIRST_GROUNDED_TOUCH') {
      if (ta !== tb) return ta - tb;
      return b.evidenceStrength - a.evidenceStrength;
    }
    // LAST_GROUNDED_TOUCH (default)
    if (tb !== ta) return tb - ta;
    return b.evidenceStrength - a.evidenceStrength;
  });

  const winner = sorted[0]!;
  const assistedMap = new Map<string, GroundedSourceResolution>();
  for (const c of sorted.slice(1)) {
    if (c.channelKey !== winner.channelKey && !assistedMap.has(c.channelKey)) {
      assistedMap.set(c.channelKey, c);
    }
  }
  return { winner, assisted: [...assistedMap.values()] };
}

export function allocateSharedCosts(params: {
  method: SharedCostAllocationMethod;
  totalSharedCost: number;
  attributedChannels: Array<{
    channelKey: string;
    attributedNetRevenue: number;
    directSpend: number;
  }>;
}): {
  method: SharedCostAllocationMethod;
  totalSharedCostVnd: number;
  allocatedByChannel: Record<string, number>;
  unallocatedSharedCostVnd: number;
  formulaVi: string;
} {
  const total = roundMoney(Math.max(0, params.totalSharedCost));
  const allocatedByChannel: Record<string, number> = {};
  for (const ch of params.attributedChannels) {
    allocatedByChannel[ch.channelKey] = 0;
  }

  if (total <= 0) {
    return {
      method: params.method,
      totalSharedCostVnd: 0,
      allocatedByChannel,
      unallocatedSharedCostVnd: 0,
      formulaVi: 'Không phát sinh chi phí chung trong kỳ đo.',
    };
  }

  if (params.method === 'NONE_KEEP_SEPARATE' || params.attributedChannels.length === 0) {
    return {
      method: params.method,
      totalSharedCostVnd: total,
      allocatedByChannel,
      unallocatedSharedCostVnd: total,
      formulaVi:
        'Giữ riêng chi phí chung ở dòng UNALLOCATED_SHARED_COSTS, không phân bổ ép vào từng kênh khi chưa có quy tắc chia.',
    };
  }

  let weights: Array<{ key: string; weight: number }> = [];
  let basisNameVi = '';
  if (params.method === 'PROPORTIONAL_ATTRIBUTED_REVENUE') {
    weights = params.attributedChannels.map((c) => ({
      key: c.channelKey,
      weight: Math.max(0, c.attributedNetRevenue),
    }));
    basisNameVi =
      'tỷ trọng doanh thu đã ghi nhận trên các kênh có nguồn xác định (không chia vào UNKNOWN)';
  } else if (params.method === 'PROPORTIONAL_DIRECT_AD_SPEND') {
    weights = params.attributedChannels.map((c) => ({
      key: c.channelKey,
      weight: Math.max(0, c.directSpend),
    }));
    basisNameVi = 'tỷ trọng chi phí quảng cáo trực tiếp (AdDailyStat + Expense theo campaign)';
  } else {
    weights = params.attributedChannels.map((c) => ({ key: c.channelKey, weight: 1 }));
    basisNameVi = 'chia đều cho các kênh có định danh nguồn hoạt động trong kỳ';
  }

  const totalWeight = weights.reduce((s, w) => s + w.weight, 0);
  if (totalWeight <= 0) {
    return {
      method: params.method,
      totalSharedCostVnd: total,
      allocatedByChannel,
      unallocatedSharedCostVnd: total,
      formulaVi: `Mẫu số phân bổ theo ${basisNameVi} bằng 0 nên toàn bộ ${total}đ được giữ ở dòng chưa phân bổ.`,
    };
  }

  let assignedSum = 0;
  weights.forEach((w, idx) => {
    const share =
      idx === weights.length - 1
        ? roundMoney(total - assignedSum)
        : roundMoney((total * w.weight) / totalWeight);
    allocatedByChannel[w.key] = share;
    assignedSum = roundMoney(assignedSum + share);
  });

  return {
    method: params.method,
    totalSharedCostVnd: total,
    allocatedByChannel,
    unallocatedSharedCostVnd: roundMoney(total - assignedSum),
    formulaVi: `Phân bổ công khai ${total}đ theo ${basisNameVi} (mẫu số = ${roundMoney(totalWeight)}).`,
  };
}

export function reconcileCrossChannelAttributionAndCosts(input: {
  preset?: string;
  from?: string;
  to?: string;
  timeZone?: string;
  now?: Date;
  ruleConfig?: Partial<SourceAttributionRuleConfig>;
  knownTrackingCodes?: string[];
  leads: ReconcileLeadSourceFact[];
  orders: ContractOrderFact[];
  evidenceLinks?: ReconcileEvidenceLinkFact[];
  adSpends?: ReconcileAdSpendFact[];
  expenses?: ReconcileExpenseFact[];
  paginationMetaPassed?: Record<string, unknown>;
}) {
  const pagCheck = assertUnpaginatedMetricQuery(input.paginationMetaPassed);
  const range = resolveSalesReportRange({
    preset: input.preset ?? (input.from && input.to ? 'custom' : '30d'),
    from: input.from,
    to: input.to,
    timeZone: input.timeZone ?? DEFAULT_SALES_REPORT_TIMEZONE,
    now: input.now,
  });
  const rangeFromMs = range.fromUtc.getTime();
  const rangeToMs = range.toUtc.getTime();
  const inPeriod = (v: Date | string | null | undefined) => {
    const t = toMs(v);
    return t >= rangeFromMs && t <= rangeToMs;
  };

  const rule: SourceAttributionRuleConfig = {
    ...DEFAULT_SOURCE_ATTRIBUTION_RULE,
    ...input.ruleConfig,
    keepUnknownBucketSeparate: true,
    forbidTimeProximityOnlyLinking: true,
    causalClaimBlocked: true,
  };
  const knownCodes = new Set(
    (input.knownTrackingCodes ?? []).map((s) => String(s).trim()).filter(Boolean),
  );

  // Build explicit evidence links lookup
  const linksByTarget = new Map<string, GroundedSourceResolution[]>();
  for (const link of input.evidenceLinks ?? []) {
    const res = resolveGroundedSourceEvidence(link.signal, knownCodes);
    const k = `${link.targetEntityType}:${link.targetEntityId}`;
    const arr = linksByTarget.get(k) ?? [];
    arr.push(res);
    linksByTarget.set(k, arr);
  }

  // Resolve each Lead in period
  const leadResolutions = new Map<
    string,
    {
      winner: GroundedSourceResolution;
      assisted: GroundedSourceResolution[];
      lead: ReconcileLeadSourceFact;
    }
  >();
  const leadsByCustomer = new Map<
    string,
    Array<{
      lead: ReconcileLeadSourceFact;
      winner: GroundedSourceResolution;
      touches: GroundedSourceResolution[];
    }>
  >();

  for (const l of input.leads) {
    const candidates: GroundedSourceResolution[] = [
      ...(linksByTarget.get(`LEAD:${l.id}`) ?? []),
      ...(l.landingPageId
        ? [
            resolveGroundedSourceEvidence(
              {
                landingPageId: l.landingPageId,
                landingPageBlockId: l.landingPageBlockId,
                capturedAt: l.createdAt,
              },
              knownCodes,
            ),
          ]
        : []),
      ...(l.touches ?? []).map((t) =>
        resolveGroundedSourceEvidence(
          { ...t, capturedAt: t.capturedAt ?? l.createdAt },
          knownCodes,
        ),
      ),
    ];
    const picked = pickPrimaryResolution(candidates, rule.dedupeMode);
    leadResolutions.set(l.id, { ...picked, lead: l });
    if (l.customerId) {
      const list = leadsByCustomer.get(l.customerId) ?? [];
      list.push({
        lead: l,
        winner: picked.winner,
        touches: candidates.filter((c) => c.attributed),
      });
      leadsByCustomer.set(l.customerId, list);
    }
  }

  type ChannelAgg = {
    channelKey: string;
    channelLabel: string;
    sourceCategory: SourceChannelBucket;
    leadsCount: number;
    leadIds: Set<string>;
    ordersCount: number;
    assistedOrdersCount: number;
    netRevenue: number;
    netCashFlow: number;
    directSpend: number;
    allocatedSharedCost: number;
    evidenceTypes: Set<GroundedEvidenceType>;
  };

  const channels = new Map<string, ChannelAgg>();
  const unknownBucket = {
    sourceKey: 'UNKNOWN',
    sourceLabel: 'Nguồn không xác định (Unattributed)',
    leadsCount: 0,
    ordersCount: 0,
    netRevenue: 0,
    netCashFlow: 0,
  };

  const ensureChannel = (res: GroundedSourceResolution): ChannelAgg => {
    let row = channels.get(res.channelKey);
    if (!row) {
      row = {
        channelKey: res.channelKey,
        channelLabel: res.channelLabel,
        sourceCategory: res.sourceCategory,
        leadsCount: 0,
        leadIds: new Set(),
        ordersCount: 0,
        assistedOrdersCount: 0,
        netRevenue: 0,
        netCashFlow: 0,
        directSpend: 0,
        allocatedSharedCost: 0,
        evidenceTypes: new Set(),
      };
      channels.set(res.channelKey, row);
    }
    row.evidenceTypes.add(res.evidenceType);
    return row;
  };

  let crossChannelOverlapLeadsCount = 0;
  for (const l of input.leads) {
    if (!inPeriod(l.createdAt)) continue;
    const picked = leadResolutions.get(l.id)!;
    if (!picked.winner.attributed) {
      unknownBucket.leadsCount += 1;
      continue;
    }
    if (picked.assisted.length > 0) crossChannelOverlapLeadsCount += 1;
    const ch = ensureChannel(picked.winner);
    if (!ch.leadIds.has(l.id)) {
      ch.leadIds.add(l.id);
      ch.leadsCount += 1;
    }
  }

  // Dedupe & attribute customer orders (NEVER count PLATFORM_BILLING, NEVER double count across channels)
  const seenOrders = new Set<string>();
  let platformBillingExcludedCount = 0;
  let duplicateOrdersSkippedCount = 0;
  let crossChannelOverlapOrdersCount = 0;
  let totalQualifyingCustomerRevenue = 0;
  let totalQualifyingCustomerCashFlow = 0;

  const orderAttributions: Array<{
    orderId: string;
    sourceModel: string;
    winningChannelKey: string;
    evidenceType: GroundedEvidenceType;
    assistedChannels: string[];
    netRevenue: number;
  }> = [];

  for (const o of input.orders) {
    if (o.sourceModel === 'PLATFORM_PAYMENT_ORDER' || o.sourceModel === 'PLATFORM_CREDIT_TX') {
      platformBillingExcludedCount += 1;
      continue;
    }
    const uKey = `${o.sourceModel}:${o.id}`;
    if (seenOrders.has(uKey)) {
      duplicateOrdersSkippedCount += 1;
      continue;
    }
    seenOrders.add(uKey);

    const st = String(o.status || '').toUpperCase();
    if (st === 'CANCELLED' || st === 'DRAFT') continue;

    // Calculate net paid cash flow & recognized net revenue for the order inside period
    let paid = 0;
    let refunded = 0;
    let earliestPaidAt: Date | string | null = null;
    for (const p of o.payments ?? []) {
      const amt = Number(p.amount || 0);
      if (o.sourceModel === 'SALES_ORDER') {
        const isRef = p.kind === 'REFUND' || p.status === 'REFUNDED';
        if (isRef) {
          if (inPeriod(p.paidAt)) refunded += amt;
        } else {
          if (!earliestPaidAt && p.paidAt) earliestPaidAt = p.paidAt;
          if (inPeriod(p.paidAt)) paid += amt;
        }
      } else {
        // FINANCE_ORDER: REFUNDED is a status flip on an existing Payment (avoid double-subtract!)
        if (p.status === 'COMPLETED') {
          if (!earliestPaidAt && p.paidAt) earliestPaidAt = p.paidAt;
          if (inPeriod(p.paidAt)) paid += amt;
        }
      }
    }
    const netCash = roundMoney(Math.max(0, paid - refunded));
    const isCodUncollected =
      String(o.paymentMethod || '').toUpperCase() === 'COD' &&
      netCash <= 0 &&
      (o.amountPaid ?? 0) <= 0;
    if (isCodUncollected) continue;

    const anchorTime = o.exportedAt ?? earliestPaidAt ?? o.orderedAt ?? o.createdAt;
    if (!inPeriod(anchorTime) && netCash <= 0) continue;

    const orderNetRev =
      o.sourceModel === 'SALES_ORDER'
        ? roundMoney(
            o.exportedAt && inPeriod(o.exportedAt)
              ? Number(o.recognizedGrossAmount ?? o.total ?? 0)
              : netCash,
          )
        : netCash;
    if (orderNetRev <= 0 && netCash <= 0) continue;

    const orderMs = toMs(o.orderedAt ?? o.createdAt ?? anchorTime);
    const candidates: GroundedSourceResolution[] = [
      ...(linksByTarget.get(`${o.sourceModel}:${o.id}`) ?? []),
    ];
    if (o.leadId && leadResolutions.has(o.leadId)) {
      const lr = leadResolutions.get(o.leadId)!;
      if (lr.winner.attributed) candidates.push(lr.winner);
      candidates.push(...lr.assisted);
    }
    if (o.customerId) {
      candidates.push(...(linksByTarget.get(`CUSTOMER:${o.customerId}`) ?? []));
      for (const cl of leadsByCustomer.get(o.customerId) ?? []) {
        // Strictly prevent future leads created AFTER the order from hijacking earlier purchases
        if (toMs(cl.lead.createdAt) <= orderMs || orderMs === 0) {
          candidates.push(...cl.touches);
        }
      }
    }

    const picked = pickPrimaryResolution(candidates, rule.dedupeMode);
    totalQualifyingCustomerRevenue = roundMoney(totalQualifyingCustomerRevenue + orderNetRev);
    totalQualifyingCustomerCashFlow = roundMoney(totalQualifyingCustomerCashFlow + netCash);

    if (!picked.winner.attributed) {
      unknownBucket.ordersCount += 1;
      unknownBucket.netRevenue = roundMoney(unknownBucket.netRevenue + orderNetRev);
      unknownBucket.netCashFlow = roundMoney(unknownBucket.netCashFlow + netCash);
      orderAttributions.push({
        orderId: o.id,
        sourceModel: o.sourceModel,
        winningChannelKey: 'UNKNOWN',
        evidenceType: 'NONE',
        assistedChannels: [],
        netRevenue: orderNetRev,
      });
      continue;
    }

    const winCh = ensureChannel(picked.winner);
    winCh.ordersCount += 1;
    winCh.netRevenue = roundMoney(winCh.netRevenue + orderNetRev);
    winCh.netCashFlow = roundMoney(winCh.netCashFlow + netCash);
    if (picked.assisted.length > 0) {
      crossChannelOverlapOrdersCount += 1;
      for (const a of picked.assisted) {
        ensureChannel(a).assistedOrdersCount += 1;
      }
    }
    orderAttributions.push({
      orderId: o.id,
      sourceModel: o.sourceModel,
      winningChannelKey: winCh.channelKey,
      evidenceType: picked.winner.evidenceType,
      assistedChannels: picked.assisted.map((a) => a.channelKey),
      netRevenue: orderNetRev,
    });
  }

  // Direct Ads Spend + Shared Expenses allocation
  const syncedCampaigns = new Set<string>();
  const directSpendByCampaign = new Map<string, number>();
  let totalDirectSpend = 0;

  for (const ad of input.adSpends ?? []) {
    if (!inPeriod(ad.date)) continue;
    const sp = Number(ad.spend || 0);
    totalDirectSpend = roundMoney(totalDirectSpend + sp);
    if (ad.adCampaignId) {
      syncedCampaigns.add(ad.adCampaignId);
      directSpendByCampaign.set(
        ad.adCampaignId,
        roundMoney((directSpendByCampaign.get(ad.adCampaignId) ?? 0) + sp),
      );
    }
  }

  let totalSharedCost = 0;
  let deduplicatedAdExpenseSkipped = 0;
  for (const e of input.expenses ?? []) {
    if (!inPeriod(e.expenseDate)) continue;
    const amt = Number(e.amount || 0);
    if (
      String(e.category).toUpperCase() === 'ADVERTISING' &&
      e.adCampaignId &&
      syncedCampaigns.has(e.adCampaignId)
    ) {
      deduplicatedAdExpenseSkipped = roundMoney(deduplicatedAdExpenseSkipped + amt);
      continue;
    }
    if (e.adCampaignId && !e.isSharedCost) {
      directSpendByCampaign.set(
        e.adCampaignId,
        roundMoney((directSpendByCampaign.get(e.adCampaignId) ?? 0) + amt),
      );
      totalDirectSpend = roundMoney(totalDirectSpend + amt);
    } else {
      totalSharedCost = roundMoney(totalSharedCost + amt);
    }
  }

  // Map direct campaign spends to ADS channels
  let unallocatedDirectCampaignSpend = 0;
  for (const [campId, sp] of directSpendByCampaign.entries()) {
    const chKey = `ADS:${campId}`;
    const existing = channels.get(chKey);
    if (existing) {
      existing.directSpend = roundMoney(existing.directSpend + sp);
    } else {
      unallocatedDirectCampaignSpend = roundMoney(unallocatedDirectCampaignSpend + sp);
    }
  }

  const channelList = [...channels.values()];
  const sharedAlloc = allocateSharedCosts({
    method: rule.sharedCostMethod,
    totalSharedCost,
    attributedChannels: channelList.map((c) => ({
      channelKey: c.channelKey,
      attributedNetRevenue: c.netRevenue,
      directSpend: c.directSpend,
    })),
  });
  for (const ch of channelList) {
    ch.allocatedSharedCost = sharedAlloc.allocatedByChannel[ch.channelKey] ?? 0;
  }

  const sumChannelsRev = roundMoney(channelList.reduce((s, c) => s + c.netRevenue, 0));
  const reconciledSumRev = roundMoney(sumChannelsRev + unknownBucket.netRevenue);

  return {
    version: SOURCE_ATTRIBUTION_VERSION,
    range: {
      preset: range.preset,
      timeZone: range.timeZone,
      fromUtc: range.fromUtc.toISOString(),
      toUtc: range.toUtc.toISOString(),
    },
    paginationAudit: pagCheck,
    ruleApplied: rule,
    causalClaimBlocked: true as const,
    reportingStandard: 'CORRELATION_ONLY_NON_CAUSAL' as const,
    causalityNoticeVi: NON_CAUSALITY_NOTICE_VI,
    channels: channelList.map((c) => ({
      channelKey: c.channelKey,
      channelLabel: c.channelLabel,
      sourceCategory: c.sourceCategory,
      leadsCount: c.leadsCount,
      ordersCount: c.ordersCount,
      assistedOrdersCount: c.assistedOrdersCount,
      netRevenue: c.netRevenue,
      netCashFlow: c.netCashFlow,
      directSpend: c.directSpend,
      allocatedSharedCost: c.allocatedSharedCost,
      totalAttributedCost: roundMoney(c.directSpend + c.allocatedSharedCost),
      evidenceTypes: [...c.evidenceTypes],
    })),
    unknownBucket,
    sharedCostAllocation: {
      ...sharedAlloc,
      unallocatedDirectCampaignSpend,
      deduplicatedAdExpenseSkipped,
    },
    reconciliation: {
      totalQualifyingCustomerRevenue,
      totalQualifyingCustomerCashFlow,
      attributedChannelsRevenue: sumChannelsRev,
      unknownBucketRevenue: unknownBucket.netRevenue,
      revenueReconcilesExact: Math.abs(totalQualifyingCustomerRevenue - reconciledSumRev) < 0.01,
      crossChannelOverlapLeadsCount,
      crossChannelOverlapOrdersCount,
      platformBillingExcludedCount,
      duplicateOrdersSkippedCount,
    },
    orderAttributions,
  };
}

const CAUSAL_ATTRIBUTION_PATTERNS = [
  /chứng minh\s+nhân quả/i,
  /do\s+.*\s+gây ra\s+100%/i,
  /tạo ra trực tiếp\s+nhờ/i,
  /\bcausal(ly|ity)?\b/i,
  /\bproved?\s+that\b/i,
];

export function validateNonCausalAttributionSummary(text: string): {
  safe: boolean;
  reasonVi: string | null;
} {
  const s = String(text ?? '');
  for (const p of CAUSAL_ATTRIBUTION_PATTERNS) {
    if (p.test(s)) {
      return {
        safe: false,
        reasonVi:
          'Không được trình bày attribution hoặc so sánh trước–sau thành quan hệ nhân quả theo Contract 11.2.',
      };
    }
  }
  return { safe: true, reasonVi: null };
}
