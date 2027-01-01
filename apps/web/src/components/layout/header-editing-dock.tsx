'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, Layers, X } from 'lucide-react';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useWorkspaceDock } from '@/providers/workspace-dock-provider';
import {
  WORKSPACE_DOCK_TAB_META,
  formatDockRelativeTime,
  type DockDraftSession,
} from '@/lib/workspace-draft-dock';

const DOCK_POPUP_Z_CLASS = 'z-[11000]';

function DockItemButton({
  item,
  isActiveRoute,
  onNavigate,
  onDismiss,
}: {
  item: DockDraftSession;
  isActiveRoute: boolean;
  onNavigate: (href: string) => void;
  onDismiss: () => void;
}) {
  const meta = WORKSPACE_DOCK_TAB_META[item.tabKey];
  const Icon = meta.icon;
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const scheduleOpen = () => {
    clearTimers();
    openTimerRef.current = window.setTimeout(() => setOpen(true), 140);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 140);
  };

  const handleGo = () => {
    clearTimers();
    setOpen(false);
    onNavigate(item.resumeHref);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          className="group relative shrink-0 p-1"
          data-testid={`header-dock-item-${item.tabKey}`}
          data-dock-tab-key={item.tabKey}
          data-dock-active={isActiveRoute ? '1' : '0'}
          onMouseEnter={scheduleOpen}
          onMouseLeave={scheduleClose}
        >
          <button
            type="button"
            onClick={handleGo}
            onFocus={scheduleOpen}
            aria-label={`${item.tabLabel} — ${item.subLabel}`}
            data-testid={`header-dock-btn-${item.tabKey}`}
            className={cn(
              'relative inline-flex h-8 w-8 items-center justify-center rounded-lg border text-white transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300',
              isActiveRoute
                ? 'border-orange-400 bg-white/20 shadow-[0_0_0_1px_rgba(251,146,60,0.45)]'
                : 'border-white/20 bg-white/10 hover:border-white/40 hover:bg-white/20',
            )}
          >
            <Icon
              className="h-4 w-4 shrink-0"
              style={{ color: isActiveRoute ? '#FDBA74' : undefined }}
            />
            {/* Chấm cam báo đang sửa dở */}
            <span
              className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#F97316] ring-2 ring-[#0A3D30]"
              aria-hidden
            />
          </button>

          {/* Dấu X ở góc trên-phải hiện khi rê vào icon để tắt nhanh */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              clearTimers();
              setOpen(false);
              onDismiss();
            }}
            aria-label={`Đóng ${item.tabLabel}`}
            title={`Đóng ${item.tabLabel}`}
            data-testid={`header-dock-close-${item.tabKey}`}
            className={cn(
              'absolute right-0 top-0 z-20 inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/80 bg-zinc-900 text-white shadow-sm transition-all',
              'opacity-0 scale-90 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:pointer-events-auto',
              'hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300',
            )}
          >
            <X className="h-2.5 w-2.5" strokeWidth={3} />
          </button>
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={8}
        data-testid={`header-dock-preview-${item.tabKey}`}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onMouseEnter={clearTimers}
        onMouseLeave={scheduleClose}
        className={cn(
          DOCK_POPUP_Z_CLASS,
          'w-[min(92vw,376px)] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-[#0A3D30] px-3.5 py-2.5 text-white">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/10"
              style={{ borderColor: `${meta.accentHex}88` }}
            >
              <Icon className="h-4 w-4" style={{ color: meta.accentHex }} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{item.tabLabel}</p>
              <p className="truncate text-[11px] font-medium text-orange-300">{item.subLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearTimers();
              setOpen(false);
              onDismiss();
            }}
            aria-label={`Tắt thẻ ${item.tabLabel}`}
            data-testid={`header-dock-preview-close-${item.tabKey}`}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/75 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleGo}
          data-testid={`header-dock-preview-resume-${item.tabKey}`}
          className="block w-full text-left transition-colors hover:bg-slate-50/80 focus:outline-none"
        >
          <div className="space-y-2.5 p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2 py-0.5 font-medium text-orange-700 ring-1 ring-orange-200">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                {item.progressLabel || 'Đang sửa dở'}
              </span>
              <span className="text-slate-400">{formatDockRelativeTime(item.updatedAt)}</span>
            </div>

            {/* Khung xem trước trực quan thu gọn giao diện đang chỉnh sửa */}
            <div className="rounded-lg border border-slate-200/90 bg-slate-50 p-3 shadow-inner">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="h-2 w-2 rounded-full bg-slate-300" />
                <span className="ml-1 truncate text-[10px] font-medium uppercase tracking-wide text-slate-400">
                  Bản xem trước đang sửa
                </span>
              </div>
              <p className="line-clamp-1 text-sm font-semibold text-slate-900">
                {item.previewTitle || item.subLabel}
              </p>
              {item.previewSummary ? (
                <p className="mt-1 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                  {item.previewSummary}
                </p>
              ) : (
                <p className="mt-1 text-xs italic text-slate-400">
                  Đang mở giao diện {item.subLabel.toLowerCase()}…
                </p>
              )}
              {item.previewFields.length > 0 && (
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-200/80 pt-2">
                  {item.previewFields.slice(0, 4).map((f) => (
                    <div
                      key={`${f.label}:${f.value}`}
                      className="min-w-0 rounded bg-white px-2 py-1 ring-1 ring-slate-200/70"
                    >
                      <p className="truncate text-[10px] text-slate-400">{f.label}</p>
                      <p className="truncate text-[11px] font-medium text-slate-700">{f.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5 text-xs">
              <span className="text-slate-500">Bấm để quay lại đúng phần đang sửa</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0A3D30]">
                Sửa tiếp
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </button>
      </PopoverContent>
    </Popover>
  );
}

export function HeaderEditingDock() {
  const dock = useWorkspaceDock();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!dock || dock.sessions.length === 0) return null;

  const sessions = dock.sessions.slice(0, 10);

  return (
    <div
      className="flex min-w-0 items-center gap-1"
      data-testid="header-editing-dock"
      aria-label="Các tính năng đang chỉnh sửa"
    >
      {/* Desktop (>= lg): dải tối đa 10 icon + nút Đóng tất cả (0 cuộn ngang) */}
      <div className="hidden min-w-0 items-center gap-0.5 rounded-xl border border-white/15 bg-black/15 px-1.5 py-0.5 lg:flex">
        <div className="flex max-w-[340px] items-center overflow-hidden xl:max-w-none xl:overflow-visible">
          {sessions.map((item) => (
            <DockItemButton
              key={item.tabKey}
              item={item}
              isActiveRoute={dock.activeTabKey === item.tabKey}
              onNavigate={(href) => router.push(href)}
              onDismiss={() => dock.dismissSession(item.tabKey)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => dock.dismissAllSessions()}
          title="Đóng tất cả giao diện đang sửa trên thanh tiêu đề"
          aria-label="Đóng tất cả"
          data-testid="header-dock-close-all"
          className="ml-0.5 inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 text-[11px] font-medium text-white/90 transition-colors hover:border-red-300/50 hover:bg-red-500/25 hover:text-white"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden xl:inline">Đóng tất cả</span>
        </button>
      </div>

      {/* Mobile & Tablet portrait (< lg): thu gọn thành 1 pill không bẻ dòng + mũi tên xổ xuống */}
      <div className="flex shrink-0 items-center lg:hidden">
        <Popover open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-testid="header-dock-mobile-trigger"
              aria-label={`Đang sửa (${sessions.length})`}
              className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-orange-300/40 bg-orange-500/20 px-1.5 text-[11px] font-semibold text-orange-100 sm:h-8 sm:gap-1.5 sm:px-2.5 sm:text-xs"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden min-[360px]:inline">Đang sửa</span>
              <span>({sessions.length})</span>
              <ChevronDown className="h-3 w-3 shrink-0 opacity-80" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className={cn(DOCK_POPUP_Z_CLASS, 'w-[min(92vw,340px)] p-2')}
          >
            <div className="mb-2 flex items-center justify-between border-b pb-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Đang chỉnh sửa ({sessions.length}/10)
              </span>
              <button
                type="button"
                onClick={() => {
                  dock.dismissAllSessions();
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Đóng tất cả
              </button>
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {sessions.map((item) => {
                const meta = WORKSPACE_DOCK_TAB_META[item.tabKey];
                const Icon = meta.icon;
                return (
                  <div
                    key={item.tabKey}
                    className="flex items-start gap-2 rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        router.push(item.resumeHref);
                      }}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: meta.accentHex }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {item.tabLabel} · {item.subLabel}
                        </p>
                        <p className="truncate text-[11px] text-slate-600">{item.previewTitle}</p>
                        {item.previewSummary && (
                          <p className="line-clamp-2 text-[11px] text-slate-400">
                            {item.previewSummary}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Đóng ${item.tabLabel}`}
                      onClick={() => dock.dismissSession(item.tabKey)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
