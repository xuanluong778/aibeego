import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '/workspace/apps/web/src/i18n/i18n-provider';
import { AppShell } from '/workspace/apps/web/src/components/layout/app-shell';
import { LandingPageBuilder } from '/workspace/apps/web/src/components/landing-pages/landing-page-builder';

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 60000 } },
});

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <I18nProvider>
      <AppShell>
        <LandingPageBuilder pageId="qa-hdr-zindex" />
      </AppShell>
    </I18nProvider>
  </QueryClientProvider>,
);
