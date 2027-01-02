import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchPublicLandingPage } from '@/lib/landing-page-public-fetch';
import { ThankYouPageClient } from './thank-you-page-client';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchPublicLandingPage(slug);
  return {
    title: data ? `Cảm ơn · ${data.seo?.title || data.name}` : 'Cảm ơn',
    robots: { index: false, follow: false },
  };
}

export default async function LandingPageThankYouRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchPublicLandingPage(slug);
  if (!data) notFound();

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" data-lp-thank-you-loading="1" />}>
      <ThankYouPageClient initial={data} />
    </Suspense>
  );
}
