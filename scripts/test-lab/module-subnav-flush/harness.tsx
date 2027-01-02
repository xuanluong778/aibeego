import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from '@/i18n/i18n-provider';
import { ModuleContextSubNav } from '@/components/layout/module-context-subnav';
import { ContentAutoPostShell } from '@/components/content-auto-post/content-auto-post-shell';

function Fixture() {
  const [settings, setSettings] = useState({
    sidebar: 240,
    header: 56,
    inline: false,
    mounted: true,
    studio: location.pathname === '/content',
  });
  (window as unknown as { __navSet: (next: object) => void }).__navSet = (next: object) =>
    setSettings((current) => ({ ...current, ...next }));

  return (
    <I18nProvider initialLocale="vi">
      <div style={{ ['--app-sidebar-width' as string]: `${settings.sidebar}px` }}>
        <aside className="fixed inset-y-0 left-0 hidden md:block" style={{ width: settings.sidebar }} />
        <div className="transition-[padding] duration-200 md:pl-[var(--app-sidebar-width)]">
          <header
            data-app-shell-header="1"
            className="sticky top-0 z-[48] bg-[#0A3D30]"
            style={{ height: settings.header }}
          >
            <button
              id="qa-header"
              onClick={() => {
                (window as unknown as { __headerClicked: boolean }).__headerClicked = true;
              }}
            >
              Header
            </button>
          </header>
          <main data-app-shell-main="1" className="p-4 lg:p-6">
            {settings.mounted &&
              (settings.studio ? (
                <ContentAutoPostShell />
              ) : (
                <ModuleContextSubNav inline={settings.inline} />
              ))}
            <h1 id="qa-first-content">Nội dung trang</h1>
            <div style={{ height: 2400 }}>Danh sách dài để kiểm tra cuộn</div>
          </main>
        </div>
        <dialog id="qa-dialog" style={{ margin: 'auto', padding: 30 }}>
          <button id="qa-dialog-action">Modal</button>
        </dialog>
      </div>
    </I18nProvider>
  );
}

createRoot(document.getElementById('root')!).render(<Fixture />);
