'use client';

import {
  ArrowLeft,
  Paintbrush,
  FileText,
  LayoutTemplate,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type InspectorRailId = 'design' | 'content' | 'page-theme' | 'advanced' | 'add-components';

export type InspectorAddRootMode = 'add' | 'layers';
export type InspectorAddSubView =
  'root' | 'row-presets' | 'text' | 'button' | 'graphics' | 'icon' | 'forms' | 'social';

export type InspectorRowSelectionSnapshot = {
  sectionId: string;
  rowId: string;
  colId?: string;
};

export type InspectorNavEntry =
  | {
      kind: 'add-components';
      rootMode: InspectorAddRootMode;
      subView: InspectorAddSubView;
    }
  | {
      kind: 'page-theme';
    }
  | {
      kind: 'element';
      tab: 'design' | 'content' | 'advanced';
      rowSelection?: InspectorRowSelectionSnapshot | null;
    };

export const INSPECTOR_ROOT_NAV_ENTRY: InspectorNavEntry = {
  kind: 'add-components',
  rootMode: 'layers',
  subView: 'root',
};

export function inspectorNavKey(entry: InspectorNavEntry): string {
  if (entry.kind === 'add-components') {
    return `add:${entry.rootMode}:${entry.subView}`;
  }
  if (entry.kind === 'page-theme') {
    return 'page-theme';
  }
  if (entry.rowSelection) {
    return `element:row:${entry.rowSelection.sectionId}:${entry.rowSelection.rowId}:${entry.rowSelection.colId || ''}`;
  }
  return 'element';
}

export function isInspectorNavRoot(entry: InspectorNavEntry): boolean {
  return entry.kind === 'add-components' && entry.rootMode === 'layers' && entry.subView === 'root';
}

export function pushInspectorNavHistory(
  history: InspectorNavEntry[],
  prev: InspectorNavEntry,
  next: InspectorNavEntry,
  maxDepth = 20,
): InspectorNavEntry[] {
  const prevKey = inspectorNavKey(prev);
  const nextKey = inspectorNavKey(next);
  if (prevKey === nextKey) return history;

  // Leaving a sub-view back to Add/Layers root unwinds rather than pushing the sub-view.
  if (
    prev.kind === 'add-components' &&
    prev.subView !== 'root' &&
    next.kind === 'add-components' &&
    next.subView === 'root'
  ) {
    if (history.length > 0 && inspectorNavKey(history[history.length - 1]!) === nextKey) {
      return history.slice(0, -1);
    }
    return history;
  }

  // Returning directly to the immediately previous view unwinds 1 step to avoid A↔B loops.
  if (history.length > 0 && inspectorNavKey(history[history.length - 1]!) === nextKey) {
    return history.slice(0, -1);
  }

  const trimmed =
    history.length > 0 && inspectorNavKey(history[history.length - 1]!) === prevKey
      ? [...history.slice(0, -1), prev]
      : [...history, prev];

  return trimmed.length > maxDepth ? trimmed.slice(trimmed.length - maxDepth) : trimmed;
}

export function resolveInspectorBackTarget(
  history: InspectorNavEntry[],
  current: InspectorNavEntry,
): { target: InspectorNavEntry; nextHistory: InspectorNavEntry[] } | null {
  const currentKey = inspectorNavKey(current);
  let idx = history.length - 1;
  while (idx >= 0 && inspectorNavKey(history[idx]!) === currentKey) {
    idx -= 1;
  }
  if (idx >= 0) {
    return {
      target: history[idx]!,
      nextHistory: history.slice(0, idx),
    };
  }

  if (current.kind === 'add-components' && current.subView !== 'root') {
    return {
      target: { kind: 'add-components', rootMode: 'add', subView: 'root' },
      nextHistory: [],
    };
  }
  if (current.kind === 'add-components' && current.rootMode === 'add') {
    return {
      target: INSPECTOR_ROOT_NAV_ENTRY,
      nextHistory: [],
    };
  }
  if (current.kind === 'element' && current.rowSelection?.colId) {
    return {
      target: {
        kind: 'element',
        tab: current.tab,
        rowSelection: {
          sectionId: current.rowSelection.sectionId,
          rowId: current.rowSelection.rowId,
        },
      },
      nextHistory: [],
    };
  }
  if (current.kind === 'element' || current.kind === 'page-theme') {
    return {
      target: INSPECTOR_ROOT_NAV_ENTRY,
      nextHistory: [],
    };
  }
  return null;
}

export function canInspectorNavGoBack(
  history: InspectorNavEntry[],
  current: InspectorNavEntry,
): boolean {
  return resolveInspectorBackTarget(history, current) !== null;
}

export const INSPECTOR_PANEL_WIDTH = 320;
/** Same as the inspector dock — width must not change per element / rail surface. */
export const INSPECTOR_ADD_COMPONENTS_PANEL_WIDTH = INSPECTOR_PANEL_WIDTH;
export const INSPECTOR_RAIL_WIDTH = 44;
/** Matches portal shell `right: 0.75rem`. */
export const INSPECTOR_SHELL_RIGHT_PX = 12;
/** Matches portal shell `gap-2` between rail and panel. */
export const INSPECTOR_SHELL_GAP_PX = 8;

/** Editor-only dock width — never written into draftSpec / freeLayout. */
export function inspectorDockReservePx(
  panelOpen: boolean,
  panelWidthPx: number = INSPECTOR_PANEL_WIDTH,
): number {
  const base = INSPECTOR_SHELL_RIGHT_PX + INSPECTOR_RAIL_WIDTH;
  if (!panelOpen) return base;
  return base + INSPECTOR_SHELL_GAP_PX + panelWidthPx;
}

const RAIL_ITEMS: { id: InspectorRailId; label: string; Icon: typeof Paintbrush }[] = [
  { id: 'design', label: 'Thiết kế', Icon: Paintbrush },
  { id: 'content', label: 'Nội dung', Icon: FileText },
  { id: 'page-theme', label: 'Thiết kế tổng thể', Icon: LayoutTemplate },
  { id: 'advanced', label: 'Nâng cao', Icon: SlidersHorizontal },
  { id: 'add-components', label: '+ Thành phần', Icon: Plus },
];

type RailProps = {
  active: InspectorRailId;
  onSelect: (id: InspectorRailId) => void;
};

export function LandingPageInspectorRail({ active, onSelect }: RailProps) {
  return (
    <nav
      className="flex shrink-0 flex-col items-center gap-2 py-2"
      data-lp-inspector-rail="1"
      aria-label="Inspector"
    >
      {RAIL_ITEMS.map(({ id, label, Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            data-lp-inspector-rail-btn={id}
            title={label}
            aria-label={label}
            aria-current={isActive ? 'true' : undefined}
            className={
              'flex h-10 w-10 items-center justify-center rounded-full border transition ' +
              (isActive
                ? 'border-white/35 bg-white/20 text-white shadow-sm ring-2 ring-white/25'
                : 'border-white/15 bg-[#0A3D30]/90 text-white/70 hover:border-white/25 hover:bg-white/10 hover:text-white')
            }
            onClick={() => onSelect(id)}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
          </button>
        );
      })}
    </nav>
  );
}

type ChromeProps = {
  panelOpen: boolean;
  panelTitle: string;
  activeRail: InspectorRailId;
  onRailSelect: (id: InspectorRailId) => void;
  onBackPanel?: () => void;
  canGoBack?: boolean;
  onClosePanel: () => void;
  headerExtra?: ReactNode;
  onHeaderPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  headerDragHandle?: boolean;
  children: ReactNode;
};

export function LandingPageInspectorRailChrome({
  panelOpen,
  panelTitle,
  activeRail,
  onRailSelect,
  onBackPanel,
  canGoBack = true,
  onClosePanel,
  headerExtra,
  onHeaderPointerDown,
  headerDragHandle,
  children,
}: ChromeProps) {
  return (
    <div
      className="pointer-events-auto flex flex-row-reverse items-stretch gap-2"
      data-lp-inspector-rail-chrome="1"
      data-lp-inspector-panel-open={panelOpen ? '1' : '0'}
    >
      <LandingPageInspectorRail active={activeRail} onSelect={onRailSelect} />
      {panelOpen ? (
        <aside
          className="flex w-[320px] min-w-[320px] shrink-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A3D30] shadow-2xl"
          data-lp-inspector
          data-lp-inspector-panel="1"
        >
          <div
            className="z-10 shrink-0 border-b border-white/10 bg-[#0A3D30]/95 px-3 py-2 backdrop-blur-sm"
            data-lp-inspector-sticky
          >
            <div
              data-lp-inspector-header
              data-lp-inspector-drag-handle={headerDragHandle ? '1' : undefined}
              className={
                'flex min-w-0 items-center gap-2 ' +
                (headerDragHandle ? 'cursor-grab select-none active:cursor-grabbing' : '')
              }
              onPointerDown={onHeaderPointerDown}
            >
              {onBackPanel ? (
                <button
                  type="button"
                  data-lp-inspector-back
                  title={canGoBack ? 'Quay lại' : 'Đang ở danh sách Section'}
                  aria-label="Quay lại"
                  disabled={!canGoBack}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-white/80"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onBackPanel();
                  }}
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                </button>
              ) : null}
              <div
                className={
                  'min-w-0 flex-1 truncate text-sm font-semibold text-white ' +
                  (onBackPanel ? 'text-center' : '')
                }
                data-lp-inspector-title
                title={panelTitle}
              >
                {panelTitle}
              </div>
              {headerExtra}
              <button
                type="button"
                data-lp-inspector-close
                title="Đóng panel"
                aria-label="Đóng panel"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-xs text-white/80 hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  onClosePanel();
                }}
              >
                ✕
              </button>
            </div>
          </div>
          {children}
        </aside>
      ) : null}
    </div>
  );
}
