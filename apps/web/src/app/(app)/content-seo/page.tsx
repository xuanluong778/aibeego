'use client';

import { Suspense } from 'react';
import { ContentAiWorkspace } from '@/components/content-seo/content-ai-workspace';

export default function ContentSeoPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
          Đang tải Content SEO Studio...
        </div>
      }
    >
      <div className="-mx-4 -mb-4 mt-1 min-h-[calc(100vh-7rem)] rounded-2xl bg-[#07111c] p-4 sm:-mx-6 sm:-mb-6 sm:mt-2 sm:p-6">
        <ContentAiWorkspace />
      </div>
    </Suspense>
  );
}
