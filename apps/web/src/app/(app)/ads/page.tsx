'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { LoadingState } from '@/components/shared/page-state';
import { StudioDraftInbox } from '@/components/content-marketing/content-ads-studio/studio-draft-inbox';

const AiAdsManagerPage = dynamic(
  () =>
    import('@/components/ai-ads-manager/ai-ads-manager-page').then((m) => ({
      default: m.AiAdsManagerPage,
    })),
  { loading: () => <LoadingState />, ssr: false },
);

export default function AdsPage() {
  return (
    <>
      <Suspense fallback={null}>
        <StudioDraftInbox />
      </Suspense>
      <AiAdsManagerPage />
    </>
  );
}
