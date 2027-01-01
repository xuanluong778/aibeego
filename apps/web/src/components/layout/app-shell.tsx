'use client';

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Sidebar } from './sidebar';
import { useCurrentUser } from '@/hooks/use-auth';
import { Topbar } from './topbar';
import { ModuleContextSubNav } from './module-context-subnav';
import { cn } from '@/lib/utils';
import { AssistantWidget } from '@/components/assistant/assistant-widget';
import {
  WorkspaceDockProvider,
  useFallbackFormDockTracker,
} from '@/providers/workspace-dock-provider';

const SIDEBAR_EXPANDED = '15rem';
const SIDEBAR_COLLAPSED = '4rem';
/** Floating LP toolbar (and others) listen for this to track the website sidebar edge. */
export const MAIN_SIDEBAR_WIDTH_EVENT = 'mkspa:main-sidebar-width';

function remToPx(remValue: string): number {
  const rem = parseFloat(remValue) || 16;
  if (typeof window === 'undefined') return rem * 16;
  return rem * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
}

function isLandingPageBuilderPath(pathname: string | null): boolean {
  return Boolean(pathname && pathname.includes('/landing-pages/builder/'));
}

function FallbackFormDockTrackerMount() {
  const mainRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    mainRef.current = document.querySelector<HTMLElement>('[data-app-shell-main="1"]');
  }, []);
  useFallbackFormDockTracker(mainRef);
  return null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceDockProvider>
      <AppShellInner>{children}</AppShellInner>
    </WorkspaceDockProvider>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { data: currentUser } = useCurrentUser();
  const storageKey = currentUser?.id ? `aibeego.sidebar.collapsed:${currentUser.id}` : null;
  const [sidebarPreference, setSidebarPreference] = useState<{
    key: string | null;
    collapsed: boolean;
  }>({ key: null, collapsed: false });
  const mainSidebarCollapsedPref =
    sidebarPreference.key === storageKey && sidebarPreference.collapsed;

  useEffect(() => {
    if (!storageKey) return;
    try {
      setSidebarPreference({
        key: storageKey,
        collapsed: localStorage.getItem(storageKey) === '1',
      });
    } catch {
      setSidebarPreference({ key: storageKey, collapsed: false });
    }
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) {
        setSidebarPreference({ key: storageKey, collapsed: event.newValue === '1' });
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [storageKey]);

  const toggleSidebarPreference = () => {
    const collapsed = !mainSidebarCollapsedPref;
    setSidebarPreference({ key: storageKey, collapsed });
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, collapsed ? '1' : '0');
      } catch {
        /* Browser storage may be disabled. */
      }
    }
  };
  const [builderLeftExpanded, setBuilderLeftExpanded] = useState(false);
  const [tabletExpanded, setTabletExpanded] = useState(false);
  const [isXlDesktop, setIsXlDesktop] = useState(true);
  const [lpPreviewMode, setLpPreviewMode] = useState(false);
  // Pathname is authoritative on first paint (body attribute arrives after useEffect).
  const lpBuilderActive = isLandingPageBuilderPath(pathname);
  const lockViewport = lpBuilderActive || lpPreviewMode;
  const mainSidebarCollapsed = lpBuilderActive
    ? !builderLeftExpanded
    : isXlDesktop
      ? mainSidebarCollapsedPref
      : !tabletExpanded;

  useLayoutEffect(() => {
    if (lpBuilderActive) setBuilderLeftExpanded(false);
  }, [pathname, lpBuilderActive]);

  useEffect(() => {
    const xlQuery = window.matchMedia('(min-width: 1280px)');
    const syncXl = () => {
      setIsXlDesktop(xlQuery.matches);
      if (xlQuery.matches) setTabletExpanded(false);
    };
    syncXl();
    xlQuery.addEventListener('change', syncXl);
    return () => xlQuery.removeEventListener('change', syncXl);
  }, []);

  useEffect(() => {
    setOpen(false);
    // Clear any stale Radix Dialog/Select pointer-events lock across route transitions.
    if (typeof document !== 'undefined' && document.body.style.pointerEvents === 'none') {
      const hasOpenModal = document.querySelector('[role="dialog"][data-state="open"]');
      if (!hasOpenModal) document.body.style.pointerEvents = '';
    }
  }, [pathname]);

  useEffect(() => {
    const tabletOrDesktop = window.matchMedia('(min-width: 768px)');
    const closeDrawer = () => {
      if (tabletOrDesktop.matches) setOpen(false);
    };
    tabletOrDesktop.addEventListener('change', closeDrawer);
    return () => tabletOrDesktop.removeEventListener('change', closeDrawer);
  }, []);

  useEffect(() => {
    const sync = () => setLpPreviewMode(document.body.getAttribute('data-lp-preview-mode') === '1');
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-lp-preview-mode'],
    });
    return () => mo.disconnect();
  }, []);

  // Hard-lock document scroll while LP builder is open — prevents toolbar sliding under sticky header.
  useLayoutEffect(() => {
    if (!lockViewport) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.setAttribute('data-lp-builder-active', lpBuilderActive ? '1' : '0');
    body.setAttribute('data-lp-viewport-lock', '1');
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      if (!isLandingPageBuilderPath(window.location.pathname)) {
        body.removeAttribute('data-lp-builder-active');
      }
      body.removeAttribute('data-lp-viewport-lock');
    };
  }, [lockViewport, lpBuilderActive]);

  const sidebarWidth = mainSidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  useEffect(() => {
    const widthPx = remToPx(sidebarWidth);
    try {
      window.dispatchEvent(
        new CustomEvent(MAIN_SIDEBAR_WIDTH_EVENT, {
          detail: {
            widthPx,
            collapsed: mainSidebarCollapsed,
            sidebarRight: widthPx, // lg:fixed lg:left-0 → right edge === width
          },
        }),
      );
    } catch {
      /* ignore */
    }
  }, [mainSidebarCollapsed, sidebarWidth]);

  return (
    <div
      className={cn(
        'flex',
        lockViewport ? 'h-[100dvh] max-h-[100dvh] overflow-hidden' : 'min-h-screen',
      )}
      style={{ ['--app-sidebar-width' as string]: sidebarWidth }}
      data-main-sidebar-collapsed={mainSidebarCollapsed ? '1' : '0'}
      data-lp-builder-sidebar-policy="builder-default-with-user-preference"
      data-lp-app-preview={lpPreviewMode ? '1' : undefined}
      data-lp-viewport-locked={lockViewport ? '1' : undefined}
    >
      <aside
        className={cn(
          'relative hidden shrink-0 border-r border-[#0A3D30]/20 bg-[#0A3D30] md:fixed md:inset-y-0 md:left-0 md:z-40 md:flex md:flex-col',
          'transition-[width] duration-200 ease-out',
          lpPreviewMode && '!hidden',
        )}
        style={{ width: sidebarWidth }}
        data-testid="main-app-sidebar"
        data-app-shell-sidebar="1"
        data-collapsed={mainSidebarCollapsed ? '1' : '0'}
        aria-hidden={lpPreviewMode || undefined}
      >
        <Sidebar
          collapsed={mainSidebarCollapsed}
          onToggleCollapsed={() => {
            if (lpBuilderActive) setBuilderLeftExpanded((v) => !v);
            else if (!isXlDesktop) setTabletExpanded((v) => !v);
            else toggleSidebarPreference();
          }}
        />
      </aside>

      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col',
          lockViewport && 'h-full max-h-full overflow-hidden',
          'transition-[padding] duration-200 ease-out',
          lpPreviewMode ? 'md:pl-0' : 'md:pl-[var(--app-sidebar-width,4rem)]',
        )}
        data-app-shell-main-col="1"
      >
        <div
          className={cn(
            'sticky top-0 z-[48] shrink-0',
            lpBuilderActive && 'z-[65]',
            lpPreviewMode && 'hidden',
          )}
          data-app-shell-header="1"
          aria-hidden={lpPreviewMode || undefined}
        >
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent
              side="left"
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                menuButtonRef.current?.focus();
              }}
              className="w-[min(18rem,85vw)] overflow-hidden border-[#0A3D30]/20 bg-[#0A3D30] p-0 text-white"
            >
              <SheetTitle className="sr-only">Ai Bee Go — Menu chính</SheetTitle>
              <Sidebar mobile onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <Topbar onMenuClick={() => setOpen(true)} menuOpen={open} menuButtonRef={menuButtonRef} />
        </div>
        <main
          className={cn(
            'min-h-0',
            lockViewport
              ? 'flex h-full min-h-0 flex-1 flex-col overflow-hidden p-0'
              : 'flex-1 p-4 lg:p-6',
          )}
          data-app-shell-main="1"
          data-lp-builder-main={lpBuilderActive ? '1' : undefined}
        >
          {!lockViewport && (
            <Suspense fallback={null}>
              <ModuleContextSubNav />
            </Suspense>
          )}
          {children}
        </main>
        <Suspense fallback={null}>
          <FallbackFormDockTrackerMount />
        </Suspense>
      </div>
      <div hidden={lpBuilderActive || lpPreviewMode} data-app-assistant-host="1">
        <AssistantWidget />
      </div>
    </div>
  );
}
