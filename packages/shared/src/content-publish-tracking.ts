/**
 * Prompt 9.3 — Nối xuất bản với đo lường.
 * Shared pure helpers for:
 * 1. Consistent campaign & source tracking codes across Facebook, Video, and Email.
 * 2. Strict destination URL validation & query/fragment-safe UTM attachment.
 * 3. Approved content integrity fingerprinting (never mutate approved copy).
 * 4. Reconcilable attribution matching (conversations, leads, transactions)
 *    while explicitly excluding unattributed post-publish revenue.
 */

import type { ContentResourceType } from './content-context';

export const PUBLISH_TRACKING_CHANNELS = ['FACEBOOK', 'VIDEO', 'EMAIL'] as const;
export type PublishTrackingChannel = (typeof PUBLISH_TRACKING_CHANNELS)[number];

export const PUBLISH_FLOW_TARGET_TYPES = [
  'AUTO_POST',
  'VIDEO_RECORDING',
  'EMAIL_CAMPAIGN',
] as const;
export type PublishFlowTargetType = (typeof PUBLISH_FLOW_TARGET_TYPES)[number];

export type PublishPublicationStatus =
  'LINKED_READY' | 'SCHEDULED' | 'PUBLISHED' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface PublishTrackingSpec {
  channel: PublishTrackingChannel;
  campaignCode: string;
  trackingCode: string;
  utmSource: 'facebook' | 'video' | 'email';
  utmMedium: 'social' | 'video' | 'email';
  utmCampaign: string;
  utmContent: string;
  messengerRefPayload: string;
}

export interface TrackedUrlValidationResult {
  valid: boolean;
  reason?: string;
  cleanUrl: string | null;
  trackedUrl: string | null;
}

export interface PublishTrackingRecord {
  id: string;
  organizationId: string;
  channel: PublishTrackingChannel;
  resourceType: ContentResourceType;
  resourceId: string;
  targetFlowType: PublishFlowTargetType;
  targetFlowId: string;
  missionId: string | null;
  approvalVersion: number | null;
  campaignCode: string;
  trackingCode: string;
  utmSource: 'facebook' | 'video' | 'email';
  utmMedium: 'social' | 'video' | 'email';
  utmCampaign: string;
  utmContent: string;
  messengerRefPayload: string;
  destinationUrl: string | null;
  trackedUrl: string | null;
  contentHash: string;
  publicationStatus: PublishPublicationStatus;
  actualPublishedId: string | null;
  publishedUrl: string | null;
  publishedAt: string | null;
  recordingId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReconcileConversationInput {
  id: string;
  channel: string;
  channelRef?: string | null;
  linkedLeadId?: string | null;
  conversationState?: unknown;
  createdAt: string;
}

export interface ReconcileLeadInput {
  id: string;
  customerId?: string | null;
  email?: string | null;
  createdAt: string;
  attribution?: {
    utmCampaign?: string | null;
    utmContent?: string | null;
    utmSource?: string | null;
    landingPage?: string | null;
    externalAdId?: string | null;
  } | null;
}

export interface ReconcileOrderInput {
  id: string;
  sourceKind: 'ORDER' | 'SALES_ORDER';
  leadId?: string | null;
  customerId?: string | null;
  source?: string | null;
  note?: string | null;
  totalAmount: number;
  paidAmount: number;
  refundedAmount: number;
  occurredAt: string;
}

export interface ReconciledLeadMatch {
  leadId: string;
  customerId: string | null;
  matchReason:
    | 'UTM_CONTENT_EXACT'
    | 'EXTERNAL_POST_ID'
    | 'TRACKED_LANDING_URL'
    | 'UTM_CAMPAIGN_AND_SOURCE'
    | 'EMAIL_CAMPAIGN_CLICK';
  createdAt: string;
}

export interface ReconciledConversationMatch {
  conversationId: string;
  channel: string;
  linkedLeadId: string | null;
  matchReason:
    'LINKED_RECONCILED_LEAD' | 'CHANNEL_REF_TRACKING' | 'STATE_TRACKING_CODE' | 'EXTERNAL_POST_REF';
  createdAt: string;
}

export interface ReconciledTransactionMatch {
  orderId: string;
  sourceKind: 'ORDER' | 'SALES_ORDER';
  leadId: string | null;
  customerId: string | null;
  paidAmount: number;
  totalAmount: number;
  refundedAmount: number;
  matchReason:
    'RECONCILED_LEAD_ORDER' | 'RECONCILED_CUSTOMER_POST_ATTRIBUTION' | 'ORDER_TRACKING_REF';
  occurredAt: string;
}

export interface PublishReconciliationResult {
  linkId: string;
  channel: PublishTrackingChannel;
  campaignCode: string;
  trackingCode: string;
  actualPublishedId: string | null;
  publishedAt: string | null;
  conversationsCount: number;
  leadsCount: number;
  ordersCount: number;
  paidOrdersCount: number;
  reconciledPaidRevenue: number;
  refundedExcludedRevenue: number;
  conversations: ReconciledConversationMatch[];
  leads: ReconciledLeadMatch[];
  transactions: ReconciledTransactionMatch[];
  postPublishBaselineContext: {
    sincePublishedAt: string | null;
    totalOrgOrdersAfterPublishCount: number;
    totalOrgPaidRevenueAfterPublish: number;
    reconciledPaidRevenue: number;
    unattributedOrdersExcludedCount: number;
    unattributedRevenueExcluded: number;
  };
  attributionPolicy: {
    mode: 'EVIDENCE_LINKED_RECONCILIATION_ONLY';
    excludesUnattributedPostPublishRevenue: true;
    nonCausalDisclaimer: string;
  };
}

/** Normalize arbitrary campaign or resource token into lowercase ASCII slug. */
export function sanitizeTrackingToken(
  raw: string | null | undefined,
  fallback = 'campaign',
): string {
  const ascii = String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return ascii || fallback;
}

/** Deterministic browser+server safe 128-bit hex digest of approved text fields. */
export function computeApprovedContentHash(parts: Array<string | null | undefined>): string {
  const canonical = parts.map((p) => String(p ?? '').trim()).join('\n\u241f\n');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i++) {
    const c = canonical.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (h2 ^ ((c + i) & 0xffff)) >>> 0;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `fnv_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}_${canonical.length}`;
}

/** Build deterministic channel-aligned UTM and tracking codes. */
export function buildPublishTrackingSpec(input: {
  channel: PublishTrackingChannel;
  resourceId: string;
  campaignKey?: string | null;
  campaignName?: string | null;
}): PublishTrackingSpec {
  const campaignCode = sanitizeTrackingToken(
    input.campaignKey?.trim() ||
      input.campaignName?.trim() ||
      `camp-${input.resourceId.slice(0, 8)}`,
    'campaign',
  );
  const compactId = sanitizeTrackingToken(input.resourceId.replace(/-/g, ''), 'res').slice(0, 16);

  let utmSource: PublishTrackingSpec['utmSource'] = 'facebook';
  let utmMedium: PublishTrackingSpec['utmMedium'] = 'social';
  let prefix = 'fb';

  if (input.channel === 'VIDEO') {
    utmSource = 'video';
    utmMedium = 'video';
    prefix = 'vid';
  } else if (input.channel === 'EMAIL') {
    utmSource = 'email';
    utmMedium = 'email';
    prefix = 'em';
  }

  const trackingCode = `${prefix}_${compactId}`;
  return {
    channel: input.channel,
    campaignCode,
    trackingCode,
    utmSource,
    utmMedium,
    utmCampaign: campaignCode,
    utmContent: trackingCode,
    messengerRefPayload: `pub_${trackingCode}`,
  };
}

/**
 * Strictly validate an HTTP/HTTPS destination URL and append consistent UTM params
 * while preserving existing query parameters and URL hash fragment.
 */
export function validateAndBuildTrackedUrl(
  rawUrl: string | null | undefined,
  spec: Pick<PublishTrackingSpec, 'utmSource' | 'utmMedium' | 'utmCampaign' | 'utmContent'>,
  opts?: { requireUrl?: boolean },
): TrackedUrlValidationResult {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) {
    if (opts?.requireUrl) {
      return {
        valid: false,
        reason: 'Thiếu đường dẫn đích (URL)',
        cleanUrl: null,
        trackedUrl: null,
      };
    }
    return { valid: true, cleanUrl: null, trackedUrl: null };
  }

  if (/[\s<>"'`]/.test(trimmed) || /^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      reason: 'Đường dẫn đích không hợp lệ hoặc chứa giao thức không an toàn',
      cleanUrl: null,
      trackedUrl: null,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      reason: 'Đường dẫn đích không đúng định dạng URL',
      cleanUrl: null,
      trackedUrl: null,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: 'Đường dẫn đích phải dùng http:// hoặc https://',
      cleanUrl: null,
      trackedUrl: null,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes('.') && host !== 'localhost')) {
    return {
      valid: false,
      reason: 'Tên miền đường dẫn đích không hợp lệ',
      cleanUrl: null,
      trackedUrl: null,
    };
  }

  const cleanUrl = parsed.toString();
  const tracked = new URL(cleanUrl);
  tracked.searchParams.set('utm_source', spec.utmSource);
  tracked.searchParams.set('utm_medium', spec.utmMedium);
  tracked.searchParams.set('utm_campaign', spec.utmCampaign);
  tracked.searchParams.set('utm_content', spec.utmContent);

  return {
    valid: true,
    cleanUrl,
    trackedUrl: tracked.toString(),
  };
}

/** Extract & validate all http(s) anchor destinations inside email HTML without altering link text. */
export function inspectEmailHtmlDestinations(
  html: string | null | undefined,
  spec: Pick<PublishTrackingSpec, 'utmSource' | 'utmMedium' | 'utmCampaign' | 'utmContent'>,
): {
  validLinks: Array<{ original: string; tracked: string }>;
  invalidLinks: Array<{ href: string; reason: string }>;
  primaryDestinationUrl: string | null;
  primaryTrackedUrl: string | null;
} {
  const source = String(html ?? '');
  const validLinks: Array<{ original: string; tracked: string }> = [];
  const invalidLinks: Array<{ href: string; reason: string }> = [];
  const seen = new Set<string>();
  const skipHref = /^(mailto:|tel:|sms:|#)/i;

  const regex = /href\s*=\s*(["'])([\s\S]*?)\1/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(source)) !== null) {
    const rawHref = (match[2] ?? '').replace(/&amp;/g, '&').trim();
    if (!rawHref || skipHref.test(rawHref)) continue;
    if (rawHref.includes('/email-unsubscribe') || rawHref.includes('/email-marketing/public/'))
      continue;
    if (seen.has(rawHref)) continue;
    seen.add(rawHref);

    const res = validateAndBuildTrackedUrl(rawHref, spec, { requireUrl: true });
    if (res.valid && res.cleanUrl && res.trackedUrl) {
      validLinks.push({ original: res.cleanUrl, tracked: res.trackedUrl });
    } else {
      invalidLinks.push({ href: rawHref, reason: res.reason ?? 'URL không hợp lệ' });
    }
  }

  return {
    validLinks,
    invalidLinks,
    primaryDestinationUrl: validLinks[0]?.original ?? null,
    primaryTrackedUrl: validLinks[0]?.tracked ?? null,
  };
}

function stateContainsToken(state: unknown, tokens: string[]): boolean {
  if (!state || !tokens.length) return false;
  let serialized = '';
  try {
    serialized = JSON.stringify(state).toLowerCase();
  } catch {
    return false;
  }
  return tokens.some((t) => t && serialized.includes(t.toLowerCase()));
}

/**
 * Pure reconciliation engine: matches ONLY conversations, leads, and transactions
 * with verifiable attribution evidence; NEVER credits unattributed post-publish revenue.
 */
export function reconcilePublishTracking(input: {
  link: Pick<
    PublishTrackingRecord,
    | 'id'
    | 'channel'
    | 'campaignCode'
    | 'trackingCode'
    | 'utmSource'
    | 'actualPublishedId'
    | 'publishedAt'
  >;
  leads: ReconcileLeadInput[];
  conversations: ReconcileConversationInput[];
  orders: ReconcileOrderInput[];
  emailClickEmails?: Set<string>;
}): PublishReconciliationResult {
  const { link } = input;
  const trackingLower = link.trackingCode.toLowerCase();
  const campaignLower = link.campaignCode.toLowerCase();
  const sourceLower = link.utmSource.toLowerCase();
  const pubId = link.actualPublishedId?.trim() || null;
  const pubIdLower = pubId?.toLowerCase() || null;
  const publishedMs = link.publishedAt ? new Date(link.publishedAt).getTime() : null;

  const matchedLeads: ReconciledLeadMatch[] = [];
  const leadCreatedMap = new Map<string, number>();
  const leadIds = new Set<string>();
  const leadCustomerEarliestMs = new Map<string, number>();

  for (const lead of input.leads) {
    const attr = lead.attribution;
    const utmContent = attr?.utmContent?.trim().toLowerCase() || '';
    const utmCampaign = attr?.utmCampaign?.trim().toLowerCase() || '';
    const utmSource = attr?.utmSource?.trim().toLowerCase() || '';
    const landing = attr?.landingPage?.trim().toLowerCase() || '';
    const extAdId = attr?.externalAdId?.trim().toLowerCase() || '';
    const emailLower = lead.email?.trim().toLowerCase() || '';

    let reason: ReconciledLeadMatch['matchReason'] | null = null;
    if (utmContent && utmContent === trackingLower) {
      reason = 'UTM_CONTENT_EXACT';
    } else if (pubIdLower && extAdId && extAdId === pubIdLower) {
      reason = 'EXTERNAL_POST_ID';
    } else if (landing && landing.includes(`utm_content=${trackingLower}`)) {
      reason = 'TRACKED_LANDING_URL';
    } else if (
      utmCampaign &&
      utmCampaign === campaignLower &&
      (!utmSource || utmSource === sourceLower)
    ) {
      reason = 'UTM_CAMPAIGN_AND_SOURCE';
    } else if (link.channel === 'EMAIL' && emailLower && input.emailClickEmails?.has(emailLower)) {
      reason = 'EMAIL_CAMPAIGN_CLICK';
    }

    if (reason) {
      leadIds.add(lead.id);
      const leadMs = new Date(lead.createdAt).getTime();
      leadCreatedMap.set(lead.id, leadMs);
      if (lead.customerId) {
        const prev = leadCustomerEarliestMs.get(lead.customerId);
        if (prev === undefined || leadMs < prev) {
          leadCustomerEarliestMs.set(lead.customerId, leadMs);
        }
      }
      matchedLeads.push({
        leadId: lead.id,
        customerId: lead.customerId ?? null,
        matchReason: reason,
        createdAt: lead.createdAt,
      });
    }
  }

  const convTokens = [link.trackingCode, `pub_${link.trackingCode}`, ...(pubId ? [pubId] : [])];
  const matchedConversations: ReconciledConversationMatch[] = [];
  for (const conv of input.conversations) {
    const chRef = conv.channelRef?.trim().toLowerCase() || '';
    let reason: ReconciledConversationMatch['matchReason'] | null = null;
    if (conv.linkedLeadId && leadIds.has(conv.linkedLeadId)) {
      reason = 'LINKED_RECONCILED_LEAD';
    } else if (
      chRef &&
      (chRef.includes(trackingLower) || (pubIdLower ? chRef.includes(pubIdLower) : false))
    ) {
      reason =
        pubIdLower && chRef.includes(pubIdLower) ? 'EXTERNAL_POST_REF' : 'CHANNEL_REF_TRACKING';
    } else if (stateContainsToken(conv.conversationState, convTokens)) {
      reason = 'STATE_TRACKING_CODE';
    }

    if (reason) {
      matchedConversations.push({
        conversationId: conv.id,
        channel: conv.channel,
        linkedLeadId: conv.linkedLeadId ?? null,
        matchReason: reason,
        createdAt: conv.createdAt,
      });
    }
  }

  const matchedTransactions: ReconciledTransactionMatch[] = [];
  let reconciledPaidRevenue = 0;
  let refundedExcludedRevenue = 0;
  let paidOrdersCount = 0;

  let totalOrgOrdersAfterPublishCount = 0;
  let totalOrgPaidRevenueAfterPublish = 0;

  for (const ord of input.orders) {
    const ordMs = new Date(ord.occurredAt).getTime();
    const isAfterPublish =
      publishedMs === null || !Number.isFinite(publishedMs) || ordMs >= publishedMs;
    if (isAfterPublish) {
      totalOrgOrdersAfterPublishCount += 1;
      totalOrgPaidRevenueAfterPublish += ord.paidAmount;
    }

    const refBlob = `${ord.source ?? ''} ${ord.note ?? ''}`.toLowerCase();
    let reason: ReconciledTransactionMatch['matchReason'] | null = null;

    if (ord.leadId && leadIds.has(ord.leadId)) {
      reason = 'RECONCILED_LEAD_ORDER';
    } else if (ord.customerId && leadCustomerEarliestMs.has(ord.customerId)) {
      const earliestLeadMs = leadCustomerEarliestMs.get(ord.customerId)!;
      // Only reconcile customer order occurring at/after attributed lead capture
      if (ordMs >= earliestLeadMs) {
        reason = 'RECONCILED_CUSTOMER_POST_ATTRIBUTION';
      }
    } else if (
      refBlob.includes(trackingLower) ||
      (pubIdLower ? refBlob.includes(pubIdLower) : false)
    ) {
      reason = 'ORDER_TRACKING_REF';
    }

    if (reason) {
      matchedTransactions.push({
        orderId: ord.id,
        sourceKind: ord.sourceKind,
        leadId: ord.leadId ?? null,
        customerId: ord.customerId ?? null,
        paidAmount: ord.paidAmount,
        totalAmount: ord.totalAmount,
        refundedAmount: ord.refundedAmount,
        matchReason: reason,
        occurredAt: ord.occurredAt,
      });
      reconciledPaidRevenue += ord.paidAmount;
      refundedExcludedRevenue += ord.refundedAmount;
      if (ord.paidAmount > 0) paidOrdersCount += 1;
    }
  }

  const unattributedOrdersExcludedCount = Math.max(
    0,
    totalOrgOrdersAfterPublishCount -
      matchedTransactions.filter((t) =>
        publishedMs === null ? true : new Date(t.occurredAt).getTime() >= publishedMs,
      ).length,
  );
  const reconciledAfterPublishRevenue = matchedTransactions
    .filter((t) => (publishedMs === null ? true : new Date(t.occurredAt).getTime() >= publishedMs))
    .reduce((sum, t) => sum + t.paidAmount, 0);
  const unattributedRevenueExcluded = Math.max(
    0,
    Math.round((totalOrgPaidRevenueAfterPublish - reconciledAfterPublishRevenue) * 100) / 100,
  );

  return {
    linkId: link.id,
    channel: link.channel,
    campaignCode: link.campaignCode,
    trackingCode: link.trackingCode,
    actualPublishedId: link.actualPublishedId,
    publishedAt: link.publishedAt,
    conversationsCount: matchedConversations.length,
    leadsCount: matchedLeads.length,
    ordersCount: matchedTransactions.length,
    paidOrdersCount,
    reconciledPaidRevenue: Math.round(reconciledPaidRevenue * 100) / 100,
    refundedExcludedRevenue: Math.round(refundedExcludedRevenue * 100) / 100,
    conversations: matchedConversations,
    leads: matchedLeads,
    transactions: matchedTransactions,
    postPublishBaselineContext: {
      sincePublishedAt: link.publishedAt,
      totalOrgOrdersAfterPublishCount,
      totalOrgPaidRevenueAfterPublish: Math.round(totalOrgPaidRevenueAfterPublish * 100) / 100,
      reconciledPaidRevenue: Math.round(reconciledPaidRevenue * 100) / 100,
      unattributedOrdersExcludedCount,
      unattributedRevenueExcluded,
    },
    attributionPolicy: {
      mode: 'EVIDENCE_LINKED_RECONCILIATION_ONLY',
      excludesUnattributedPostPublishRevenue: true,
      nonCausalDisclaimer:
        'Chỉ đối chiếu hội thoại, lead và giao dịch có mã theo dõi/nguồn khớp; không quy toàn bộ doanh thu phát sinh sau đăng bài cho nội dung này.',
    },
  };
}
