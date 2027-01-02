import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { PublicLandingPageClient } from '@/components/landing-pages/public-landing-page-client';
import { JsonLdScript } from '@/components/landing-pages/json-ld-script';
import { fetchPublicLandingPage } from '@/lib/landing-page-public-fetch';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchPublicLandingPage(slug);
  if (!data) {
    return { title: 'Landing page', robots: { index: false, follow: false } };
  }
  const title = data.seo.title || data.name;
  const description = data.seo.description || '';
  const indexable = data.seo.robotsIndex !== false;
  const requestHeaders = await headers();
  const host = (requestHeaders.get('x-forwarded-host') || requestHeaders.get('host') || '')
    .split(',')[0]!
    .trim();
  const protocol =
    requestHeaders.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https' ? 'https' : 'http';
  let metadataBase: URL | undefined;
  if (/^[a-z0-9.[\]:-]+$/i.test(host)) {
    try {
      metadataBase = new URL(`${protocol}://${host}`);
    } catch {
      /* malformed host */
    }
  }
  return {
    metadataBase,
    title,
    description,
    alternates: data.seo.canonical ? { canonical: data.seo.canonical } : undefined,
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: 'website',
      ...(data.seo.ogImage ? { images: [{ url: data.seo.ogImage }] } : {}),
    },
    twitter: {
      card: data.seo.ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(data.seo.ogImage ? { images: [data.seo.ogImage] } : {}),
    },
  };
}

/**
 * Public landing page — Server Component (ISR).
 * Apex /p/:slug — recheck unique tenant scope before using cached page data.
 */
export default async function PublicLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await fetchPublicLandingPage(slug);
  if (!data) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: data.seo.title || data.name,
    description: data.seo.description || undefined,
    url: data.seo.canonical || undefined,
  };

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <PublicLandingPageClient initial={data} />
    </>
  );
}
