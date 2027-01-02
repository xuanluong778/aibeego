'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { resolveEffectiveThankYouConfig } from '@marketingspa/shared';
import { getApiBaseUrl } from '@/lib/api-client';
import {
  detectDevice,
  getOrCreateSessionId,
  getOrCreateVisitorId,
  injectTrackingPixels,
  readUtmFromLocation,
  trackPublicLeadConversion,
} from '@/components/landing-pages/lp-tracking';
import type { PublicLandingPayload } from '@/components/landing-pages/public-landing-page-client';
import { LandingPageThankYouView } from '@/components/landing-pages/landing-page-thank-you-view';

type StoredReceipt = {
  blockId?: string;
  submissionId?: string;
  createdAt?: number;
};

function readReceipt(slug: string, submissionId: string | null): StoredReceipt | null {
  if (typeof window === 'undefined' || !submissionId) return null;
  try {
    const raw = window.sessionStorage.getItem(`lp_receipt:${slug}:${submissionId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredReceipt;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function ThankYouPageClient({ initial }: { initial: PublicLandingPayload }) {
  const api = useMemo(() => (typeof window === 'undefined' ? getApiBaseUrl() : '/api/v1'), []);
  const pathname = usePathname() || '';
  const searchParams = useSearchParams();
  const [receipt, setReceipt] = useState<StoredReceipt | null>(null);
  const utm = useMemo(() => readUtmFromLocation(), []);

  const submissionId = useMemo(() => {
    const raw = searchParams?.get('r')?.trim() || '';
    return /^[A-Za-z0-9_-]{4,120}$/.test(raw) ? raw : null;
  }, [searchParams]);

  const organizationQuery = initial.cacheScope
    ? `?organizationId=${encodeURIComponent(initial.cacheScope.organizationId)}`
    : '';

  useEffect(() => {
    injectTrackingPixels(initial.isPreview ? null : initial.trackingConfig);
  }, [initial.trackingConfig, initial.isPreview]);

  useEffect(() => {
    if (!submissionId) return;
    const found = readReceipt(initial.slug, submissionId);
    setReceipt(found);
    // Only fire conversion fallback if a fresh local submission receipt exists and wasn't already fired.
    if (
      found &&
      typeof found.createdAt === 'number' &&
      Date.now() - found.createdAt <= 120_000 &&
      !initial.isPreview
    ) {
      trackPublicLeadConversion(initial.trackingConfig, {
        submissionId,
        contentName: initial.name || initial.seo?.title,
      });
    }
  }, [
    initial.isPreview,
    initial.name,
    initial.seo?.title,
    initial.slug,
    initial.trackingConfig,
    submissionId,
  ]);

  const model = useMemo(
    () =>
      resolveEffectiveThankYouConfig({
        spec: initial.spec,
        blockId: receipt?.blockId,
        contactConfig: initial.contactConfig,
        pageName: initial.name,
      }),
    [initial.contactConfig, initial.name, initial.spec, receipt?.blockId],
  );

  const backHref = pathname.startsWith('/p/') ? `/p/${encodeURIComponent(initial.slug)}` : '/';

  function trackCtaClick(href: string) {
    if (initial.isPreview) return;
    void fetch(
      `${api}/landing-pages/public/${encodeURIComponent(initial.slug)}/events${organizationQuery}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'CTA_CLICK',
          visitorId: getOrCreateVisitorId(),
          sessionId: getOrCreateSessionId(),
          device: detectDevice(),
          referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
          meta: {
            channel: 'thank_you_cta',
            href: href.slice(0, 500),
            blockId: receipt?.blockId,
            submissionId: submissionId || undefined,
          },
          ...utm,
        }),
        keepalive: true,
      },
    ).catch(() => undefined);
  }

  return (
    <main data-lp-thank-you-page="1">
      <LandingPageThankYouView
        model={model}
        isPreview={Boolean(initial.isPreview)}
        backHref={backHref}
        onCtaClick={trackCtaClick}
      />
    </main>
  );
}
