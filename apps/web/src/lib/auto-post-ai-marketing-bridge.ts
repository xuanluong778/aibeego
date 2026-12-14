import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { ContentHistoryItem, ContentStudioTab } from '@/types/content-marketing';
import type { AutoPostType } from '@/types/auto-post';
import { loadContentHistory } from '@/lib/content-marketing-form';
import { buildContentAutoPostHref } from '@/lib/content-auto-post-routes';
import { getFacebookReviewCopy } from '@/lib/facebook-review-copy';
import type { FacebookReviewLocale } from '@/lib/facebook-review-locale';

const PENDING_KEY = 'ms_auto_post_from_ai';

export function getAiMarketingTabFilterOptions(locale: FacebookReviewLocale = 'vi') {
  const ap = getFacebookReviewCopy(locale).autoPost;
  return [
    { value: 'ad' as ContentStudioTab, label: ap.categoryAdSales },
    { value: 'personal' as ContentStudioTab, label: ap.categoryBrandBuilding },
    { value: 'advanced' as ContentStudioTab, label: ap.categoryAdvanced },
  ];
}

/** @deprecated Use getAiMarketingTabFilterOptions(locale) for locale-aware labels */
export const AI_MARKETING_TAB_FILTER_OPTIONS = getAiMarketingTabFilterOptions('vi');

export interface AiMarketingPostPayload {
  historyId?: string;
  tab: ContentStudioTab;
  title: string;
  content: string;
  contentScore?: number;
  sourceLabel: string;
  industryId?: string | null;
  industryName?: string | null;
  customIndustry?: string | null;
}

export function aiMarketingTabLabel(
  tab: ContentStudioTab,
  locale: FacebookReviewLocale = 'vi',
): string {
  return getAiMarketingTabFilterOptions(locale).find((o) => o.value === tab)?.label ?? tab;
}

function untitledFallback(locale: FacebookReviewLocale): string {
  return getFacebookReviewCopy(locale).autoPost.untitledFallback;
}

export function mapAiTabToAutoPostType(tab: ContentStudioTab): AutoPostType {
  if (tab === 'personal') return 'BRAND_BUILDING';
  if (tab === 'advanced') return 'BEAUTY_KNOWLEDGE';
  return 'SPA_SALES';
}

export function contentHistoryItemToPayload(
  item: ContentHistoryItem,
  locale: FacebookReviewLocale = 'vi',
): AiMarketingPostPayload {
  return {
    historyId: item.id,
    tab: item.tab,
    title: item.title?.trim() || untitledFallback(locale),
    content: item.content,
    contentScore: item.contentScore,
    sourceLabel: aiMarketingTabLabel(item.tab, locale),
    industryId: item.industryId,
    industryName: item.industryName,
    customIndustry: item.customIndustry,
  };
}

export function savePendingAutoPost(payload: AiMarketingPostPayload): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(payload));
}

export function loadPendingAutoPost(): AiMarketingPostPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AiMarketingPostPayload;
    if (!parsed?.content?.trim() || !parsed.tab) return null;
    return {
      ...parsed,
      title: parsed.title?.trim() || untitledFallback('vi'),
      sourceLabel: parsed.sourceLabel || aiMarketingTabLabel(parsed.tab, 'vi'),
    };
  } catch {
    return null;
  }
}

export function clearPendingAutoPost(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(PENDING_KEY);
}

export function resolveAutoPostFromAi(
  userId: string | undefined,
  historyId?: string | null,
  locale: FacebookReviewLocale = 'vi',
): AiMarketingPostPayload | null {
  const pending = loadPendingAutoPost();
  if (pending && (!historyId || pending.historyId === historyId)) {
    return {
      ...pending,
      sourceLabel: aiMarketingTabLabel(pending.tab, locale),
    };
  }
  if (!historyId) return pending;

  const item = loadContentHistory(userId).find((h) => h.id === historyId);
  return item ? contentHistoryItemToPayload(item, locale) : pending;
}

export function sendToAutoPost(router: AppRouterInstance, payload: AiMarketingPostPayload): void {
  savePendingAutoPost(payload);
  const extra: Record<string, string> = {};
  if (payload.historyId) extra.from = payload.historyId;
  router.push(buildContentAutoPostHref('auto-post', extra));
}

export function buildLiveAiPayload(
  tab: ContentStudioTab,
  title: string,
  content: string,
  contentScore?: number,
  locale: FacebookReviewLocale = 'vi',
): AiMarketingPostPayload {
  return {
    tab,
    title: title.trim() || untitledFallback(locale),
    content,
    contentScore,
    sourceLabel: aiMarketingTabLabel(tab, locale),
  };
}
