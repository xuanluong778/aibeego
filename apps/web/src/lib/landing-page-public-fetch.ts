import { landingPagePublicApiBase } from '@/lib/landing-page-public-api';
import { landingPagePublicCacheTags, type LandingPageCacheScope } from '@marketingspa/shared';
import type { PublicLandingPayload } from '@/components/landing-pages/public-landing-page-client';

async function resolveCacheScope(slug: string): Promise<LandingPageCacheScope | null> {
  if (slug.startsWith('lp-domain-') || slug.startsWith('lp-platform-')) return null;
  try {
    const res = await fetch(
      `${landingPagePublicApiBase()}/api/v1/landing-pages/public/${encodeURIComponent(slug)}/cache-scope`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    return (await res.json()) as LandingPageCacheScope;
  } catch {
    return null;
  }
}

export const fetchPublicLandingPage = fetchPublic;

export async function fetchPublic(slug: string): Promise<PublicLandingPayload | null> {
  try {
    const isDomainKey = slug.startsWith('lp-domain-') || slug.startsWith('lp-platform-');
    const scope = isDomainKey ? null : await resolveCacheScope(slug);
    if (!isDomainKey && !scope) return null;
    const isrTags = scope
      ? landingPagePublicCacheTags(scope)
      : isDomainKey
        ? undefined
        : [`lp-public-${slug}`];
    const res = await fetch(
      `${landingPagePublicApiBase()}/api/v1/landing-pages/public/${encodeURIComponent(slug)}${scope ? `?organizationId=${encodeURIComponent(scope.organizationId)}` : ''}`,
      isDomainKey || !isrTags || process.env.AIBEEGO_MULTI_REPLICA === '1'
        ? { cache: 'no-store' }
        : { next: { revalidate: 60, tags: isrTags } },
    );
    if (!res.ok) return null;
    const page = (await res.json()) as PublicLandingPayload;
    if (
      scope &&
      (page.cacheScope?.organizationId !== scope.organizationId ||
        page.cacheScope?.pageId !== scope.pageId)
    ) {
      return null;
    }
    return page;
  } catch {
    return null;
  }
}

export const fetchPublicLandingPage = fetchPublic;
