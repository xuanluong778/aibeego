import React from 'react';
import { createRoot } from 'react-dom/client';
import { usePathname } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '/workspace/apps/web/src/i18n/i18n-provider';
import { AppShell } from '/workspace/apps/web/src/components/layout/app-shell';
import { LandingPageBuilder } from '/workspace/apps/web/src/components/landing-pages/landing-page-builder';
import { ContentAutoPostShell } from '/workspace/apps/web/src/components/content-auto-post/content-auto-post-shell';
import { ContentAiWorkspace } from '/workspace/apps/web/src/components/content-seo/content-ai-workspace';
import EmailMarketingPage from '/workspace/apps/web/src/app/(app)/email-marketing/page';
import AutomationPage from '/workspace/apps/web/src/app/(app)/automation/page';
import FunnelPage from '/workspace/apps/web/src/app/(app)/funnel/page';
import MarketingAutopilotPage from '/workspace/apps/web/src/app/(app)/marketing-autopilot/page';

function QaSimpleFormPage({ title, testId }: { title: string; testId: string }) {
  const [val, setVal] = React.useState('');
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-xl border bg-white p-6">
      <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
        }}
        className="space-y-3"
      >
        <label htmlFor={`qa-input-${testId}`} className="block text-sm font-medium text-slate-700">
          Ghi chú đang nhập
        </label>
        <input
          id={`qa-input-${testId}`}
          data-testid={`qa-input-${testId}`}
          className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="Nhập dữ liệu kiểm thử..."
        />
      </form>
    </div>
  );
}

function HarnessRoutes() {
  const pathname = usePathname();
  if (pathname.startsWith('/landing-pages/builder/')) {
    const pageId = pathname.split('/').filter(Boolean).pop() || 'qa-hdr-dock';
    return <LandingPageBuilder key={pageId} pageId={pageId} />;
  }
  if (pathname.startsWith('/content-seo')) return <ContentAiWorkspace />;
  if (pathname.startsWith('/content')) return <ContentAutoPostShell />;
  if (pathname.startsWith('/email-marketing')) return <EmailMarketingPage />;
  if (pathname.startsWith('/automation')) return <AutomationPage />;
  if (pathname.startsWith('/funnel')) return <FunnelPage />;
  if (pathname.startsWith('/marketing-autopilot')) return <MarketingAutopilotPage />;
  if (pathname.startsWith('/ads') || pathname.startsWith('/advertising')) {
    return <QaSimpleFormPage title="Quảng cáo" testId="ads" />;
  }
  if (pathname.startsWith('/sales')) {
    return <QaSimpleFormPage title="Bán hàng & Kho" testId="sales" />;
  }
  if (pathname.startsWith('/hrm') || pathname.startsWith('/work-management')) {
    return <QaSimpleFormPage title="Nhân sự & Công việc" testId="hrm" />;
  }
  if (pathname.startsWith('/appointments')) {
    return <QaSimpleFormPage title="Lịch hẹn & Dịch vụ" testId="appointments" />;
  }
  if (pathname.startsWith('/settings')) {
    return <QaSimpleFormPage title="Cài đặt hệ thống" testId="settings" />;
  }
  if (pathname.startsWith('/crm') || pathname.startsWith('/leads') || pathname.startsWith('/customers')) {
    return <QaSimpleFormPage title="CRM & Khách hàng" testId="crm" />;
  }
  return (
    <div className="rounded-xl border bg-white p-6" data-testid="qa-overview-page">
      <h1 className="text-lg font-semibold text-slate-900">Tổng quan QA</h1>
    </div>
  );
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 60000 } },
});

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <I18nProvider>
      <AppShell>
        <HarnessRoutes />
      </AppShell>
    </I18nProvider>
  </QueryClientProvider>,
);
