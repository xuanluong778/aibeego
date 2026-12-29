import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '/workspace/apps/web/src/i18n/i18n-provider';
import { ContentPreviewDialog } from '/workspace/apps/web/src/components/content-marketing/content-preview-dialog';
import { ContentHistoryModal } from '/workspace/apps/web/src/components/content-marketing/content-history-modal';
import { Dialog, DialogContent, DialogTitle } from '/workspace/apps/web/src/components/ui/dialog';
const w = window as any;
w.__heightEvents = [];
function App() {
  const [cfg, setCfg] = useState({
    open: false,
    kind: 'preview',
    category: 'Thương hiệu',
    text: '',
    editable: true,
  });
  w.__openHeight = (next: any) =>
    setCfg({
      open: true,
      kind: 'preview',
      category: 'Thương hiệu',
      text: 'Nội dung ngắn.',
      editable: true,
      ...next,
    });
  const change = (open: boolean) => setCfg((c) => ({ ...c, open }));
  const item: any = {
    id: 'height-isolated-item',
    tab:
      cfg.category === 'Quảng cáo' ? 'ad' : cfg.category === 'Nâng cao' ? 'advanced' : 'personal',
    title: cfg.category,
    content: cfg.text,
    createdAt: '2026-12-27T12:00:00.000Z',
  };
  return (
    <main style={{ padding: 24 }}>
      <h1>Content preview fixture</h1>
      {['Thương hiệu', 'Chính kiến', 'Quảng cáo', 'Nâng cao'].map((category) => (
        <button key={category} onClick={() => w.__openHeight({ category })}>
          {category}
        </button>
      ))}
      <ContentPreviewDialog
        open={cfg.open && cfg.kind === 'preview'}
        onOpenChange={change}
        title={cfg.category}
        category={cfg.category}
        createdAt="2026-12-27T12:00:00.000Z"
        content={cfg.text}
        onContentChange={cfg.editable ? (text) => setCfg((c) => ({ ...c, text })) : undefined}
      />
      <ContentHistoryModal
        item={item}
        open={cfg.open && cfg.kind === 'history'}
        onOpenChange={change}
        onEdit={(value) =>
          w.__heightEvents.push({ type: 'edit', id: value.id, content: value.content })
        }
      />
      <Dialog open={cfg.open && cfg.kind === 'control'} onOpenChange={change}>
        <DialogContent data-testid="height-control">
          <DialogTitle>Dialog đối chứng</DialogTitle>
          <p>Giữ layout Dialog chung hiện tại.</p>
        </DialogContent>
      </Dialog>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <I18nProvider>
      <App />
    </I18nProvider>
  </QueryClientProvider>,
);
