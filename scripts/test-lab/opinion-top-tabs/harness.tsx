import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '/workspace/apps/web/src/i18n/i18n-provider';
import { ContentCreatePanel } from '/workspace/apps/web/src/components/content-auto-post/content-create-panel';
import {
  emptyPersonalWorkspaceDraft,
  sampleOpinionFormState,
  savePersonalWorkspaceDraft,
} from '/workspace/apps/web/src/lib/content-marketing-form';

const draft = {
  ...emptyPersonalWorkspaceDraft(),
  form: { ...sampleOpinionFormState, creationMode: 'opinion' as const },
  content: 'Bài viết kiểm thử chính kiến: Tôn trọng sự khác biệt và lắng nghe câu chuyện đầy đủ.',
  videoScript: 'Kịch bản kiểm thử / Hãy lắng nghe / rồi chia sẻ góc nhìn riêng.',
  videoHook: 'Mỗi câu chuyện có nhiều góc nhìn.',
};
if (!localStorage.getItem('ms_personal_post_draft_toolbar-user'))
  savePersonalWorkspaceDraft(draft, 'toolbar-user', { force: true });
(window as any).__toolbarSeed = localStorage.getItem('ms_personal_post_draft_toolbar-user');
const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60000 } } });
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <I18nProvider>
      <main className="mx-auto max-w-[1600px] p-3">
        <ContentCreatePanel initialTab="personal" />
      </main>
    </I18nProvider>
  </QueryClientProvider>,
);
