'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, ChevronDown, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCurrentUser } from '@/hooks/use-auth';
import { useT } from '@/i18n/i18n-provider';
import { isContentStudioPath, resolveModuleContext } from '@/lib/nav-matching';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function appendWorkspaceQuery(href: string, workspaceId: string | null): string {
  if (!workspaceId || !href.startsWith('/work-management')) return href;
  const separator = href.includes('?') ? '&' : '?';
  return `${href}${separator}workspaceId=${encodeURIComponent(workspaceId)}`;
}

/** Keep the module switcher fixed and flush below the header across the full main column width. */
function FixedModuleSubNav({ children }: { children: ReactNode }) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    padLeft: number;
    padRight: number;
    padTop: number;
  } | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const dock = dockRef.current;
    if (!anchor || !dock) return;
    const main = anchor.closest<HTMLElement>('[data-app-shell-main="1"]');
    const mainCol = main?.parentElement ?? null;
    const header = document.querySelector<HTMLElement>('[data-app-shell-header="1"]');
    let frame = 0;
    const measure = () => {
      const targetRect = (main ?? anchor).getBoundingClientRect();
      const mainStyle = main ? getComputedStyle(main) : null;
      const padLeft = mainStyle ? parseFloat(mainStyle.paddingLeft) || 0 : 0;
      const padRight = mainStyle ? parseFloat(mainStyle.paddingRight) || 0 : 0;
      const padTop = mainStyle ? parseFloat(mainStyle.paddingTop) || 0 : 0;
      const next = {
        left: targetRect.left,
        top: Math.max(0, header?.getBoundingClientRect().bottom ?? 0),
        width: targetRect.width,
        height: dock.getBoundingClientRect().height,
        padLeft,
        padRight,
        padTop,
      };
      document.documentElement.style.setProperty(
        '--app-fixed-top-offset',
        `${Math.ceil(next.top + next.height)}px`,
      );
      setBox((previous) =>
        previous &&
        (Object.keys(next) as Array<keyof typeof next>).every(
          (key) => Math.abs(previous[key] - next[key]) < 0.25,
        )
          ? previous
          : next,
      );
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(anchor);
    observer?.observe(dock);
    if (header) observer?.observe(header);
    if (main) observer?.observe(main);
    window.addEventListener('resize', schedule);
    window.addEventListener('mkspa:main-sidebar-width', schedule);
    mainCol?.addEventListener('transitionend', schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('mkspa:main-sidebar-width', schedule);
      mainCol?.removeEventListener('transitionend', schedule);
      document.documentElement.style.removeProperty('--app-fixed-top-offset');
    };
  }, []);

  const placeholderHeight = box ? Math.max(0, box.height - box.padTop) : undefined;

  return (
    <div
      ref={anchorRef}
      className="mb-4 min-w-0"
      style={placeholderHeight !== undefined ? { height: placeholderHeight } : undefined}
    >
      <div
        ref={dockRef}
        data-module-subnav-fixed="1"
        style={
          box
            ? {
                position: 'fixed',
                left: box.left,
                top: box.top,
                width: box.width,
                zIndex: 45,
                ['--subnav-pad-left' as string]: `${box.padLeft}px`,
                ['--subnav-pad-right' as string]: `${box.padRight}px`,
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}

export function ModuleContextSubNav({
  inline = false,
  className,
}: {
  /** Content Studio renders this inline below its fixed top tab bar instead of at <main> root. */
  inline?: boolean;
  className?: string;
}) {
  const t = useT();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const [lpPreviewMode, setLpPreviewMode] = useState(false);

  useEffect(() => {
    const sync = () => setLpPreviewMode(document.body.getAttribute('data-lp-preview-mode') === '1');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-lp-preview-mode'],
    });
    return () => observer.disconnect();
  }, []);

  const searchParamsString = searchParams.toString();
  const workspaceId = searchParams.get('workspaceId');
  const isPlatformAdmin = currentUser?.role === 'SUPER_ADMIN';
  const workOnly = currentUser?.accountScope === 'WORK_ONLY';

  const context = useMemo(() => {
    if (lpPreviewMode) return null;
    if (!inline && isContentStudioPath(pathname)) return null;
    return resolveModuleContext({
      pathname,
      searchParamsString,
      isPlatformAdmin,
      workOnly,
    });
  }, [inline, isPlatformAdmin, lpPreviewMode, pathname, searchParamsString, workOnly]);

  if (!context) return null;

  const shortGroupLabel = t(context.shortTitleKey);
  const fullGroupLabel = t(context.group.title);
  const backLabel = context.hubBackOnly
    ? `${t('moduleHub.backToHubPrefix')} ${shortGroupLabel}`
    : shortGroupLabel;
  const activeItem = context.items.find((item) => item.href === context.activeHref) ?? null;
  const ActiveIcon = activeItem?.icon ?? context.group.icon;
  const currentChildLabel = context.activeLabelKey
    ? t(context.activeLabelKey)
    : t('moduleHub.quickSwitchTrigger');

  const navigation = (
    <nav
      aria-label={t('moduleHub.quickSwitchLabel')}
      data-testid="module-context-subnav"
      className={cn(
        'flex min-w-0 items-center gap-2 text-white shadow-sm',
        inline
          ? 'mb-4 rounded-xl border border-white/15 bg-[#0A3D30]/90 px-2 py-1.5 backdrop-blur-sm sm:px-2.5 sm:py-2'
          : 'w-full border-b border-white/10 bg-[#0A3D30] py-1.5 pl-[var(--subnav-pad-left,1rem)] pr-[var(--subnav-pad-right,1rem)] sm:py-2 lg:pl-[var(--subnav-pad-left,1.5rem)] lg:pr-[var(--subnav-pad-right,1.5rem)]',
        inline && context.hubBackOnly && 'w-fit',
        className,
      )}
    >
      <Link
        href={context.hubHref}
        data-testid="module-subnav-back-hub"
        title={`${t('moduleHub.backToHubPrefix')} ${fullGroupLabel}`}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#F97316]/45 bg-[#F97316]/15 px-2.5 text-xs font-semibold text-[#FDBA74] transition-colors hover:bg-[#F97316]/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 touch-manipulation"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="whitespace-nowrap">{backLabel}</span>
      </Link>

      {!context.hubBackOnly && context.items.length > 0 && (
        <>
          <div className="hidden h-5 w-px shrink-0 bg-white/15 md:block" aria-hidden />

          {/* Desktop & Tablet: single-click sibling route pills */}
          <div className="hidden min-w-0 flex-1 flex-wrap items-center gap-1.5 md:flex">
            {context.items.map((item) => {
              const Icon = item.icon;
              const isActive = context.activeHref === item.href;
              const href = appendWorkspaceQuery(item.href, workspaceId);
              return (
                <Link
                  key={item.href}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 touch-manipulation',
                    isActive
                      ? 'border-emerald-400/70 bg-[#175C49] font-semibold text-white shadow-sm'
                      : 'border-white/10 bg-white/[0.04] text-white/80 hover:border-white/25 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{t(item.title)}</span>
                </Link>
              );
            })}
          </div>

          {/* Mobile: compact 1-tap dropdown switcher (avoids opening ☰ drawer) */}
          <div className="min-w-0 flex-1 md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-testid="module-subnav-mobile-trigger"
                  aria-label={t('moduleHub.quickSwitchLabel')}
                  className="flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-emerald-400/40 bg-[#124C3C] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#175C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 touch-manipulation"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ActiveIcon className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden />
                    <span className="truncate">{currentChildLabel}</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/80" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="z-[11000] max-h-[65dvh] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto border-white/20 bg-[#0D4436] p-1.5 text-white shadow-xl"
              >
                <DropdownMenuItem
                  onSelect={() => router.push(context.hubHref)}
                  className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#FDBA74] focus:bg-white/10 focus:text-white"
                >
                  <LayoutGrid className="h-4 w-4 shrink-0 text-[#F97316]" aria-hidden />
                  <span className="flex-1 truncate">
                    {t('moduleHub.backToHubPrefix')} {fullGroupLabel}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-white/15" />
                {context.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = context.activeHref === item.href;
                  const href = appendWorkspaceQuery(item.href, workspaceId);
                  return (
                    <DropdownMenuItem
                      key={item.href}
                      onSelect={() => router.push(href)}
                      className={cn(
                        'cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs',
                        isActive
                          ? 'bg-white font-semibold text-[#0A3D30] focus:bg-white focus:text-[#0A3D30]'
                          : 'text-white/90 focus:bg-white/10 focus:text-white',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{t(item.title)}</span>
                      {isActive && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </>
      )}
    </nav>
  );

  return inline ? navigation : <FixedModuleSubNav>{navigation}</FixedModuleSubNav>;
}
