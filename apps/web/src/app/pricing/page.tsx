import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LoadingState } from '@/components/shared/page-state';
import { PricingPageClient } from '@/components/billing/pricing-page-client';

export const metadata: Metadata = {
  title: 'Bảng giá dịch vụ | Ai Bee Go',
  description: `Bảng giá công khai các gói phần mềm SaaS Basic, Pro, VIP và AI Credit của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}) trên nền tảng ${LEGAL_ENTITY.ecommerceDomain}.`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/pricing`,
  },
  robots: { index: true, follow: true },
};

export default function PricingPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PricingPageClient />
    </Suspense>
  );
}
