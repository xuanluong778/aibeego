'use client';
import {
  acceptsTextSize,
  collisionNodes,
  elementRect,
  intersects,
} from './landing-page-no-overlap';
import { readCanvasElementLayer } from './landing-page-canvas-groups';
import { resolveSidebarDropTarget } from './landing-page-section-insert-target';

/**
 * Additive canvas UX helpers for Landing Page Builder.
 * Hardened for: touch select, toolbar placement, nested reorder safety.
 */

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type ComponentProps,
} from 'react';
import { createPortal } from 'react-dom';
import {
  NativeSlotSource,
  NativeSectionFlow,
  nativeSlotForField,
} from './landing-page-native-slots';
import type { LandingPageFreeLayout, LandingPageTextBoxChrome } from '@marketingspa/shared';
import {
  isFloatingTextLayerBlock,
  AGENCY_PORTFOLIO_RENDERER_VERSION,
  applyResizeHandle,
  resizeHandleCursor,
  textBoxChromeActive,
  textBoxChromeCss,
  textBoxHideAttrs,
} from '@marketingspa/shared';
import {
  FreeDragHandle,
  FreeTransformChrome,
  cancelAllFreeDrags,
  freeLayoutStyle,
  isPlausibleFreeLayout,
  readCanvasPointerScale,
  useFreeDragBox,
  type FreeResizeHandle,
} from './landing-page-free-drag';
import {
  readSidebarDragPayload,
  showSidebarDropTarget,
  getSidebarDropTarget,
  isSidebarPresetDrag,
} from './landing-page-sidebar-dnd';
import { SectionBackgroundToolbar } from './landing-page-section-background-toolbar';
import { SectionSettingsStack } from './landing-page-section-bg-layer';
import { sectionSettingsActive } from './landing-page-section-settings';
import { readElementCustomCssStyle, safeCustomClassName } from './landing-page-block-design-style';
import {
  collectMarqueeTargetsInBlock,
  isLpMarqueeSelecting,
  isSectionLevelElement,
  isSectionToolbarElement,
  isTextToolbarTarget,
  itemImageField,
  normalizeClientRect,
  parseLpSelectionKey,
  setLpMarqueeSelecting,
  type LpSelectionTarget,
  type LpSelectOptions,
} from './landing-page-canvas-selection';

export type LandingPageCanvasElementKey =
  | 'section'
  | 'section-background'
  | 'row'
  | 'column'
  | 'headline'
  | 'subheadline'
  | 'body'
  | 'cta'
  | 'form'
  | 'countdown'
  | 'image'
  | `item:${string}`
  | `grid:${number}`
  | `countdown:${string}`
  | `row:${string}`
  | `col:${string}`;

export type LandingPageCanvasSelection = {
  blockId: string;
  element?: LandingPageCanvasElementKey;
  /** Disambiguates nested text fields (itemTitle vs itemDesc). */
  field?: string;
  /** Selected explicit Row id (Phase 1+ grid layout). */
  rowId?: string;
  /** Selected explicit Column id inside `rowId`. */
  colId?: string;
};

export type LandingPageCanvasHandlers = {
  selection: LandingPageCanvasSelection | null;
  /** All selected element keys (`blockId::field:…` or `blockId::element`). */
  selectedElementIds: string[];
  /** Primary target for toolbar / inspector focus. */
  primarySelectedId: string | null;
  onSelect: (next: LandingPageCanvasSelection, opts?: LpSelectOptions) => void;
  /** Marquee rubber-band select within a section (empty-area drag). */
  onMarqueeSelect?: (targets: LpSelectionTarget[], opts?: LpSelectOptions) => void;
  isSelected: (target: {
    blockId: string;
    element?: LandingPageCanvasElementKey;
    field?: string;
  }) => boolean;
  isPrimarySelected: (target: {
    blockId: string;
    element?: LandingPageCanvasElementKey;
    field?: string;
  }) => boolean;
  isSectionPrimary: (blockId: string) => boolean;
  onDeselect: () => void;
  onFieldLive: (blockId: string, field: string, value: string) => void;
  onFieldCommit: (blockId: string, field: string, value: string) => void;
  /** Duplicate nested card/item when selection is item:…; otherwise duplicates the block. */
  onDuplicate: (blockId: string) => void;
  onDuplicateItem?: (blockId: string, itemId: string) => void;
  onDelete: (blockId: string) => void;
  onDeleteTarget?: (target: LandingPageCanvasSelection) => void;
  onMove: (blockId: string, direction: 'up' | 'down') => void;
  onReorderBlock: (fromBlockId: string, toBlockId: string) => void;
  /** Stable item ids — never cross parent sections. */
  onReorderItem: (blockId: string, fromItemId: string, toItemId: string) => void;
  /** Drop sidebar preset onto a section (insert before this block). */
  onInsertSidebarPreset?: (
    payload: import('./landing-page-sidebar-dnd').LpSidebarPresetPayload,
    pos: import('./landing-page-sidebar-dnd').LpSidebarInsertPos,
  ) => void;
  /** Apply image URL onto a shape frame / grid cell (Đồ họa). */
  onApplyBlockImage?: (blockId: string, url: string, opts?: { gridIndex?: number }) => void;
  onAi: (blockId: string) => void;
  onReplaceImage: (blockId: string) => void;
  /** Toggle section free position (toolbar «Tự do» — not drag). */
  onToggleFreePosition?: (blockId: string) => void;
  canReplaceImage?: (blockId: string) => boolean;
  /** Optional per-field canvas text styles (no HTML). */
  getElementLayer?: (blockId: string, field: string) => number | undefined;
  getTextStyle?: (blockId: string, field: string) => LandingPageInlineTextStyle | undefined;
  onTextStyleChange?: (
    blockId: string,
    field: string,
    patch: Partial<LandingPageInlineTextStyle>,
  ) => void;
  /** Builder viewport for free-layout resolve / commit. */
  viewport?: 'desktop' | 'tablet' | 'mobile';
  /** Resolved free layout for a block (null = flow). */
  getBlockFreeLayout?: (
    blockId: string,
  ) => import('@marketingspa/shared').LandingPageFreeLayout | null;
  /** Commit free-drag drop (one history entry). */
  onFreeLayoutCommit?: (
    blockId: string,
    payload: {
      positionMode: 'free' | 'flow';
      freeLayout?: import('@marketingspa/shared').LandingPageFreeLayout;
      flowMinHeight?: number;
      viewport: 'desktop' | 'tablet' | 'mobile';
    },
  ) => void;
  /** Item free-layout within a section. */
  getItemFreeLayout?: (
    blockId: string,
    itemId: string,
  ) => import('@marketingspa/shared').LandingPageFreeLayout | null;
  onItemFreeLayoutCommit?: (
    blockId: string,
    itemId: string,
    payload: {
      positionMode: 'free';
      freeLayout: import('@marketingspa/shared').LandingPageFreeLayout;
      viewport: 'desktop' | 'tablet' | 'mobile';
    },
  ) => void;
  /** Inline text / child element free offsets within a section. */
  getElementFreeLayout?: (
    blockId: string,
    field: string,
  ) => import('@marketingspa/shared').LandingPageFreeLayout | null;
  onElementFreeLayoutCommit?: (
    blockId: string,
    field: string,
    payload: {
      positionMode: 'free';
      freeLayout: import('@marketingspa/shared').LandingPageFreeLayout;
      viewport: 'desktop' | 'tablet' | 'mobile';
    },
  ) => void;
  /** Corner resize — geometry and typography commit in one history entry. */
  onTextBoxResizeCommit?: (
    blockId: string,
    field: string,
    payload: {
      width: number;
      height: number;
      fontSize?: number;
      lineHeight?: number | string;
      letterSpacing?: string;
      scaleTypography?: boolean;
      freeLayout: import('@marketingspa/shared').LandingPageFreeLayout;
      viewport: 'desktop' | 'tablet' | 'mobile';
    },
  ) => void;
  /** Section-background context toolbar actions (additive). */
  onSectionBackgroundAction?: (
    blockId: string,
    action: import('./landing-page-section-background-toolbar').SectionBackgroundToolbarAction,
  ) => void;
  /** Content-image toolbar (same actions, different data model). */
  onContentImageAction?: (
    blockId: string,
    element: LandingPageCanvasElementKey | undefined,
    action: import('./landing-page-section-background-toolbar').ContentImageToolbarAction,
  ) => void;
  /** Resolved paint flags for bg toolbar. */
  getSectionBackgroundMeta?: (blockId: string) => {
    hasImage: boolean;
    hasAnyBg: boolean;
    motion?: string;
    zIndex?: number;
  };
  /** Meta for content-image toolbar (block / item / grid). */
  getContentImageMeta?: (
    blockId: string,
    element?: LandingPageCanvasElementKey,
  ) => { hasImage: boolean; hasAnyBg: boolean };
  /** Per-element custom class from Inspector Custom Class/CSS. */
  getElementCustomClass?: (
    blockId: string,
    element: LandingPageCanvasElementKey | string,
  ) => string;
  /** Per-element custom CSS declarations → inline style (overrides theme defaults). */
  getElementCustomCssStyle?: (
    blockId: string,
    element: LandingPageCanvasElementKey | string,
  ) => import('react').CSSProperties;
  /** Canvas paint for bg image + flip (underlay). */
  getSectionBackgroundPaint?: (blockId: string) => CSSProperties | null;
  /** Quick text toolbar — extended actions (reuse builder/context-menu flows). */
  onTextToolbarCopy?: (blockId: string) => void;
  onTextToolbarCopyStyle?: (blockId: string) => void;
  onTextToolbarSaveAsset?: (blockId: string, field: string) => void;
  onTextToolbarSyncFromMobile?: (blockId: string, field: string) => void;
  onTextToolbarToggleHidden?: (blockId: string, field: string) => void;
  onTextToolbarToggleLock?: (blockId: string, field: string) => void;
  onTextToolbarAiPrompt?: (blockId: string, field: string, anchorRect: DOMRect) => void;
  isTextElementHidden?: (blockId: string, field: string) => boolean;
  isTextElementLocked?: (blockId: string, field: string) => boolean;
  /** Section-level lock (right-click Khóa) — blocks move/edit/free-drag. */
  isBlockLocked?: (blockId: string) => boolean;
  /** True for sections newly created in this builder session (shows centered hover "+" add button). */
  isNewlyCreatedSection?: (blockId: string) => boolean;
  /** Phase 1 Row/Column Rollback flag (`D06`): when true, locks grid mutation while preserving data. */
  isRowLayoutDisabled?: boolean;
  /** Open contextual "+ Thêm phần tử" targeted at a specific Section / Row / Column. */
  onRequestAddElement?: (target: {
    sectionId: string;
    rowId?: string;
    colId?: string;
    colIndex?: number;
  }) => void;
  /** Live (`commit=false`) or committed (`commit=true`) boundary resize between adjacent columns (`D07`). */
  onResizeRowColumns?: (
    sectionId: string,
    rowId: string,
    leftIndex: number,
    rightIndex: number,
    deltaSpan: number,
    commit: boolean,
  ) => void;
  /** Cancel in-progress pointer splitter drag on Escape (`D07`). */
  onResizeRowColumnsCancel?: () => void;
  /** Add a column into an explicit Row (handles max 12 check / prompt new row). */
  onAddColumnToRow?: (sectionId: string, rowId: string, afterIndex?: number) => void;
  /** Select explicit Row / Column from canvas or tree. */
  onSelectRow?: (sectionId: string, rowId: string) => void;
  onSelectColumn?: (sectionId: string, rowId: string, colId: string) => void;
  /** Insert Section / Row / Element at top or bottom edge of a Section (`+` buttons on Section border). */
  onSectionEdgeInsert?: (
    sectionId: string,
    edge: 'top' | 'bottom',
    action:
      | 'blank-section'
      | 'section-library'
      | 'row'
      | 'row-preset-1'
      | 'row-preset-2'
      | 'row-preset-3'
      | 'row-preset-4'
      | 'element',
  ) => void;
};

/** Text inline fields that show the horizontal quick toolbar (not section/image). */
export function isTextToolbarElement(el?: LandingPageCanvasElementKey | null): boolean {
  if (!el || el === 'section' || el === 'section-background' || el === 'image') return false;
  if (el === 'headline' || el === 'subheadline' || el === 'body' || el === 'cta') return true;
  if (typeof el === 'string' && el.startsWith('item:')) {
    // Hero trust checkmarks are box/icon chrome — not text toolbar targets.
    if (el.startsWith('item:trust-icon-')) return false;
    return true;
  }
  return false;
}

/** Additive plain-text style map — never stores HTML. */
export type LandingPageInlineTextStyle = {
  fontSize?: number;
  fontSizeUnit?: 'px' | 'rem';
  fontWeight?: 'normal' | 'bold' | number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  color?: string;
  fontFamily?: string;
  fontStyle?: 'normal' | 'italic';
  textTransform?: 'none' | 'uppercase' | 'capitalize' | 'lowercase';
  textDecoration?: string;
  letterSpacing?: string;
  lineHeight?: number | string;
  /** Letter fill via background-clip (e.g. DISCOVER gradient). */
  backgroundImage?: string;
  backgroundClip?: 'text';
  webkitTextFillColor?: string;
  /** Semantic heading tag level (h1–h6) for headline fields. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Text box width in px — L/R + corner resize + reflow. */
  width?: number;
  /** Text box height in px — corner resize. */
  height?: number;
  /** Wrapper around the glyphs. Font fields above stay on the text node. */
  box?: LandingPageTextBoxChrome;
};

export const LP_HEADING_LEVEL_PRESETS: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  { fontSize: number; fontWeight: number }
> = {
  1: { fontSize: 36, fontWeight: 800 },
  2: { fontSize: 28, fontWeight: 700 },
  3: { fontSize: 22, fontWeight: 700 },
  4: { fontSize: 18, fontWeight: 600 },
  5: { fontSize: 16, fontWeight: 600 },
  6: { fontSize: 14, fontWeight: 600 },
};

export const LP_TEXT_FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'System', value: 'system-ui, sans-serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Montserrat', value: '"Montserrat", system-ui, sans-serif' },
  { label: 'Playfair', value: '"Playfair Display", Georgia, serif' },
  { label: 'Oswald', value: '"Oswald", system-ui, sans-serif' },
  { label: 'Mulish', value: '"Mulish", system-ui, sans-serif' },
  { label: 'Cormorant', value: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Lobster', value: '"Lobster", cursive' },
  { label: 'Great Vibes', value: '"Great Vibes", cursive' },
];

/** CTA / button labels — keep as interactive text (no H1–H6 tag swap). */
export function isButtonLikeTextField(field: string): boolean {
  if (
    field === 'cta' ||
    field === 'ctaLabel' ||
    field === 'submitLabel' ||
    field === 'buttonLabel'
  ) {
    return true;
  }
  return (
    field.startsWith('planCta:') || field.startsWith('itemCta:') || field.startsWith('ctaLabel:')
  );
}

export const LP_BLOCK_MIME = 'application/x-lp-block-id';
export const LP_ITEM_MIME = 'application/x-lp-item';

const TAP_MOVE_PX = 10;

function isInteractiveCanvasChild(t: HTMLElement | null): boolean {
  if (!t?.closest) return false;
  return Boolean(
    t.closest('[data-lp-inline-field]') ||
    t.closest('[data-lp-element-id]') ||
    t.closest('[data-lp-content-image]') ||
    t.closest('[data-lp-box-hit]') ||
    t.closest('[data-lp-form-hit]') ||
    t.closest('[data-lp-button-hit]') ||
    t.closest('[data-lp-cta-body]') ||
    t.closest('[data-lp-grid-cell]') ||
    t.closest('[data-lp-item-handle]') ||
    t.closest('[data-lp-floating-toolbar]') ||
    t.closest('[data-lp-element-vertical-toolbar]') ||
    t.closest('[data-lp-free-drag-handle]') ||
    t.closest('[data-lp-section-handle]') ||
    t.closest('[data-lp-section-center-add]') ||
    t.closest('[data-lp-resize-handle]') ||
    t.closest('[data-lp-rotate-handle]') ||
    t.closest('[data-lp-inline-editing="1"]') ||
    t.closest('a[href], button, input, textarea, select'),
  );
}

/** Strip HTML / rich paste → plain text (preserve newlines). */
export function sanitizeInlinePasteText(raw: string): string {
  const html = String(raw || '');
  if (!html.includes('<')) {
    return html.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');
  }
  if (typeof document === 'undefined') {
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\r\n/g, '\n');
  }
  const div = document.createElement('div');
  div.innerHTML = html;
  const text = div.innerText || div.textContent || '';
  return text.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');
}

export function styleKeyForInlineField(blockId: string, field: string): string {
  return `${blockId}::${field}`;
}

export function readInlineTextStyles(
  meta: Record<string, unknown> | null | undefined,
): Record<string, LandingPageInlineTextStyle> {
  const raw =
    meta && typeof meta === 'object'
      ? (meta as { inlineTextStyles?: unknown }).inlineTextStyles
      : null;
  if (!raw || typeof raw !== 'object') return {};
  return raw as Record<string, LandingPageInlineTextStyle>;
}

export function readElementHidden(
  meta: Record<string, unknown> | null | undefined,
): Record<string, boolean> {
  const raw =
    meta && typeof meta === 'object' ? (meta as { elementHidden?: unknown }).elementHidden : null;
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === 'string' && v === true) out[k] = true;
  }
  return out;
}

export function readElementFreeLayouts(
  meta: Record<string, unknown> | null | undefined,
): Record<string, LandingPageFreeLayout> {
  const raw =
    meta && typeof meta === 'object'
      ? (meta as { elementFreeLayouts?: unknown }).elementFreeLayouts
      : null;
  if (!raw || typeof raw !== 'object') return {};
  return raw as Record<string, LandingPageFreeLayout>;
}

/** Shared Builder/Preview/Public meta for toolbar styles + element free-layouts (no handlers). */
export type LpPublicRenderMeta = {
  rendererVersion?: string;
  inlineTextStyles: Record<string, LandingPageInlineTextStyle>;
  elementFreeLayouts: Record<string, LandingPageFreeLayout>;
  elementHidden: Record<string, boolean>;
};

const LpPublicRenderMetaContext = createContext<LpPublicRenderMeta | null>(null);

export function LandingPagePublicMetaProvider({
  meta,
  children,
}: {
  meta: Record<string, unknown> | null | undefined;
  children: ReactNode;
}) {
  const value = useMemo<LpPublicRenderMeta>(
    () => ({
      rendererVersion: typeof meta?.rendererVersion === 'string' ? meta.rendererVersion : undefined,
      inlineTextStyles: readInlineTextStyles(meta),
      elementFreeLayouts: readElementFreeLayouts(meta),
      elementHidden: readElementHidden(meta),
    }),
    [meta],
  );
  return (
    <LpPublicRenderMetaContext.Provider value={value}>
      {children}
    </LpPublicRenderMetaContext.Provider>
  );
}

export function useLpPublicRenderMeta(): LpPublicRenderMeta | null {
  return useContext(LpPublicRenderMetaContext);
}

export function elementKeyForField(field: string): LandingPageCanvasElementKey {
  // Keep in sync with elementFromField (selection.ts) — trustPoint must not fall through to 'section'.
  if (field === 'ctaLabel') return 'cta';
  if (field === 'body') return 'body';
  if (field === 'headline' || field === 'subheadline') return field;
  const trust = /^trustPoint:(\d+)$/.exec(field);
  if (trust?.[1] != null) return `item:trust-${trust[1]}`;
  const img = /^itemImage:(.+)$/.exec(field);
  if (img?.[1]) return `item:${img[1]}`;
  // itemTitle:xyz / planName:xyz / fieldLabel:xyz → item:xyz selection
  const m =
    /^(?:itemTitle|itemDesc|itemQuestion|itemAnswer|itemQuote|itemAuthor|planName|planPrice|planCta|fieldLabel):(.+)$/.exec(
      field,
    );
  if (m?.[1]) return `item:${m[1]}`;
  const cd = /^countdownCell:(.+)$/.exec(field);
  if (cd?.[1]) return `countdown:${cd[1].toLowerCase()}`;
  return 'section';
}

export function parseElementKey(
  raw: string | null | undefined,
): LandingPageCanvasElementKey | undefined {
  if (!raw || raw === 'section') return 'section';
  if (raw === 'section-background') return 'section-background';
  if (
    raw === 'headline' ||
    raw === 'subheadline' ||
    raw === 'body' ||
    raw === 'cta' ||
    raw === 'form' ||
    raw === 'image'
  ) {
    return raw;
  }
  if (raw.startsWith('item:')) return raw as LandingPageCanvasElementKey;
  if (raw.startsWith('countdown:')) return raw as LandingPageCanvasElementKey;
  if (raw.startsWith('grid:') && /^\d+$/.test(raw.slice(5))) {
    return raw as LandingPageCanvasElementKey;
  }
  return 'section';
}

/** Offset free-drag for text / nested canvas elements (headline, image chrome, countdown cells). */
export function useCanvasElementFreeDrag({
  blockId,
  field,
  handlers,
  selected,
  paused = false,
  /** Text boxes: never lock freeLayout height — selection must hug glyphs. */
  contentHug = false,
}: {
  blockId: string;
  field: string;
  handlers?: LandingPageCanvasHandlers | null;
  selected: boolean;
  paused?: boolean;
  contentHug?: boolean;
}) {
  const publicMeta = useLpPublicRenderMeta();
  const viewport = handlers?.viewport || 'desktop';
  const layoutRaw = handlers?.getElementFreeLayout
    ? (handlers.getElementFreeLayout(blockId, field) ?? null)
    : (publicMeta?.elementFreeLayouts[styleKeyForInlineField(blockId, field)] ?? null);
  const layoutBase = isPlausibleFreeLayout(layoutRaw, 'offset') ? layoutRaw : null;
  // Drop legacy locked height so freeLayoutStyle cannot inflate the text frame.
  const layout =
    contentHug && layoutBase
      ? (() => {
          const next = { ...layoutBase };
          delete next.height;
          delete next.reserveHeight;
          return next;
        })()
      : layoutBase;
  const freeEnabled = Boolean(handlers?.onElementFreeLayoutCommit) && !paused;

  const freeDrag = useFreeDragBox({
    enabled: freeEnabled,
    selected: Boolean(selected),
    viewport,
    layout,
    mode: 'offset',
    onCommit: (payload) => {
      if (
        !handlers?.onElementFreeLayoutCommit ||
        payload.positionMode !== 'free' ||
        !payload.freeLayout
      )
        return;
      if (!contentHug) {
        handlers.onElementFreeLayoutCommit(blockId, field, {
          positionMode: 'free',
          freeLayout: payload.freeLayout,
          viewport: payload.viewport,
        });
        return;
      }
      // Persist x/y/width(/rotate) only — height always follows text content.
      const { height: _h, reserveHeight: _rh, ...rest } = payload.freeLayout;
      void _h;
      void _rh;
      handlers.onElementFreeLayoutCommit(blockId, field, {
        positionMode: 'free',
        freeLayout: rest,
        viewport: payload.viewport,
      });
    },
  });

  const bindShellRef = (node: HTMLElement | null) => {
    freeDrag.shellRef.current = node as HTMLDivElement | null;
    if (contentHug && node) {
      // Clear leftover free-drag height — but never wipe a locked text-box height.
      const heightLocked =
        node.getAttribute('data-lp-heading-height-locked') === '1' ||
        node.hasAttribute('data-lp-heading-height-live');
      if (!heightLocked) {
        node.style.height = '';
        node.style.minHeight = '';
        node.style.maxHeight = '';
      }
      node.style.overflow = '';
    }
  };

  const layer = handlers?.getElementLayer?.(blockId, field);
  const shellStyleRaw =
    layer == null
      ? freeDrag.shellStyle
      : { ...freeDrag.shellStyle, position: 'relative' as const, zIndex: layer };
  const shellStyle =
    contentHug && shellStyleRaw
      ? (() => {
          const next = { ...shellStyleRaw } as CSSProperties;
          delete next.height;
          delete next.minHeight;
          delete next.maxHeight;
          delete next.overflow;
          // Width is owned by the text node (--lp-text-box-width); wrap must stay
          // max-content so selection chrome hugs the painted box.
          delete next.width;
          delete next.maxWidth;
          delete next.minWidth;
          return next;
        })()
      : shellStyleRaw;

  const armDrag = (e: PointerEvent) => {
    if (selected && freeEnabled) freeDrag.beginDrag(e, { force: true });
  };

  const consumePointerUpForDrag = () => {
    if (!freeDrag.isActive()) return false;
    if (!freeDrag.dragging) freeDrag.cancelPending();
    return freeDrag.dragging;
  };

  return {
    freeDrag,
    freeEnabled,
    layout,
    bindShellRef,
    shellStyle,
    armDrag,
    consumePointerUpForDrag,
    showTransformChrome: freeEnabled && selected,
  };
}

/** Lift spacing utilities off the text node onto the hug wrap so selection hugs glyphs. */
function liftTextSpacingFromClassName(className?: string): {
  textClassName: string;
  wrapClassName: string;
} {
  if (!className) return { textClassName: '', wrapClassName: '' };
  const tokens = className.split(/\s+/).filter(Boolean);
  const wrap: string[] = [];
  const text: string[] = [];
  for (const t of tokens) {
    if (/^(sm:|md:|lg:|xl:|2xl:)?(m|mt|mb|ml|mr|mx|my)-/.test(t)) {
      wrap.push(t);
      continue;
    }
    if (/^(sm:|md:|lg:|xl:|2xl:)?max-w-/.test(t)) {
      // Keep width constraints on the wrap (outer frame), not the glyph node.
      wrap.push(t);
      continue;
    }
    text.push(t);
  }
  return { textClassName: text.join(' '), wrapClassName: wrap.join(' ') };
}

/** Soft outline — outline only (no layout shift). Hover styles gated to fine pointers. */
export function SelectableShell({
  blockId,
  label,
  selected,
  selectedElement,
  handlers,
  children,
  allowReorder = true,
  designClassName,
  publicFreeLayout = null,
  responsiveHide,
  surfaceBlock = null,
  surfaceFallback,
  inRegistrationRow = false,
  isEmptySection = false,
}: {
  blockId: string;
  label?: string;
  selected?: boolean;
  selectedElement?: LandingPageCanvasElementKey;
  handlers?: LandingPageCanvasHandlers | null;
  children: ReactNode;
  allowReorder?: boolean;
  /** Optional custom class from Design tab (block.style.className). */
  designClassName?: string;
  /** Section fill painted behind the copy when Section settings are active. */
  surfaceBlock?: Partial<import('@marketingspa/shared').LandingPageBlock> | null;
  surfaceFallback?: string;
  /** True when block renders inside a 2-column Countdown+LeadForm registration row. */
  inRegistrationRow?: boolean;
  /** True when a blank section currently has no child elements or rows. */
  isEmptySection?: boolean;
  /**
   * Public/Preview free-position (no handlers). Absolute section layout from
   * block.positionMode/freeLayout — render-only, no edit chrome.
   */
  publicFreeLayout?: import('@marketingspa/shared').LandingPageFreeLayout | null;
  /** From block.responsiveStyle — data-lp-hide-{desktop|tablet|mobile}. */
  responsiveHide?: {
    desktop?: boolean;
    tablet?: boolean;
    mobile?: boolean;
  } | null;
}) {
  const publicMeta = useLpPublicRenderMeta();
  const cls = safeCustomClassName(designClassName);
  const hideAttrs = {
    'data-lp-hide-desktop': responsiveHide?.desktop ? '1' : undefined,
    'data-lp-hide-tablet': responsiveHide?.tablet ? '1' : undefined,
    'data-lp-hide-mobile': responsiveHide?.mobile ? '1' : undefined,
  };
  if (!handlers) {
    const regRaw = inRegistrationRow
      ? (publicMeta?.elementFreeLayouts?.[styleKeyForInlineField(blockId, '__section')] ?? null)
      : null;
    const regLayout = isPlausibleFreeLayout(regRaw, 'offset') ? regRaw : null;
    const freeStyle = inRegistrationRow
      ? freeLayoutStyle(regLayout, false, 'offset')
      : freeLayoutStyle(publicFreeLayout ?? null, false);
    return (
      <div
        // Published CTA links reference block IDs; retain the legacy Form anchor.
        id={blockId === 'lead-form' ? undefined : blockId}
        data-lp-block-id={blockId}
        data-lp-design-shell="1"
        data-lp-section-chrome="1"
        data-lp-in-registration-row={inRegistrationRow ? '1' : undefined}
        data-lp-floating-text-section={
          surfaceBlock?.positionMode === 'free' &&
          !surfaceBlock.sectionPlacement &&
          isFloatingTextLayerBlock(surfaceBlock)
            ? '1'
            : undefined
        }
        data-lp-free-box={freeStyle ? '1' : undefined}
        data-lp-position-mode={freeStyle ? 'free' : 'flow'}
        data-lp-public-free={freeStyle ? '1' : undefined}
        className={(cls ? `${cls} ` : '') + 'relative'}
        style={freeStyle}
        {...hideAttrs}
      >
        <SectionSettingsStack block={surfaceBlock} fallback={surfaceFallback}>
          <NativeSectionFlow blockId={blockId}>{children}</NativeSectionFlow>
        </SectionSettingsStack>
      </div>
    );
  }
  return (
    <SelectableShellInteractive
      blockId={blockId}
      label={label}
      selected={selected}
      selectedElement={selectedElement}
      handlers={handlers}
      allowReorder={allowReorder}
      designClassName={cls}
      responsiveHide={responsiveHide}
      surfaceBlock={surfaceBlock}
      surfaceFallback={surfaceFallback}
      inRegistrationRow={inRegistrationRow}
      isEmptySection={isEmptySection}
    >
      {children}
    </SelectableShellInteractive>
  );
}

function SelectableShellInteractive({
  blockId,
  label,
  selected,
  selectedElement,
  handlers,
  children,
  allowReorder = true,
  designClassName,
  responsiveHide,
  surfaceBlock = null,
  surfaceFallback,
  inRegistrationRow = false,
  isEmptySection = false,
}: {
  blockId: string;
  label?: string;
  selected?: boolean;
  selectedElement?: LandingPageCanvasElementKey;
  handlers: LandingPageCanvasHandlers;
  children: ReactNode;
  allowReorder?: boolean;
  designClassName?: string;
  responsiveHide?: {
    desktop?: boolean;
    tablet?: boolean;
    mobile?: boolean;
  } | null;
  surfaceBlock?: Partial<import('@marketingspa/shared').LandingPageBlock> | null;
  surfaceFallback?: string;
  inRegistrationRow?: boolean;
  isEmptySection?: boolean;
}) {
  const sectionPrimary = handlers.isSectionPrimary?.(blockId) ?? false;
  const sectionInSelection = Boolean(
    selected ||
    handlers.isSelected?.({ blockId, element: 'section' }) ||
    handlers.isSelected?.({ blockId, element: 'section-background' }),
  );
  const primaryTarget = handlers.primarySelectedId
    ? parseLpSelectionKey(handlers.primarySelectedId)
    : null;
  const isBgSelected = sectionPrimary && selectedElement === 'section-background';
  const isTextFieldSelected = Boolean(
    primaryTarget && primaryTarget.blockId === blockId && isTextToolbarTarget(primaryTarget),
  );
  const isSectionSelected = sectionPrimary && isSectionToolbarElement(selectedElement);
  const isSectionMultiChrome = sectionInSelection && !sectionPrimary && !isTextFieldSelected;
  // Keep existing section toolbar; swap to BG / Image / text toolbar when those targets selected.
  const showToolbar =
    sectionPrimary &&
    !isTextFieldSelected &&
    selectedElement !== 'section-background' &&
    isSectionToolbarElement(selectedElement) &&
    // LeadForm uses only the vertical element toolbar (no top section bar).
    (surfaceBlock as { type?: string } | null)?.type !== 'LeadForm';
  const showBgToolbar = Boolean(isBgSelected);
  const pointerRef = useRef<{
    x: number;
    y: number;
    moved: boolean;
    shiftKey: boolean;
    dragHandle: boolean;
    marquee: boolean;
  } | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const viewport = handlers.viewport || 'desktop';
  const regSectionLayoutRaw = inRegistrationRow
    ? viewport === 'desktop'
      ? (handlers.getElementFreeLayout?.(blockId, '__section') ?? null)
      : null
    : null;
  const regSectionLayout = isPlausibleFreeLayout(regSectionLayoutRaw, 'offset')
    ? regSectionLayoutRaw
    : null;
  const layout = inRegistrationRow
    ? regSectionLayout
    : (handlers.getBlockFreeLayout?.(blockId) ?? null);
  const sectionLocked = Boolean(handlers.isBlockLocked?.(blockId));
  const freeEnabled = Boolean(
    (inRegistrationRow ? handlers.onElementFreeLayoutCommit : handlers.onFreeLayoutCommit) &&
    !sectionLocked,
  );
  const bgMeta = handlers.getSectionBackgroundMeta?.(blockId) || {
    hasImage: false,
    hasAnyBg: false,
    motion: undefined,
  };

  const [buttonLike, setButtonLike] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isInlineEditing, setIsInlineEditing] = useState(false);

  const freeDrag = useFreeDragBox({
    enabled: freeEnabled,
    // Form selection still free-drags the section shell (LeadForm is the section).
    selected: Boolean(
      sectionPrimary && (isSectionLevelElement(selectedElement) || selectedElement === 'form'),
    ),
    viewport,
    layout,
    mode: inRegistrationRow ? 'offset' : 'absolute',
    onCommit: (payload) => {
      if (inRegistrationRow) {
        if (payload.positionMode === 'free' && payload.freeLayout) {
          handlers.onElementFreeLayoutCommit?.(blockId, '__section', {
            positionMode: 'free',
            freeLayout: payload.freeLayout,
            viewport: payload.viewport,
          });
        }
        return;
      }
      handlers.onFreeLayoutCommit?.(blockId, payload);
    },
  });

  const combinedRef = (node: HTMLDivElement | null) => {
    freeDrag.shellRef.current = node;
    if (node) {
      const blockType =
        (surfaceBlock as { type?: string } | null)?.type ||
        node.getAttribute('data-lp-block-type') ||
        '';
      const isFullWidthSection =
        blockType === 'Header' ||
        blockType === 'Hero' ||
        blockType === 'Footer' ||
        blockType === 'LeadForm' ||
        blockType === 'Gallery' ||
        blockType === 'Pricing' ||
        blockType === 'FAQ' ||
        blockType === 'Process' ||
        blockType === 'Features' ||
        blockType === 'Countdown' ||
        blockType === 'Video';
      // Only treat the shell as compact/w-fit when the section ITSELF is a button/box/nav-group,
      // never because of an inserted child element (e.g. Form/Button/Box placed inside a Row/Column).
      const hasOwnCompactTarget =
        !isFullWidthSection &&
        Array.from(
          node.querySelectorAll(
            '[data-lp-button-block],[data-lp-button-group-block],[data-lp-box-block],[data-lp-transformable]',
          ),
        ).some(
          (child) => !child.closest('[data-lp-section-element],[data-lp-section-element-slot]'),
        );
      setButtonLike(hasOwnCompactTarget);
    } else {
      setButtonLike(false);
    }
  };

  /** Free-drag only from [data-lp-free-drag-handle] — never from section body/padding. */
  const armSectionPointer = (e: PointerEvent, opts?: { fromBgHit?: boolean }) => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement | null;
    const onFreeHandle = Boolean(t?.closest?.('[data-lp-free-drag-handle]'));
    if (!opts?.fromBgHit && isInteractiveCanvasChild(t) && !onFreeHandle) {
      return;
    }
    pointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      shiftKey: e.shiftKey,
      dragHandle: onFreeHandle,
      marquee: false,
    };
    if (onFreeHandle) {
      freeDrag.beginDrag(e, { force: true, immediate: true });
      return;
    }
    attachMarqueeWin();
  };

  const updateMarqueeVisual = (x0: number, y0: number, x1: number, y1: number) => {
    const norm = normalizeClientRect(x0, y0, x1, y1);
    setMarqueeRect({
      left: norm.left,
      top: norm.top,
      width: norm.width,
      height: norm.height,
    });
  };

  const finishMarquee = (clientX: number, clientY: number, shiftKey: boolean) => {
    const shell = freeDrag.shellRef.current;
    if (!shell) return;
    const p = pointerRef.current;
    if (!p) return;
    const norm = normalizeClientRect(p.x, p.y, clientX, clientY);
    if (norm.width >= TAP_MOVE_PX || norm.height >= TAP_MOVE_PX) {
      const targets = collectMarqueeTargetsInBlock(shell, norm);
      handlers.onMarqueeSelect?.(targets, { shiftKey });
    }
  };

  const clearMarquee = () => {
    setMarqueeRect(null);
    setLpMarqueeSelecting(false);
    if (pointerRef.current) pointerRef.current.marquee = false;
  };

  const marqueeWinCleanupRef = useRef<(() => void) | null>(null);
  const detachMarqueeWin = () => {
    marqueeWinCleanupRef.current?.();
    marqueeWinCleanupRef.current = null;
  };

  const handleSectionPointerUp = (clientX: number, clientY: number) => {
    if (freeDrag.isActive()) {
      if (!freeDrag.dragging) {
        freeDrag.cancelPending();
      } else {
        pointerRef.current = null;
        clearMarquee();
        detachMarqueeWin();
        return;
      }
    }
    const p = pointerRef.current;
    pointerRef.current = null;
    detachMarqueeWin();
    if (!p) {
      clearMarquee();
      return;
    }
    if (p.marquee) {
      finishMarquee(clientX, clientY, p.shiftKey);
      clearMarquee();
      return;
    }
    if (p.moved || p.dragHandle) {
      clearMarquee();
      return;
    }
    return p;
  };

  const attachMarqueeWin = () => {
    detachMarqueeWin();
    const onMove: EventListener = (ev) => {
      const pe = ev as unknown as globalThis.PointerEvent;
      if (document.documentElement.hasAttribute('data-lp-group-dragging')) {
        pointerRef.current = null;
        clearMarquee();
        detachMarqueeWin();
        return;
      }
      const p = pointerRef.current;
      if (!p || freeDrag.dragging || p.dragHandle) return;
      // Mouse released where no pointerup reached us (over a handle that stops propagation,
      // outside the window, …): end the marquee instead of letting it follow the cursor.
      if (pe.pointerType === 'mouse' && pe.buttons === 0) {
        handleSectionPointerUp(pe.clientX, pe.clientY);
        return;
      }
      const dx = Math.abs(pe.clientX - p.x);
      const dy = Math.abs(pe.clientY - p.y);
      if (dx <= TAP_MOVE_PX && dy <= TAP_MOVE_PX) return;
      p.moved = true;
      if (!p.marquee) {
        p.marquee = true;
        setLpMarqueeSelecting(true);
        freeDrag.cancelPending?.();
      }
      updateMarqueeVisual(p.x, p.y, pe.clientX, pe.clientY);
    };
    const onUp: EventListener = (ev) => {
      const pe = ev as unknown as globalThis.PointerEvent;
      // pointercancel (mobile scroll steal) must clear marquee flag the same as pointerup —
      // otherwise isLpMarqueeSelecting stays true and freezes all section select/drag.
      handleSectionPointerUp(pe.clientX, pe.clientY);
    };
    // Capture-phase safety net: only while a marquee is actually drawn, so a plain click still
    // reaches the section's own pointerup (tap-to-select).
    const onUpCapture: EventListener = (ev) => {
      if (pointerRef.current?.marquee) onUp(ev);
    };
    const onBlur = () => {
      pointerRef.current = null;
      clearMarquee();
      detachMarqueeWin();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('pointerup', onUpCapture, true);
    window.addEventListener('pointercancel', onUpCapture, true);
    window.addEventListener('blur', onBlur);
    marqueeWinCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointerup', onUpCapture, true);
      window.removeEventListener('pointercancel', onUpCapture, true);
      window.removeEventListener('blur', onBlur);
    };
  };

  useEffect(
    () => () => {
      setLpMarqueeSelecting(false);
      detachMarqueeWin();
    },
    [],
  );

  // Form Card has its own ElementChrome transform/move frame; flow sections resize height via Sidebar numeric input.
  const isSectionTransformTarget =
    !selectedElement || selectedElement === 'section' || selectedElement === 'section-background';
  const showTransformChrome = Boolean(
    layout && sectionPrimary && freeEnabled && isSectionTransformTarget,
  );
  // Flow section author height (N/S resize) — must live on chrome, not only the
  // inner <section>, or grow snaps back and FreeTransformChrome measures wrong.
  const flowMinHeightPx = (() => {
    if (layout) return 0;
    const raw = (surfaceBlock?.style as { minHeight?: unknown } | undefined)?.minHeight;
    const n = Number.parseFloat(String(raw || '0'));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  })();

  const [sectionEdgeMenu, setSectionEdgeMenu] = useState<'top' | 'bottom' | null>(null);
  const [hoveredSectionEdge, setHoveredSectionEdge] = useState<'top' | 'bottom' | null>(null);
  const updateHoveredSectionEdge = (el: HTMLElement, clientY: number) => {
    const r = el.getBoundingClientRect();
    if (r.height <= 0) {
      setHoveredSectionEdge(null);
      return;
    }
    const band = Math.min(40, Math.max(18, r.height * 0.22));
    const distTop = clientY - r.top;
    const distBottom = r.bottom - clientY;
    if (distTop >= -16 && distTop <= band && distTop <= distBottom) {
      setHoveredSectionEdge('top');
    } else if (distBottom >= -16 && distBottom <= band) {
      setHoveredSectionEdge('bottom');
    } else {
      setHoveredSectionEdge(null);
    }
  };
  useEffect(() => {
    if (!sectionEdgeMenu) return;
    const onDocDown = (ev: Event) => {
      const targetEl = ev.target instanceof HTMLElement ? ev.target : null;
      if (targetEl?.closest(`[data-lp-section-edge-wrap="${blockId}"]`)) return;
      setSectionEdgeMenu(null);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setSectionEdgeMenu(null);
    };
    document.addEventListener('pointerdown', onDocDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [sectionEdgeMenu, blockId]);

  const canShowSectionEdgeAdd =
    Boolean(handlers.onSectionEdgeInsert) &&
    !layout &&
    !surfaceBlock?.sectionPlacement &&
    !sectionLocked &&
    !buttonLike;
  const showSectionEdgeAdd =
    canShowSectionEdgeAdd &&
    (sectionEdgeMenu !== null ||
      (isHovered && (sectionPrimary || sectionInSelection || isHovered))) &&
    !freeDrag.dragging &&
    !marqueeRect &&
    !isDraggingOver &&
    !isInlineEditing;
  const isBlankSection =
    (surfaceBlock?.style as Record<string, unknown> | undefined)?.lpBlankSection === '1';
  const canShowCenterAdd =
    Boolean(handlers.onRequestAddElement) &&
    !sectionLocked &&
    !buttonLike &&
    (Boolean(handlers.isNewlyCreatedSection?.(blockId)) || isBlankSection);
  const showCenterAdd =
    canShowCenterAdd &&
    isHovered &&
    !freeDrag.dragging &&
    !marqueeRect &&
    !isDraggingOver &&
    !isInlineEditing;

  return (
    <div
      ref={combinedRef}
      data-lp-block-id={blockId}
      data-lp-free-id={blockId}
      data-lp-free-box="1"
      data-lp-free-mode={inRegistrationRow ? 'offset' : 'absolute'}
      data-lp-in-registration-row={inRegistrationRow ? '1' : undefined}
      data-lp-position-mode={layout ? 'free' : 'flow'}
      data-lp-selected={sectionPrimary || sectionInSelection ? '1' : '0'}
      data-lp-section-chrome="1"
      data-lp-section-hovered={isHovered ? '1' : '0'}
      data-lp-section-newly-created={handlers.isNewlyCreatedSection?.(blockId) ? '1' : undefined}
      data-lp-floating-text-section={
        surfaceBlock?.positionMode === 'free' &&
        !surfaceBlock.sectionPlacement &&
        isFloatingTextLayerBlock(surfaceBlock)
          ? '1'
          : undefined
      }
      data-lp-block-type={(surfaceBlock as { type?: string } | null)?.type}
      data-lp-insert-locked={sectionLocked ? '1' : undefined}
      data-lp-bounding-box={sectionPrimary ? '1' : '0'}
      data-lp-section-multi={isSectionMultiChrome ? '1' : undefined}
      data-lp-button-shell={buttonLike ? '1' : undefined}
      data-lp-button-move-layer={buttonLike ? '1' : undefined}
      data-lp-hide-desktop={responsiveHide?.desktop ? '1' : undefined}
      data-lp-hide-tablet={responsiveHide?.tablet ? '1' : undefined}
      data-lp-hide-mobile={responsiveHide?.mobile ? '1' : undefined}
      role="button"
      tabIndex={0}
      style={
        freeDrag.shellStyle ||
        // Empty flow sections still need a 56px hit target for click + Delete.
        // Populated sections only set inline minHeight when an explicit height is configured.
        (!layout
          ? flowMinHeightPx > 0
            ? {
                minHeight: Math.max(56, flowMinHeightPx),
                ['--lp-flow-section-min-height' as string]: `${Math.max(56, flowMinHeightPx)}px`,
              }
            : isEmptySection || isBlankSection
              ? { minHeight: 56 }
              : undefined
          : undefined)
      }
      onMouseEnter={(e) => {
        setIsHovered(true);
        updateHoveredSectionEdge(e.currentTarget, e.clientY);
      }}
      onMouseMoveCapture={(e) => {
        updateHoveredSectionEdge(e.currentTarget, e.clientY);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsDraggingOver(false);
        setHoveredSectionEdge(null);
      }}
      onFocusCapture={(e) => {
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-inline-editing="1"]')) {
          setIsInlineEditing(true);
        }
      }}
      onBlurCapture={(e) => {
        const nextFocus = e.relatedTarget as HTMLElement | null;
        if (!nextFocus?.closest?.('[data-lp-inline-editing="1"]')) {
          setIsInlineEditing(false);
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (isLpMarqueeSelecting()) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-group-member-selected]')) return;
        armSectionPointer(e);
      }}
      onPointerUp={(e) => {
        const p = handleSectionPointerUp(e.clientX, e.clientY);
        if (!p || typeof p === 'undefined') return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-floating-toolbar]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-item-handle]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-inline-editing="1"]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-free-drag-handle]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-section-handle]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-inline-field]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-element-id]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-content-image]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-box-hit]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-form-hit]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-grid-cell]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-resize-handle]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-rotate-handle]')) return;
        e.preventDefault();
        e.stopPropagation();
        const shiftKey = p.shiftKey;
        // Empty padding always selects section — Nền only via explicit toolbar button.
        handlers.onSelect({ blockId, element: 'section' }, { shiftKey });
      }}
      onPointerCancel={(e) => {
        handleSectionPointerUp(e.clientX, e.clientY);
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlers.onSelect({ blockId, element: 'section' });
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          handlers.onDeselect();
        }
      }}
      onDragOver={
        allowReorder || handlers.onInsertSidebarPreset
          ? (e) => {
              const types = Array.from(e.dataTransfer.types);
              if (types.includes(LP_ITEM_MIME)) return;
              if (isSidebarPresetDrag(types)) {
                setIsDraggingOver(true);
                e.stopPropagation();
                const payload = readSidebarDragPayload(e.dataTransfer);
                const root = e.currentTarget.closest<HTMLElement>('[data-lp-canvas-root]');
                const target =
                  payload && root
                    ? resolveSidebarDropTarget(root, e.currentTarget, payload, e)
                    : null;
                showSidebarDropTarget(target);
                e.dataTransfer.dropEffect = target ? 'copy' : 'none';
                if (target) e.preventDefault();
                return;
              }
              if (allowReorder && types.includes(LP_BLOCK_MIME)) {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'move';
                e.currentTarget.setAttribute('data-lp-drop-over', '1');
              }
            }
          : undefined
      }
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        if (hit && e.currentTarget.contains(hit)) return;
        e.currentTarget.removeAttribute('data-lp-drop-over');
        setIsDraggingOver(false);
        if (getSidebarDropTarget()?.sectionId === blockId) showSidebarDropTarget(null);
      }}
      onDrop={
        allowReorder || handlers.onInsertSidebarPreset
          ? (e) => {
              const types = Array.from(e.dataTransfer.types);
              if (types.includes(LP_ITEM_MIME)) return;
              e.currentTarget.removeAttribute('data-lp-drop-over');
              setIsDraggingOver(false);
              if (isSidebarPresetDrag(types)) {
                e.preventDefault();
                e.stopPropagation();
                const payload = readSidebarDragPayload(e.dataTransfer);
                const root = e.currentTarget.closest<HTMLElement>('[data-lp-canvas-root]');
                const target =
                  payload && root
                    ? resolveSidebarDropTarget(root, e.currentTarget, payload, e)
                    : null;
                showSidebarDropTarget(null);
                if (!payload || !target) return;
                if (payload.kind === 'media' && target.frame && handlers.onApplyBlockImage) {
                  handlers.onApplyBlockImage(
                    target.frame.blockId,
                    payload.url,
                    target.frame.gridIndex === undefined
                      ? undefined
                      : { gridIndex: target.frame.gridIndex },
                  );
                  return;
                }
                handlers.onInsertSidebarPreset?.(payload, target.position);
                return;
              }
              if (allowReorder && types.includes(LP_BLOCK_MIME)) {
                e.preventDefault();
                e.stopPropagation();
                const from = e.dataTransfer.getData(LP_BLOCK_MIME);
                if (from && from !== blockId) handlers.onReorderBlock(from, blockId);
              }
            }
          : undefined
      }
      className={
        (isSectionSelected
          ? `relative z-[20] outline outline-2 ${buttonLike ? 'outline-offset-0' : 'outline-offset-2'} ${isBgSelected ? 'outline-violet-500/90' : 'outline-[#F97316]/90'} data-[lp-free-dragging=1]:outline-dashed data-[lp-free-dragging=1]:outline-blue-700 data-[lp-preset-drop=1]:outline-dashed data-[lp-preset-drop=1]:outline-violet-500`
          : isSectionMultiChrome
            ? `relative z-[1] outline outline-1 outline-dashed ${buttonLike ? 'outline-offset-0' : 'outline-offset-2'} outline-[#F97316]/55 data-[lp-preset-drop=1]:outline-dashed data-[lp-preset-drop=1]:outline-violet-500`
            : `relative cursor-pointer ${buttonLike ? 'outline-offset-0' : 'outline-offset-2'} [@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-1 [@media(hover:hover)]:hover:outline-dashed [@media(hover:hover)]:hover:outline-[#F97316]/45 data-[lp-drop-over=1]:outline data-[lp-drop-over=1]:outline-2 data-[lp-drop-over=1]:outline-dashed data-[lp-drop-over=1]:outline-[#F97316]/70 data-[lp-preset-drop=1]:outline-violet-500 data-[lp-preset-drop=1]:bg-violet-500/5`) +
        ' before:pointer-events-none after:pointer-events-none data-[lp-drop-edge=before]:before:absolute data-[lp-drop-edge=before]:before:inset-x-2 data-[lp-drop-edge=before]:before:top-0 data-[lp-drop-edge=before]:before:z-20 data-[lp-drop-edge=before]:before:h-1 data-[lp-drop-edge=before]:before:rounded-full data-[lp-drop-edge=before]:before:bg-violet-500 data-[lp-drop-edge=before]:before:content-[""] data-[lp-drop-edge=after]:after:absolute data-[lp-drop-edge=after]:after:inset-x-2 data-[lp-drop-edge=after]:after:bottom-0 data-[lp-drop-edge=after]:after:z-20 data-[lp-drop-edge=after]:after:h-1 data-[lp-drop-edge=after]:after:rounded-full data-[lp-drop-edge=after]:after:bg-violet-500 data-[lp-drop-edge=after]:after:content-[""] data-[lp-drop-edge=inside]:bg-violet-500/10 data-[lp-drop-edge=inside]:outline data-[lp-drop-edge=inside]:outline-2 data-[lp-drop-edge=inside]:outline-dashed data-[lp-drop-edge=inside]:outline-violet-500' +
        (buttonLike && !layout ? ' w-fit max-w-full' : '') +
        (buttonLike ? ' leading-none' : '') +
        (designClassName ? ` ${designClassName}` : '')
      }
      data-lp-selection-target={
        isBgSelected ? 'section-background' : sectionPrimary ? 'section' : undefined
      }
      data-lp-section-drop-slot="1"
    >
      {sectionPrimary ? (
        <>
          <FreeTransformChrome
            visible={showTransformChrome}
            hideHandles={freeDrag.dragging}
            liveAngle={freeDrag.liveAngle}
            onResizePointerDown={(handle: FreeResizeHandle, e) => {
              handlers.onSelect({ blockId, element: 'section' });
              freeDrag.beginResize(handle, e);
            }}
            onRotatePointerDown={(e) => {
              handlers.onSelect({ blockId, element: 'section' });
              freeDrag.beginRotate(e);
            }}
          />
          <span
            data-lp-section-label
            className="pointer-events-none absolute left-2 top-2 z-[15] rounded bg-[#F97316] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm"
          >
            {label || 'Section'}
            {layout ? (
              <span className="ml-1 opacity-90" data-lp-free-coords>
                {Math.round(layout.x)},{Math.round(layout.y)}
                {layout.rotate ? ` · ${Math.round(layout.rotate)}°` : ''}
              </span>
            ) : null}
          </span>
        </>
      ) : null}
      {showToolbar ? (
        <FloatingToolbar
          blockId={blockId}
          hasImage={handlers.canReplaceImage?.(blockId) ?? false}
          allowReorder={allowReorder && !sectionLocked}
          sectionLocked={sectionLocked}
          freeDragHandle={
            freeEnabled || handlers.onToggleFreePosition ? (
              <>
                {/* Always-available drag grip — free-drag only from this handle
                    (or vertical Move toolbar), never from section body/padding. */}
                {layout ? (
                  <button
                    type="button"
                    data-lp-free-drag-handle
                    disabled={sectionLocked}
                    title="Kéo để di chuyển section"
                    className="inline-flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded text-sm text-orange-700 hover:bg-orange-50 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                    onPointerDown={(e) => {
                      if (sectionLocked) return;
                      e.preventDefault();
                      e.stopPropagation();
                      handlers.onSelect({ blockId, element: 'section' });
                      freeDrag.beginDrag(e, { force: true, immediate: true });
                    }}
                  >
                    <span aria-hidden>⠿</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  data-lp-free-toggle
                  data-lp-free-mode={layout ? 'on' : 'off'}
                  disabled={sectionLocked}
                  title={
                    sectionLocked
                      ? 'Section đang khóa'
                      : layout
                        ? 'Tắt vị trí tự do'
                        : 'Bật vị trí tự do (kéo icon Di chuyển khi bật)'
                  }
                  className={`inline-flex h-7 items-center gap-1 rounded px-1.5 text-[11px] font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 ${
                    layout ? 'bg-orange-50 text-orange-700' : 'text-zinc-800'
                  }`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (sectionLocked) return;
                    handlers.onSelect({ blockId, element: 'section' });
                    handlers.onToggleFreePosition?.(blockId);
                  }}
                >
                  <FreeDragHandle />
                </button>
              </>
            ) : null
          }
          isFreeMode={Boolean(layout)}
          onMoveUp={() => handlers.onMove(blockId, 'up')}
          onMoveDown={() => handlers.onMove(blockId, 'down')}
          onDuplicate={() => {
            const el = selectedElement;
            if (el && String(el).startsWith('item:') && handlers.onDuplicateItem) {
              handlers.onDuplicateItem(blockId, String(el).slice('item:'.length));
              return;
            }
            handlers.onDuplicate(blockId);
          }}
          onAi={() => handlers.onAi(blockId)}
          onDelete={() => handlers.onDelete(blockId)}
          onReplaceImage={() => handlers.onReplaceImage(blockId)}
          onBackground={() => handlers.onSelect({ blockId, element: 'section-background' })}
          onDeselect={() => handlers.onDeselect()}
          onDragStart={(e) => {
            if (sectionLocked) {
              e.preventDefault();
              return;
            }
            const shell = (e.target as HTMLElement | null)?.closest?.('[data-lp-block-id]');
            if (shell?.querySelector?.('[data-lp-inline-editing="1"]')) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.setData(LP_BLOCK_MIME, blockId);
            e.dataTransfer.effectAllowed = 'move';
          }}
        />
      ) : null}
      {showBgToolbar ? (
        <SectionBackgroundToolbar
          blockId={blockId}
          anchorEl={freeDrag.shellRef.current}
          hasImage={bgMeta.hasImage}
          hasAnyBg={bgMeta.hasAnyBg}
          onAction={(action) => handlers.onSectionBackgroundAction?.(blockId, action)}
          onBackToSection={() => handlers.onSelect({ blockId, element: 'section' })}
          onDeleteSection={() => handlers.onDelete(blockId)}
          onDeselect={() => handlers.onDeselect()}
        />
      ) : null}
      {/* Background hit layer — empty/padding clicks always select section (never auto Nền). */}
      {!buttonLike ? (
        <div
          data-lp-section-bg-hit="1"
          data-lp-selection-target="section"
          className="absolute inset-0 z-0"
          aria-hidden
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            armSectionPointer(e, { fromBgHit: true });
          }}
          onPointerMove={(e) => {
            const p = pointerRef.current;
            if (!p || freeDrag.dragging || p.dragHandle) return;
            if (e.pointerType === 'mouse' && e.buttons === 0) {
              handleSectionPointerUp(e.clientX, e.clientY);
              return;
            }
            const dx = Math.abs(e.clientX - p.x);
            const dy = Math.abs(e.clientY - p.y);
            if (dx <= TAP_MOVE_PX && dy <= TAP_MOVE_PX) return;
            p.moved = true;
            if (!p.marquee) {
              p.marquee = true;
              setLpMarqueeSelecting(true);
              freeDrag.cancelPending?.();
            }
            updateMarqueeVisual(p.x, p.y, e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const p = handleSectionPointerUp(e.clientX, e.clientY);
            if (!p || typeof p === 'undefined') return;
            handlers.onSelect({ blockId, element: 'section' }, { shiftKey: p.shiftKey });
          }}
          onPointerCancel={(e) => {
            handleSectionPointerUp(e.clientX, e.clientY);
          }}
        />
      ) : null}
      {bgMeta.hasImage && !sectionSettingsActive(surfaceBlock?.style) ? (
        <div
          data-lp-section-bg-paint="1"
          data-lp-bg-motion={bgMeta.motion}
          className="pointer-events-none absolute inset-0 z-0"
          style={handlers.getSectionBackgroundPaint?.(blockId) || undefined}
          aria-hidden
        />
      ) : null}
      <div
        data-lp-section-content="1"
        className={
          bgMeta.hasImage ? 'relative z-[1] [&>section]:![background-image:none]' : 'relative z-[1]'
        }
      >
        <SectionSettingsStack block={surfaceBlock} fallback={surfaceFallback}>
          <NativeSectionFlow blockId={blockId}>{children}</NativeSectionFlow>
        </SectionSettingsStack>
      </div>
      {canShowSectionEdgeAdd
        ? (['top', 'bottom'] as const).map((edge) => {
            const menuOpen = sectionEdgeMenu === edge;
            const edgeVisible =
              showSectionEdgeAdd &&
              (menuOpen || (sectionEdgeMenu === null && hoveredSectionEdge === edge));
            return (
              <div
                key={edge}
                data-lp-section-edge-wrap={blockId}
                data-lp-section-edge={edge}
                data-lp-section-edge-visible={edgeVisible ? '1' : '0'}
                className={
                  'pointer-events-none absolute left-1/2 z-[28] -translate-x-1/2 transition-opacity duration-150 ' +
                  (edge === 'top' ? 'top-1 ' : 'bottom-1 ') +
                  (edgeVisible ? 'opacity-100' : 'opacity-0')
                }
              >
                <div className="relative flex flex-col items-center">
                  <button
                    type="button"
                    data-lp-section-edge-add={edge}
                    data-lp-section-edge-block={blockId}
                    tabIndex={edgeVisible ? 0 : -1}
                    aria-expanded={menuOpen}
                    aria-label={
                      edge === 'top'
                        ? 'Thêm Section, Row hoặc Element phía trên Section'
                        : 'Thêm Section, Row hoặc Element phía dưới Section'
                    }
                    title={
                      edge === 'top'
                        ? 'Thêm Section / Row / Element ở trên'
                        : 'Thêm Section / Row / Element ở dưới'
                    }
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!sectionPrimary && !sectionInSelection) {
                        handlers.onSelect({ blockId, element: 'section' });
                      }
                      setSectionEdgeMenu((cur) => (cur === edge ? null : edge));
                    }}
                    className={
                      'inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0284C7] text-white shadow-[0_4px_14px_rgba(2,132,199,0.45)] transition-transform duration-150 hover:scale-110 hover:bg-[#0369A1] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ' +
                      (edgeVisible ? 'pointer-events-auto' : 'pointer-events-none')
                    }
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 5v14" />
                      <path d="M5 12h14" />
                    </svg>
                  </button>
                  {menuOpen ? (
                    <div
                      data-lp-section-edge-popover={edge}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={
                        'pointer-events-auto absolute left-1/2 z-[45] w-60 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-2 text-xs text-slate-800 shadow-[0_14px_34px_rgba(15,23,42,0.22)] ' +
                        (edge === 'top' ? 'top-8' : 'bottom-8')
                      }
                    >
                      <div className="mb-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {edge === 'top'
                          ? 'Thêm vào phía trên Section'
                          : 'Thêm vào phía dưới Section'}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-lp-section-edge-choice="section"
                            onClick={() => {
                              setSectionEdgeMenu(null);
                              handlers.onSectionEdgeInsert?.(blockId, edge, 'blank-section');
                            }}
                            className="flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-700"
                          >
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-100 text-[11px] font-bold text-emerald-700">
                              +
                            </span>
                            <span>Section mới</span>
                          </button>
                          <button
                            type="button"
                            data-lp-section-edge-choice="section-library"
                            onClick={() => {
                              setSectionEdgeMenu(null);
                              handlers.onSectionEdgeInsert?.(blockId, edge, 'section-library');
                            }}
                            className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                            title="Chọn mẫu Section từ thư viện"
                          >
                            Mẫu
                          </button>
                        </div>
                        {!handlers.isRowLayoutDisabled ? (
                          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-1.5">
                            <div className="mb-1 flex items-center justify-between px-0.5">
                              <span className="text-[11px] font-semibold text-slate-700">
                                + Thêm Row (Chia cột)
                              </span>
                              <button
                                type="button"
                                data-lp-section-edge-choice="row"
                                onClick={() => {
                                  setSectionEdgeMenu(null);
                                  handlers.onSectionEdgeInsert?.(blockId, edge, 'row');
                                }}
                                className="text-[10px] font-semibold text-sky-600 hover:underline"
                              >
                                Tùy ý...
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              {(
                                [
                                  ['row-preset-1', '1 cột'],
                                  ['row-preset-2', '2 cột'],
                                  ['row-preset-3', '3 cột'],
                                  ['row-preset-4', '4 cột'],
                                ] as const
                              ).map(([act, lbl]) => (
                                <button
                                  key={act}
                                  type="button"
                                  data-lp-section-edge-choice={act}
                                  onClick={() => {
                                    setSectionEdgeMenu(null);
                                    handlers.onSectionEdgeInsert?.(blockId, edge, act);
                                  }}
                                  className="rounded border border-slate-200 bg-white px-1 py-1 text-center text-[10px] font-semibold text-slate-700 hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700"
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}
                        <button
                          type="button"
                          data-lp-section-edge-choice="element"
                          onClick={() => {
                            setSectionEdgeMenu(null);
                            handlers.onSectionEdgeInsert?.(blockId, edge, 'element');
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-700"
                        >
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-sky-100 text-[11px] font-bold text-sky-700">
                            +
                          </span>
                          <span>Thêm Element khác...</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        : null}
      {canShowCenterAdd ? (
        <div
          data-lp-section-center-add-overlay={blockId}
          data-lp-section-center-add-visible={showCenterAdd ? '1' : '0'}
          className={
            'pointer-events-none absolute inset-0 z-[18] flex items-center justify-center transition-opacity duration-150 ' +
            (showCenterAdd ? 'opacity-100' : 'opacity-0')
          }
          aria-hidden={!showCenterAdd}
        >
          <div className="group/lpadd relative flex flex-col items-center">
            <button
              type="button"
              data-lp-section-center-add={blockId}
              tabIndex={showCenterAdd ? 0 : -1}
              aria-label="Thêm phần tử vào Section"
              title="Thêm phần tử vào Section này"
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlers.onRequestAddElement?.({ sectionId: blockId });
              }}
              className={
                'inline-flex items-center justify-center rounded-full border-2 border-white bg-[#0284C7] text-white shadow-[0_6px_20px_rgba(2,132,199,0.48)] transition-all duration-150 hover:scale-110 hover:bg-[#0369A1] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ' +
                (isEmptySection ? 'h-11 w-11 ' : 'h-10 w-10 ') +
                (showCenterAdd ? 'pointer-events-auto scale-100' : 'pointer-events-none scale-90')
              }
            >
              <svg
                viewBox="0 0 24 24"
                className={isEmptySection ? 'h-6 w-6' : 'h-5 w-5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
            </button>
            <span
              className={
                isEmptySection
                  ? 'pointer-events-none mt-1.5 whitespace-nowrap text-xs font-semibold text-[#0369a1] opacity-100 transition-opacity duration-150'
                  : 'pointer-events-none mt-1.5 whitespace-nowrap rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-semibold text-white opacity-0 shadow-sm ring-1 ring-white/20 transition-opacity duration-150 group-hover/lpadd:opacity-100'
              }
            >
              {isEmptySection ? 'Add elements' : 'Thêm phần tử'}
            </span>
          </div>
        </div>
      ) : null}
      {marqueeRect && typeof document !== 'undefined'
        ? createPortal(
            <div
              data-lp-marquee-selection="1"
              className="pointer-events-none fixed z-[9990] border border-dashed border-[#2563EB] bg-[#2563EB]/10"
              style={{
                left: marqueeRect.left,
                top: marqueeRect.top,
                width: marqueeRect.width,
                height: marqueeRect.height,
              }}
              aria-hidden
            />,
            document.body,
          )
        : null}
    </div>
  );
}

function FloatingToolbar({
  blockId,
  hasImage,
  allowReorder,
  sectionLocked = false,
  freeDragHandle,
  isFreeMode,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onAi,
  onDelete,
  onReplaceImage,
  onBackground,
  onDeselect,
  onDragStart,
}: {
  blockId: string;
  hasImage: boolean;
  allowReorder: boolean;
  sectionLocked?: boolean;
  freeDragHandle?: ReactNode;
  isFreeMode?: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onAi: () => void;
  onDelete: () => void;
  onReplaceImage: () => void;
  onBackground: () => void;
  onDeselect: () => void;
  onDragStart: (e: DragEvent) => void;
}) {
  const btn =
    'pointer-events-auto inline-flex h-7 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2';
  const runAction = (fn: () => void) => (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Duplicate/delete remounts DOM — must kill sticky free-drag listeners first.
    cancelAllFreeDrags();
    fn();
  };
  return (
    <div
      data-lp-floating-toolbar
      data-lp-toolbar-for={blockId}
      data-lp-toolbar-placement="safe"
      data-lp-free-mode={isFreeMode ? 'on' : 'off'}
      data-lp-section-locked={sectionLocked ? '1' : '0'}
      className="pointer-events-none absolute left-1/2 top-0 z-20 flex max-w-[calc(100%-0.5rem)] -translate-x-1/2 -translate-y-[calc(100%+6px)] flex-wrap items-center justify-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1 py-0.5 shadow-md max-[767px]:top-auto max-[767px]:bottom-0 max-[767px]:translate-y-[calc(100%+6px)]"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {freeDragHandle}
      {allowReorder ? (
        <>
          <button
            type="button"
            title="Di chuyển section (kéo)"
            data-lp-section-handle
            data-lp-section-drag-handle="1"
            draggable
            onDragStart={onDragStart}
            className={`${btn} cursor-grab touch-none active:cursor-grabbing`}
          >
            <span aria-hidden className="text-sm leading-none">
              ⠿
            </span>
            <span className="hidden sm:inline">Di chuyển</span>
          </button>
          <button type="button" title="Lên" className={btn} onClick={runAction(onMoveUp)}>
            ↑
          </button>
          <button type="button" title="Xuống" className={btn} onClick={runAction(onMoveDown)}>
            ↓
          </button>
        </>
      ) : null}
      <button type="button" title="Nhân bản" className={btn} onClick={runAction(onDuplicate)}>
        <CopyIcon />
        <span className="hidden sm:inline">Nhân bản</span>
      </button>
      <button
        type="button"
        title={sectionLocked ? 'Section đang khóa' : 'AI'}
        className={btn}
        disabled={sectionLocked}
        onClick={runAction(onAi)}
      >
        <WandIcon />
        <span className="hidden sm:inline">AI</span>
      </button>
      {hasImage ? (
        <button
          type="button"
          title={sectionLocked ? 'Section đang khóa' : 'Thay ảnh'}
          className={btn}
          disabled={sectionLocked}
          onClick={runAction(onReplaceImage)}
        >
          <ImageIcon />
          <span className="hidden sm:inline">Thay ảnh</span>
        </button>
      ) : null}
      <button
        type="button"
        title={sectionLocked ? 'Section đang khóa' : 'Chỉnh nền section'}
        className={btn}
        disabled={sectionLocked}
        onClick={runAction(onBackground)}
      >
        <span className="hidden sm:inline">Nền</span>
        <span className="sm:hidden" aria-hidden>
          ▦
        </span>
      </button>
      <button
        type="button"
        title={sectionLocked ? 'Section đang khóa — mở khóa trước khi xóa' : 'Xóa'}
        className={`${btn} text-red-600 hover:bg-red-50`}
        disabled={sectionLocked}
        onClick={runAction(onDelete)}
      >
        <TrashIcon />
        <span className="hidden sm:inline">Xóa</span>
      </button>
      <button
        type="button"
        title="Bỏ chọn"
        data-lp-deselect
        className={`${btn} text-zinc-500`}
        onClick={runAction(onDeselect)}
      >
        ✕
      </button>
    </div>
  );
}

function isLeadFormInteractiveTarget(t: HTMLElement | null): boolean {
  if (!t?.closest) return false;
  // Inputs / editable labels — keep for typing. Empty chrome / padding is free to drag.
  return Boolean(
    t.closest('[data-lp-inline-field],[data-lp-inline-editing="1"]') ||
    t.closest('input, textarea, select, button, a, label'),
  );
}

export function ElementChrome(props: ComponentProps<typeof ElementChromeContent>) {
  const slot = props.field ? nativeSlotForField(props.field) : String(props.element);
  return (
    <NativeSlotSource blockId={props.blockId} slot={slot}>
      <ElementChromeContent {...props} />
    </NativeSlotSource>
  );
}

function ElementChromeContent({
  blockId,
  element,
  handlers,
  kind,
  children,
  className = '',
  blockStyle,
  field,
}: {
  blockId: string;
  element: LandingPageCanvasElementKey;
  handlers?: LandingPageCanvasHandlers | null;
  kind: 'text' | 'image' | 'button' | 'box';
  children: ReactNode;
  className?: string;
  /** Publish path: element Custom CSS when handlers absent. */
  blockStyle?: Record<string, unknown> | null;
  /**
   * Disambiguates nested targets (e.g. card image vs card box).
   * Auto: kind=image + item:id → itemImage:id so image and box select separately.
   */
  field?: string;
}) {
  const selectField =
    field ||
    (kind === 'image' &&
    typeof element === 'string' &&
    element.startsWith('item:') &&
    !element.startsWith('item:trust-')
      ? itemImageField(element.slice(5))
      : undefined);
  const layoutField = selectField ? `__element:${selectField}` : `__element:${element}`;
  const selected = Boolean(
    handlers &&
    (handlers.isSelected?.({ blockId, element, field: selectField }) ??
      (handlers.selection?.blockId === blockId &&
        handlers.selection.element === element &&
        (handlers.selection.field || undefined) === (selectField || undefined))),
  );
  const isPrimary = Boolean(
    handlers &&
    (handlers.isPrimarySelected?.({ blockId, element, field: selectField }) ?? selected),
  );
  const multiSelected = (handlers?.selectedElementIds?.length || 0) > 1;
  const {
    freeDrag,
    freeEnabled,
    bindShellRef,
    shellStyle,
    consumePointerUpForDrag,
    showTransformChrome,
  } = useCanvasElementFreeDrag({
    blockId,
    field: layoutField,
    handlers,
    selected: Boolean(isPrimary && !multiSelected),
  });
  const isFormChrome = element === 'form';
  const canResize = kind === 'box' || kind === 'image';
  const elementClass = handlers?.getElementCustomClass?.(blockId, element) || '';
  const customCssStyle =
    handlers?.getElementCustomCssStyle?.(blockId, element) ??
    readElementCustomCssStyle(blockStyle, element);
  const pointerRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  if (!handlers) {
    return (
      <div
        data-lp-element-id={`${blockId}::${element}`}
        data-lp-element-kind={kind}
        data-lp-element-field={selectField || undefined}
        data-lp-free-child={shellStyle ? '1' : undefined}
        data-lp-free-mode={shellStyle ? 'offset' : undefined}
        style={{
          ...(shellStyle || {}),
          ...customCssStyle,
          ...(readCanvasElementLayer(blockStyle, blockId, layoutField) != null
            ? {
                position: 'relative',
                zIndex: readCanvasElementLayer(blockStyle, blockId, layoutField),
              }
            : {}),
        }}
        className={`${
          kind === 'button' || kind === 'text'
            ? 'inline-block max-w-full'
            : kind === 'box'
              ? element === 'countdown'
                ? 'relative flex max-w-full flex-col'
                : 'relative inline-flex max-w-full'
              : 'relative'
        } ${className}`}
      >
        {children}
      </div>
    );
  }

  const cursor =
    kind === 'text' ? 'cursor-text' : kind === 'button' ? 'cursor-pointer' : 'cursor-pointer';

  return (
    <div
      ref={bindShellRef}
      data-lp-element-id={`${blockId}::${element}`}
      data-lp-element-kind={kind}
      data-lp-element-field={selectField || undefined}
      data-lp-element-selected={selected ? '1' : '0'}
      data-lp-element-primary={isPrimary ? '1' : '0'}
      data-lp-free-child="1"
      data-lp-free-id={`${blockId}::${layoutField}`}
      data-lp-free-mode="offset"
      data-lp-bounding-box={isPrimary ? '1' : '0'}
      style={{ ...shellStyle, ...customCssStyle }}
      className={`${
        kind === 'button' || kind === 'text'
          ? 'inline-block max-w-full'
          : kind === 'box'
            ? element === 'countdown'
              ? 'relative flex max-w-full flex-col'
              : 'relative inline-flex max-w-full'
            : 'relative'
      } ${cursor} outline-offset-2 ${
        isPrimary
          ? 'z-[1] outline outline-2 outline-[#F97316]/85 data-[lp-free-dragging=1]:outline-dashed data-[lp-free-dragging=1]:outline-blue-700'
          : selected
            ? 'z-[1] outline outline-1 outline-dashed outline-[#F97316]/55'
            : '[@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-1 [@media(hover:hover)]:hover:outline-dashed [@media(hover:hover)]:hover:outline-[#F97316]/40'
      } ${className}${elementClass ? ` ${elementClass}` : ''}`}
      onPointerDown={(e) => {
        if (
          (e.target as HTMLElement | null)?.closest?.(
            '[data-lp-resize-handle],[data-lp-rotate-handle]',
          )
        ) {
          e.stopPropagation();
          return;
        }
        if (e.button !== 0) return;
        if (isFormChrome && isLeadFormInteractiveTarget(e.target as HTMLElement)) return;
        if (
          element === 'countdown' &&
          (e.target as HTMLElement | null)?.closest?.('[data-lp-countdown-unit]')
        ) {
          return;
        }
        e.stopPropagation();
        pointerRef.current = { x: e.clientX, y: e.clientY, moved: false };
        // Form Card, countdown cluster & images drag smoothly in-section once selected (single-select only).
        if (
          (isFormChrome || element === 'countdown' || kind === 'image') &&
          isPrimary &&
          !multiSelected &&
          freeEnabled
        ) {
          freeDrag.beginDrag(e, { force: true });
        }
      }}
      onPointerMove={(e) => {
        const p = pointerRef.current;
        if (!p) return;
        if (Math.abs(e.clientX - p.x) > TAP_MOVE_PX || Math.abs(e.clientY - p.y) > TAP_MOVE_PX) {
          p.moved = true;
        }
      }}
      onPointerUp={(e) => {
        if (isFormChrome && isLeadFormInteractiveTarget(e.target as HTMLElement)) return;
        if (
          document.documentElement.hasAttribute('data-lp-group-dragging') ||
          Date.now() - Number(document.documentElement.dataset.lpGroupDragEndedAt || '0') < 250
        ) {
          pointerRef.current = null;
          return;
        }
        if (consumePointerUpForDrag()) return;
        const p = pointerRef.current;
        pointerRef.current = null;
        if (!p || p.moved) return;
        e.preventDefault();
        e.stopPropagation();
        handlers.onSelect({ blockId, element, field: selectField }, { shiftKey: e.shiftKey });
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {canResize && showTransformChrome ? (
        <FreeTransformChrome
          visible={showTransformChrome}
          hideHandles={freeDrag.dragging}
          liveAngle={freeDrag.liveAngle}
          onResizePointerDown={(handle: FreeResizeHandle, e) => {
            e.stopPropagation();
            handlers.onSelect({ blockId, element, field: selectField });
            freeDrag.beginResize(handle, e);
          }}
          onRotatePointerDown={(e) => {
            e.stopPropagation();
            handlers.onSelect({ blockId, element, field: selectField });
            freeDrag.beginRotate(e);
          }}
        />
      ) : null}
      {children}
    </div>
  );
}

/**
 * Text box transform chrome — four corner handles, independent width/height.
 * Snapshot geometry at pointerdown; each frame = applyResizeHandle(start + delta).
 *
 * - Corner: independent axes; font follows the equivalent linear area scale.
 * - East/West: width only (text reflow), font unchanged.
 * - North/South: height only, font unchanged — can trim extra empty frame
 *   down to wrapped content, never clip glyphs.
 */
function isHeadingCornerHandle(handle: string): handle is 'nw' | 'ne' | 'sw' | 'se' {
  return handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se';
}

export const LP_TEXT_SCALE_FONT_MIN = 10;
export const LP_TEXT_SCALE_FONT_MAX = 96;

function clampTextScaleFont(n: number): number {
  return Math.min(LP_TEXT_SCALE_FONT_MAX, Math.max(LP_TEXT_SCALE_FONT_MIN, Math.round(n)));
}

function scaleLineHeightValue(
  base: number | string | undefined,
  scale: number,
): number | string | undefined {
  if (base == null) return undefined;
  if (typeof base === 'number') {
    // Unitless multipliers (e.g. 1.25) stay constant — font-size change preserves rhythm.
    if (base > 0 && base <= 4) return base;
    return Math.round(base * scale * 100) / 100;
  }
  const m = String(base)
    .trim()
    .match(/^([\d.]+)(px|rem|em)?$/i);
  if (!m) return base;
  const n = parseFloat(m[1]!);
  if (!Number.isFinite(n)) return base;
  const unit = (m[2] || '').toLowerCase();
  if (!unit) {
    if (n > 0 && n <= 4) return base; // unitless string
    return String(Math.round(n * scale * 100) / 100);
  }
  if (unit === 'px') return `${Math.round(n * scale)}px`;
  return `${Math.round(n * scale * 1000) / 1000}${unit}`;
}

function HeadingBoxResizeChrome({
  width,
  height,
  wrapRef,
  textRef,
  baseFontSize,
  baseLineHeight,
  onCommitBox,
  onResizingChange,
  onLiveTypography,
}: {
  width?: number;
  height?: number;
  freeOffset?: { x: number; y: number } | null;
  wrapRef: { current: HTMLElement | null };
  textRef: { current: HTMLElement | null };
  /** Starting font-size (px) for corner scale. */
  baseFontSize?: number;
  baseLineHeight?: number | string;
  onCommitBox: (next: {
    width: number;
    height: number;
    offsetX: number;
    offsetY: number;
    fontSize?: number;
    lineHeight?: number | string;
    letterSpacing?: string;
    scaleTypography: boolean;
  }) => void;
  /** Active for the duration of a drag gesture — lets the parent stop re-applying
   * committed width/height via React so it doesn't fight applyLiveBox's DOM writes. */
  onResizingChange?: (active: boolean, meta?: { scaleTypography?: boolean }) => void;
  /** Realtime typography for toolbar (no history). */
  onLiveTypography?: (next: { fontSize: number; lineHeight?: number | string }) => void;
}) {
  const sessionRef = useRef<{
    handle: FreeResizeHandle;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    originX: number;
    originY: number;
    canvasScale: number;
    maxW: number;
    maxH: number;
    minX: number;
    minY: number;
    right: number;
    bottom: number;
    baseLeft: number;
    baseTop: number;
    sectionEl: HTMLElement | null;
    originalWrapCss: string;
    originalTextCss: string;
    startFont: number;
    horizontalInsets: number;
    startLetterSpacing: number | null;
    startLineHeight: number | string | undefined;
    scaleTypography: boolean;
    raf: number;
    pendingX: number;
    pendingY: number;
    lastW: number;
    lastH: number;
    lastOX: number;
    lastOY: number;
    lastFont: number;
    lastLetterSpacing: string | undefined;
    lastLineHeight: number | string | undefined;
    captureEl: HTMLElement | null;
    pointerId: number;
    minContentH: number;
  } | null>(null);

  const applyLiveBox = (
    w: number,
    h: number,
    ox: number,
    oy: number,
    typography?: { fontSize: number; lineHeight?: number | string; letterSpacing?: string } | null,
  ) => {
    const el = wrapRef.current;
    const textEl = textRef.current;
    if (!el) return;
    el.style.boxSizing = 'border-box';
    el.style.setProperty('width', `${Math.max(80, w)}px`, 'important');
    el.style.setProperty('height', 'auto', 'important');
    el.style.minHeight = `${Math.max(28, h)}px`;
    el.style.maxHeight = 'none';
    el.style.minWidth = '0';
    el.style.setProperty('max-width', 'none', 'important');
    el.style.overflow = 'visible';
    el.style.display = 'inline-block';
    el.style.whiteSpace = 'normal';
    el.style.verticalAlign = 'top';
    el.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    el.setAttribute('data-lp-heading-width-live', String(w));
    el.setAttribute('data-lp-heading-height-live', String(h));
    el.setAttribute('data-lp-heading-height-locked', '1');
    el.style.setProperty('--lp-text-box-width', `${w}px`);
    el.style.setProperty('--lp-text-box-height', `${Math.max(28, h)}px`);
    if (textEl) {
      textEl.style.boxSizing = 'border-box';
      textEl.style.display = 'block';
      // Text fills the wrap so glyphs wrap inside the bounding box.
      textEl.style.setProperty('width', '100%', 'important');
      textEl.style.setProperty('max-width', '100%', 'important');
      textEl.style.setProperty('min-width', '0', 'important');
      textEl.style.height = 'auto';
      textEl.style.minHeight = '0';
      textEl.style.setProperty('white-space', 'normal', 'important');
      textEl.style.setProperty('overflow-wrap', 'anywhere', 'important');
      textEl.style.setProperty('word-break', 'break-word', 'important');
      textEl.style.overflow = 'visible';
      if (typography) {
        textEl.style.setProperty('font-size', `${typography.fontSize}px`, 'important');
        if (typography.lineHeight != null) {
          textEl.style.setProperty('line-height', String(typography.lineHeight), 'important');
        }
        if (typography.letterSpacing != null) {
          textEl.style.setProperty('letter-spacing', typography.letterSpacing, 'important');
        }
        el.setAttribute('data-lp-heading-font-live', String(typography.fontSize));
      }
    }
  };

  const measureTextHeight = (scale: number) => {
    const textEl = textRef.current;
    if (!textEl) return 28;
    const scaleSafe = scale > 0.05 ? scale : 1;
    return Math.max(28, Math.round(textEl.getBoundingClientRect().height / scaleSafe));
  };

  const applyMoveFrame = () => {
    const s = sessionRef.current;
    if (!s || !wrapRef.current) return;
    s.raf = 0;
    const scale = s.canvasScale > 0 ? s.canvasScale : 1;
    const dx = (s.pendingX - s.startX) / scale;
    const dy = (s.pendingY - s.startY) / scale;
    const previousFont = s.lastFont,
      previousLetterSpacing = s.lastLetterSpacing,
      previousLineHeight = s.lastLineHeight,
      previousScaleTypography = s.scaleTypography;
    const corner = isHeadingCornerHandle(s.handle);
    const sideEW = s.handle === 'e' || s.handle === 'w';
    const minH = corner ? 28 : Math.max(28, s.minContentH);
    const resized = applyResizeHandle({
      handle: s.handle,
      x: s.originX,
      y: s.originY,
      width: s.startW,
      height: s.startH,
      dx,
      dy,
      minW: 80,
      minH,
      maxW: s.maxW,
      maxH: s.maxH,
    });

    let nextW: number;
    let nextH: number;
    let nextX: number;
    let nextY: number;
    let typography: {
      fontSize: number;
      lineHeight?: number | string;
      letterSpacing?: string;
    } | null = null;

    if (corner) {
      // Geometry follows the pointer independently on each axis. Typography
      // follows the equivalent linear area scale; narrowing can therefore reflow
      // text rather than forcing the box back to its original aspect ratio.
      const contentWidth = Math.max(1, s.startW - s.horizontalInsets);
      const availableWidth = Math.floor(
        Math.min(
          s.maxW,
          s.handle.includes('w') ? s.originX + s.startW - s.minX : s.right - s.originX,
        ),
      );
      nextW = Math.max(80, Math.min(resized.width, availableWidth));
      nextH = resized.height;
      nextX = s.handle.includes('w') ? s.originX + s.startW - nextW : s.originX;
      nextY = s.handle.includes('n') ? s.originY + s.startH - nextH : s.originY;
      if (nextY < s.minY) {
        nextH = Math.max(minH, nextH - (s.minY - nextY));
        nextY = s.minY;
      }
      const sx = Math.max(1, nextW - s.horizontalInsets) / contentWidth;
      const sy = nextH / Math.max(1, s.startH);
      const fontSize = clampTextScaleFont(s.startFont * Math.sqrt(sx * sy));
      const scaleFinal = fontSize / Math.max(1, s.startFont);
      const lineHeight = scaleLineHeightValue(s.startLineHeight, scaleFinal);
      const letterSpacing =
        s.startLetterSpacing == null
          ? undefined
          : `${Math.round(s.startLetterSpacing * scaleFinal * 10000) / 10000}px`;
      typography = { fontSize, lineHeight, letterSpacing };
      s.scaleTypography = true;
      s.lastFont = fontSize;
      s.lastLetterSpacing = letterSpacing;
      s.lastLineHeight = lineHeight;
      onLiveTypography?.({ fontSize, lineHeight });
      window.dispatchEvent(
        new CustomEvent('lp-text-box-live-type', {
          detail: { fontSize, lineHeight },
        }),
      );
    } else if (sideEW) {
      nextW = resized.width;
      nextH = s.startH;
      nextX = resized.x;
      nextY = s.originY;
      s.scaleTypography = false;
      s.lastFont = s.startFont;
      s.lastLineHeight = s.startLineHeight;
    } else {
      // N/S: height only — trim extra empty frame or grow it; never scale font.
      nextW = s.startW;
      nextH = resized.height;
      nextX = s.originX;
      nextY = resized.y;
      s.scaleTypography = false;
      s.lastFont = s.startFont;
      s.lastLineHeight = s.startLineHeight;
    }

    if (nextX + nextW > s.right) {
      if (s.handle.includes('w')) nextX = s.right - nextW;
      else nextW = Math.max(80, s.right - nextX);
    }
    if (nextX < s.minX) {
      nextW -= s.minX - nextX;
      nextX = s.minX;
    }
    if (nextY < s.minY) {
      // Reaching the top of the parent must stop the grabbed edge, not move
      // the opposite edge. Keep the bottom anchored while clamping height.
      if (s.handle.includes('n')) nextH = Math.max(minH, nextH - (s.minY - nextY));
      nextY = s.minY;
    }
    const wrap = wrapRef.current,
      text = textRef.current;
    const beforeWrap = wrap.style.cssText,
      beforeText = text?.style.cssText;
    applyLiveBox(nextW, nextH, nextX, nextY, typography);
    const contentH = measureTextHeight(s.canvasScale);
    if (sideEW) {
      nextH = Math.max(28, contentH + 4);
      applyLiveBox(nextW, nextH, nextX, nextY, typography);
    }
    if (nextH < contentH) {
      if (s.handle.includes('n')) nextY -= contentH - nextH;
      if (nextY < s.minY) nextY = s.minY;
      nextH = contentH;
      applyLiveBox(nextW, nextH, nextX, nextY, typography);
    }
    // Inline boxes in a centred parent acquire a new natural left when their
    // width changes. Compensate that reflow so the grabbed edge stays anchored.
    let committedX = nextX,
      committedY = nextY;
    const surface = s.sectionEl?.getBoundingClientRect();
    if (surface) {
      const actual = wrap.getBoundingClientRect();
      committedX += (surface.left + (s.baseLeft + nextX) * scale - actual.left) / scale;
      committedY += (surface.top + (s.baseTop + nextY) * scale - actual.top) / scale;
      applyLiveBox(nextW, nextH, committedX, committedY, typography);
    }
    // A flow parent grows as min-height grows. Its pointerdown bottom is no
    // longer a valid lower boundary; fixed parents still report their old edge.
    const liveBottom = surface ? surface.height / scale - s.baseTop : s.bottom;
    if (
      wrap.closest('[data-lp-non-overlap="1"]') &&
      // Flow text can legitimately touch its next sibling (e.g. Agency's
      // headline/subheadline have zero margin). A positive collision gap
      // rejects every resize in that layout, even while shrinking. Require
      // actual overlap, allowing half a screen pixel for fractional zoom.
      (collisionNodes(wrap).some((n) => intersects(elementRect(wrap), elementRect(n), -0.5)) ||
        nextX < s.minX - 1 ||
        nextY < s.minY - 1 ||
        nextX + nextW > s.right + 1 ||
        nextY + nextH > liveBottom + 1)
    ) {
      wrap.style.cssText = beforeWrap;
      if (text && beforeText !== undefined) text.style.cssText = beforeText;
      s.lastFont = previousFont;
      s.lastLetterSpacing = previousLetterSpacing;
      s.lastLineHeight = previousLineHeight;
      s.scaleTypography = previousScaleTypography;
      return;
    }
    s.lastW = nextW;
    s.lastH = nextH;
    s.lastOX = committedX;
    s.lastOY = committedY;
  };

  const scheduleMove = (clientX: number, clientY: number) => {
    const s = sessionRef.current;
    if (!s) return;
    s.pendingX = clientX;
    s.pendingY = clientY;
    if (s.raf) return;
    s.raf = requestAnimationFrame(applyMoveFrame);
  };

  const onHandleDown = (handle: FreeResizeHandle) => (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const captureEl = e.currentTarget as HTMLElement;
    try {
      captureEl.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const wrap = wrapRef.current;
    const textEl = textRef.current;
    if (!wrap) return;
    const scale = readCanvasPointerScale(wrap);
    const rect = wrap.getBoundingClientRect();
    const textRect = textEl?.getBoundingClientRect();
    const scaleSafe = scale > 0.05 ? scale : 1;
    const startW = Math.max(80, rect.width / scaleSafe);
    const paintedH = Math.max(28, Math.round((textRect?.height || 0) / scaleSafe));
    const startH = Math.max(28, Math.round(rect.height / scaleSafe));
    const matrix = new DOMMatrixReadOnly(getComputedStyle(wrap).transform);
    const originX = matrix.m41,
      originY = matrix.m42;
    const sectionEl =
      wrap.closest<HTMLElement>('[data-lp-item-id]') ||
      wrap.closest<HTMLElement>('[data-lp-col-config="1"]') ||
      wrap.closest<HTMLElement>('[data-lp-section-chrome="1"]') ||
      wrap.closest<HTMLElement>('[data-lp-block-slot]') ||
      wrap.closest<HTMLElement>('[data-lp-canvas-root]');
    const sectionRect = sectionEl?.getBoundingClientRect();
    const baseLeft = sectionRect ? (rect.left - sectionRect.left) / scaleSafe - originX : 0;
    const baseTop = sectionRect ? (rect.top - sectionRect.top) / scaleSafe - originY : 0;
    const minX = -baseLeft,
      minY = -baseTop;
    const right = sectionRect ? sectionRect.width / scaleSafe - baseLeft : 1200;
    const bottom = sectionRect ? sectionRect.height / scaleSafe - baseTop : 2400;
    const maxW = Math.max(80, right - minX),
      // Flow text must be able to increase its parent's natural height. The
      // live boundary/collision check still protects fixed-position parents.
      maxH = getComputedStyle(wrap).position === 'absolute' ? Math.max(28, bottom - minY) : 2400;

    const computedText = textEl ? getComputedStyle(textEl) : null;
    const computedWrap = getComputedStyle(wrap);
    const horizontalInsets = [
      'paddingLeft',
      'paddingRight',
      'borderLeftWidth',
      'borderRightWidth',
    ].reduce(
      (sum, key) =>
        sum + (parseFloat(computedWrap[key as keyof CSSStyleDeclaration] as string) || 0),
      0,
    );
    const spacingPx = parseFloat(computedText?.letterSpacing || '');
    const startLetterSpacing = Number.isFinite(spacingPx) ? spacingPx : null;
    let startFont = parseFloat(computedText?.fontSize || '') || baseFontSize || 16;
    if (!startFont) startFont = 16;
    const startLineHeight =
      (textEl
        ? (() => {
            const cs = getComputedStyle(textEl);
            const lh = cs.lineHeight;
            if (!lh || lh === 'normal') return undefined;
            const px = parseFloat(lh);
            const fs = parseFloat(cs.fontSize) || startFont;
            if (Number.isFinite(px) && fs > 0) {
              const ratio = px / fs;
              // Prefer unitless ratio when close to typical leading.
              if (ratio >= 0.8 && ratio <= 3.5) return Math.round(ratio * 10000) / 10000;
              return `${Math.round(px)}px`;
            }
            return undefined;
          })()
        : undefined) ?? baseLineHeight;

    sessionRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startW,
      startH,
      originX,
      originY,
      canvasScale: scale,
      maxW,
      maxH,
      minX,
      minY,
      right,
      bottom,
      baseLeft,
      baseTop,
      sectionEl,
      originalWrapCss: wrap.style.cssText,
      originalTextCss: textEl?.style.cssText || '',
      startFont,
      horizontalInsets,
      startLetterSpacing,
      startLineHeight,
      scaleTypography: isHeadingCornerHandle(handle),
      raf: 0,
      pendingX: e.clientX,
      pendingY: e.clientY,
      lastW: startW,
      lastH: startH,
      lastOX: originX,
      lastOY: originY,
      lastFont: startFont,
      lastLetterSpacing: undefined,
      lastLineHeight: startLineHeight,
      captureEl,
      pointerId: e.pointerId,
      minContentH: paintedH,
    };
    wrap.setAttribute('data-lp-heading-resizing', '1');
    document.documentElement.setAttribute('data-lp-heading-box-resizing', '1');
    onResizingChange?.(true, { scaleTypography: isHeadingCornerHandle(handle) });
    applyLiveBox(
      startW,
      startH,
      originX,
      originY,
      isHeadingCornerHandle(handle) ? { fontSize: startFont, lineHeight: startLineHeight } : null,
    );

    const pointerId = e.pointerId;
    let ended = false;
    const finish = (ev?: globalThis.PointerEvent, commit = true) => {
      if (ended) return;
      ended = true;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('lostpointercapture', onLostCapture, true);
      const s = sessionRef.current;
      if (s?.raf) cancelAnimationFrame(s.raf);
      if (s && commit && ev) {
        s.pendingX = ev.clientX;
        s.pendingY = ev.clientY;
        applyMoveFrame();
      }
      try {
        s?.captureEl?.releasePointerCapture(pointerId);
      } catch {
        /* ignore */
      }
      sessionRef.current = null;
      const el = wrapRef.current;
      document.documentElement.removeAttribute('data-lp-heading-box-resizing');
      document.body.style.cursor = '';
      window.dispatchEvent(new CustomEvent('lp-heading-box-resize-end'));
      onResizingChange?.(false);
      if (!el || !s) return;
      el.removeAttribute('data-lp-heading-resizing');
      el.removeAttribute('data-lp-heading-width-live');
      el.removeAttribute('data-lp-heading-height-live');
      el.removeAttribute('data-lp-heading-font-live');
      // Drop live imperative sizing so React + CSS variables own geometry after commit.
      el.style.minWidth = '';
      el.style.removeProperty('width');
      el.style.removeProperty('max-width');
      el.style.height = '';
      el.style.minHeight = '';
      const liveText = textRef.current;
      if (liveText) {
        // JSX already declared these values before the gesture. Removing them
        // would leave React with no prop diff to restore them, letting theme
        // max-width (e.g. Agency's 760px) shrink the text inside a wider frame.
        liveText.style.setProperty('width', '100%');
        liveText.style.setProperty('max-width', '100%');
        if (s.scaleTypography) {
          liveText.style.removeProperty('font-size');
          liveText.style.removeProperty('line-height');
          liveText.style.removeProperty('letter-spacing');
        }
      }
      if (!commit) {
        el.style.cssText = s.originalWrapCss;
        if (liveText) liveText.style.cssText = s.originalTextCss;
        return;
      }
      onCommitBox({
        width: s.lastW,
        height: s.lastH,
        offsetX: s.lastOX,
        offsetY: s.lastOY,
        fontSize: s.scaleTypography ? s.lastFont : undefined,
        lineHeight: s.scaleTypography ? s.lastLineHeight : undefined,
        letterSpacing: s.scaleTypography ? s.lastLetterSpacing : undefined,
        scaleTypography: s.scaleTypography,
      });
    };
    const onMove = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      // Missed pointerup (remount / capture loss) — unstick the cursor.
      if (ev.pointerType === 'mouse' && ev.buttons === 0) {
        finish(ev, true);
        return;
      }
      if (!sessionRef.current) return;
      ev.preventDefault();
      scheduleMove(ev.clientX, ev.clientY);
    };
    const onUp = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      finish(ev, true);
    };
    const onCancel = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      finish(ev, false);
    };
    const onBlur = () => finish(undefined, false);
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        finish(undefined, false);
      }
    };
    const onLostCapture = (ev: Event) => {
      const pe = ev as globalThis.PointerEvent;
      if (pe.pointerId != null && pe.pointerId !== pointerId) return;
      if (ended) return;
      finish(pe, true);
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('lostpointercapture', onLostCapture, true);
  };

  const handleCls =
    'pointer-events-auto absolute z-[80] h-2.5 w-2.5 touch-none rounded-[2px] border-2 border-[#F97316] bg-white shadow-sm [@media(pointer:coarse)]:h-5 [@media(pointer:coarse)]:w-5';

  const handles: FreeResizeHandle[] = ['nw', 'ne', 'se', 'sw'];

  return (
    <div
      data-lp-heading-width-chrome="1"
      data-lp-heading-box-chrome="1"
      data-lp-heading-handles="sm"
      data-lp-heading-corner-resizes-box="1"
      data-lp-heading-corner-scales-type="1"
      data-lp-heading-4-handles="1"
      data-lp-transform-chrome="1"
      className="pointer-events-none absolute inset-0 z-[40] overflow-visible"
      aria-hidden
    >
      {handles.map((handle) => {
        const pos: CSSProperties = {};
        if (handle.includes('n')) pos.top = 0;
        if (handle.includes('s')) pos.bottom = 0;
        if (handle.includes('w')) pos.left = 0;
        if (handle.includes('e')) pos.right = 0;
        if (handle === 'n' || handle === 's') {
          pos.left = '50%';
          pos.transform = 'translate(-50%, ' + (handle === 'n' ? '-50%' : '50%') + ')';
        } else if (handle === 'e' || handle === 'w') {
          pos.top = '50%';
          pos.transform = 'translate(' + (handle === 'w' ? '-50%' : '50%') + ', -50%)';
        } else {
          const tx = handle.includes('w') ? '-50%' : '50%';
          const ty = handle.includes('n') ? '-50%' : '50%';
          pos.transform = `translate(${tx}, ${ty})`;
        }
        const title = isHeadingCornerHandle(handle)
          ? 'Phóng to / thu nhỏ chữ'
          : handle === 'e' || handle === 'w'
            ? 'Đổi chiều rộng (chữ xuống dòng)'
            : 'Đổi chiều cao khung';
        return (
          <button
            key={handle}
            type="button"
            data-lp-resize-handle={handle}
            data-lp-heading-width-handle={handle === 'e' || handle === 'w' ? handle : undefined}
            data-lp-heading-corner-handle={isHeadingCornerHandle(handle) ? handle : undefined}
            title={title}
            className={handleCls}
            style={{ ...pos, cursor: resizeHandleCursor(handle) }}
            onPointerDown={onHandleDown(handle)}
          />
        );
      })}
    </div>
  );
}

export function InlineEditable(props: ComponentProps<typeof InlineEditableContent>) {
  const slot = nativeSlotForField(props.field);
  return (
    <NativeSlotSource blockId={props.blockId} slot={slot}>
      <InlineEditableContent {...props} />
    </NativeSlotSource>
  );
}

function InlineEditableContent({
  as: Tag = 'div',
  href,
  blockId,
  field,
  value,
  handlers,
  className,
  style,
  multiline = false,
  textRole = 'paragraph',
  fillParent = false,
  blockStyle,
}: {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'div' | 'span' | 'a';
  /** Whole-button links own their label's free layout; navigation is disabled while editing. */
  href?: string;
  blockId: string;
  /** Top-level or nested path keys (itemTitle:id, planName:id, fieldLabel:id, …). */
  field: string;
  value: string;
  handlers?: LandingPageCanvasHandlers | null;
  /** Block.style for publish path (when handlers absent). */
  blockStyle?: Record<string, unknown> | null;
  className?: string;
  style?: CSSProperties;
  multiline?: boolean;
  /** Semantic role for gates / a11y. */
  textRole?:
    | 'heading'
    | 'paragraph'
    | 'button'
    | 'card-title'
    | 'card-description'
    | 'faq'
    | 'cta'
    | 'pricing'
    | 'testimonial'
    | 'form-label';
  /** Stretch wrap to parent — needed for free-resize button chrome. */
  fillParent?: boolean;
}) {
  const element = elementKeyForField(field);
  const ref = useRef<HTMLElement | null>(null);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  editingRef.current = editing;
  // While a HeadingBoxResizeChrome drag is live, applyLiveBox owns wrap.style
  // directly — suppress the declarative width/height/overflow below so an
  // incidental re-render (autosave tick, selection change, anything) doesn't
  // reapply the stale pre-drag committed size and undo the live shrink/grow.
  const [boxResizing, setBoxResizing] = useState(false);
  /** Corner-scale only — suppress React fontSize so live DOM typography wins. */
  const [boxScaleTypography, setBoxScaleTypography] = useState(false);
  const draftRef = useRef(value || '');
  const pointerRef = useRef<{ x: number; y: number; moved: boolean; t: number } | null>(null);
  const pendingCaretRef = useRef<{ x: number; y: number } | null>(null);
  const wrapNodeRef = useRef<HTMLSpanElement | null>(null);
  const sel = handlers?.selection;
  const nestedTextField =
    /^(?:itemTitle|itemDesc|itemQuestion|itemAnswer|itemQuote|itemAuthor|planName|planPrice|planCta|fieldLabel):/.test(
      field,
    );
  const selected = Boolean(
    handlers?.isSelected?.({ blockId, element, field }) ??
    (sel?.blockId === blockId &&
      (sel?.field === field || (!sel?.field && sel.element === element && !nestedTextField))),
  );
  const isPrimary = Boolean(handlers?.isPrimarySelected?.({ blockId, element, field }) ?? selected);
  const hidden = Boolean(handlers?.isTextElementHidden?.(blockId, field));
  const locked = Boolean(handlers?.isTextElementLocked?.(blockId, field));
  const publicMeta = useLpPublicRenderMeta();
  const styleKey = styleKeyForInlineField(blockId, field);
  const textStyle =
    handlers?.getTextStyle?.(blockId, field) ?? publicMeta?.inlineTextStyles[styleKey];
  const customCssStyle =
    handlers?.getElementCustomCssStyle?.(blockId, element) ??
    readElementCustomCssStyle(blockStyle, element);
  const [editBorderColor, setEditBorderColor] = useState('#000000');
  // Read after DOM styles apply, including inherited theme and nested card backgrounds.
  // Recheck while editing so design changes keep the border visible before paint.
  useLayoutEffect(() => {
    if (editing && ref.current) {
      setEditBorderColor(resolveEditBorderColor(ref.current));
    }
  });
  const isHeadingField = textRole === 'heading' || field === 'headline';
  /** Text/content boxes (not buttons/labels) get 8-handle resize chrome when selected. */
  const isTextBoxResizable = !fillParent && textRole !== 'button' && textRole !== 'form-label';
  const boxWidthEarly =
    typeof textStyle?.width === 'number' && textStyle.width > 0 ? textStyle.width : undefined;

  const mergeFieldStyle = (extra?: CSSProperties): CSSProperties => {
    // Theme/base → custom CSS → toolbar textStyle (toolbar color must win).
    const fromToolbar =
      mergeTextStyle(undefined, textStyle, {
        widthOnWrapOnly: isTextBoxResizable && Boolean(boxWidthEarly),
      }) || {};
    const merged: CSSProperties = {
      ...(style || {}),
      ...customCssStyle,
      ...fromToolbar,
      // A saved box owns the width; its text fills that box in public/preview
      // too, where the editor-only sizing extras below are not rendered.
      ...(isTextBoxResizable && boxWidthEarly
        ? { display: 'block', width: '100%', maxWidth: '100%', minWidth: 0 }
        : null),
      ...(extra || {}),
      // Builder only: block sticky blue ::selection when not editing.
      ...(handlers && !editing
        ? ({ userSelect: 'none', WebkitUserSelect: 'none' } as CSSProperties)
        : undefined),
    };
    // Wrapped canvas headings: override theme leading-tight so lines never overlap.
    if (isHeadingField && (boxWidthEarly || merged.fontSize)) {
      if (textStyle?.lineHeight == null) merged.lineHeight = 1.25;
    }
    // During corner scale, live DOM owns fontSize/lineHeight — don't let React
    // re-apply the pre-drag committed size and cancel the realtime scale.
    // Side (E/W/N/S) resize keeps React typography so reflow doesn't drop font-size.
    if (boxScaleTypography) {
      delete merged.fontSize;
      delete merged.lineHeight;
      delete merged.letterSpacing;
    }
    return merged;
  };
  const elementFreeDrag = useCanvasElementFreeDrag({
    blockId,
    field,
    handlers,
    selected: Boolean(isPrimary),
    // Keep the Move handle available; body handlers preserve the caret while editing.
    paused: locked,
    contentHug: isTextBoxResizable,
  });
  const bindWrapRef = (node: HTMLSpanElement | null) => {
    elementFreeDrag.bindShellRef(node);
    wrapNodeRef.current = node;
    if (isTextBoxResizable && node && !boxResizing) {
      const heightLocked =
        node.getAttribute('data-lp-heading-height-locked') === '1' ||
        node.hasAttribute('data-lp-heading-height-live');
      if (!heightLocked) {
        // Imperative leftover height from free-drag must not outlive React paint.
        if (node.style.height && node.style.height !== 'auto') node.style.height = 'auto';
        if (node.style.minHeight && node.style.minHeight !== '0px') node.style.minHeight = '0';
      }
    }
  };

  // Clear sticky browser selection when leaving edit / deselected.
  useEffect(() => {
    if (!editing) clearBrowserTextSelection();
  }, [editing, selected]);

  // Seed / sync plain text via DOM only — never React-clear children while editing
  // (React conditional children previously wiped content on double-click).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (editingRef.current) return;
    const next = value || '';
    draftRef.current = next;
    if ((el.innerText || '') !== next) {
      el.textContent = next;
    }
    // Undo can restore the same prop value as the last committed render while
    // a transition still holds the live edit. Leaving edit mode must reseed DOM
    // even when that prop did not change; keep the caret untouched while editing.
  }, [value, editing]);

  // Changing H1–H6 remounts the semantic tag — reseed DOM from draft/value so text is never lost.
  const headingLevelKey = textStyle?.headingLevel ?? 0;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const next = (draftRef.current || value || '').replace(/\u00a0/g, ' ');
    if ((el.innerText || '').replace(/\u00a0/g, ' ') !== next) {
      el.textContent = next;
    }
    if (editingRef.current) {
      try {
        el.focus({ preventScroll: true });
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {
        /* ignore */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when semantic tag remounts
  }, [headingLevelKey]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    // Restore if DOM was emptied by a prior render race — only when entering edit mode.
    // Do NOT depend on `value`: live typing updates value via onFieldLive and must not
    // re-focus / move caret (that felt like save hang + fought the cursor).
    const current = (el.innerText || '').replace(/\u00a0/g, ' ');
    const fallback = draftRef.current || value || '';
    if (!current && fallback) {
      el.textContent = fallback;
    }
    el.focus({ preventScroll: true });
    const caret = pendingCaretRef.current;
    pendingCaretRef.current = null;
    if (caret && placeCaretAtPoint(el, caret.x, caret.y)) {
      return;
    }
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false); // caret at end — do not select-all (avoids wipe on first key)
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally only on edit enter
  }, [editing]);

  if (!handlers) {
    const Comp = Tag;
    const freeStyle = elementFreeDrag.shellStyle;
    const boxCss = textBoxChromeCss(textStyle?.box);
    const hideAttrs = textBoxHideAttrs(textStyle?.box);
    const node = (
      <Comp
        href={Tag === 'a' ? href : undefined}
        className={className}
        style={mergeFieldStyle()}
        data-lp-element-id={`${blockId}::${element}`}
        data-lp-element-kind="text"
        data-lp-field-anchor={field}
        data-lp-inline-field={
          publicMeta?.rendererVersion === AGENCY_PORTFOLIO_RENDERER_VERSION ? field : undefined
        }
      >
        {value}
      </Comp>
    );
    const pubWidth =
      typeof textStyle?.width === 'number' && textStyle.width > 0 ? textStyle.width : undefined;
    const pubHeight =
      typeof textStyle?.height === 'number' && textStyle.height > 0 ? textStyle.height : undefined;
    if (
      !freeStyle &&
      !textBoxChromeActive(textStyle?.box) &&
      !pubWidth &&
      !pubHeight &&
      readCanvasElementLayer(blockStyle, blockId, field) == null
    )
      return node;
    return (
      <span
        data-lp-text-box="1"
        data-lp-text-hug="1"
        data-lp-size-accepted={acceptsTextSize(blockStyle, field) ? '1' : undefined}
        data-lp-heading-resize={isTextBoxResizable ? '1' : undefined}
        data-lp-heading-width-locked={pubWidth ? '1' : undefined}
        data-lp-heading-height-locked={pubHeight ? '1' : undefined}
        data-lp-free-child={freeStyle ? '1' : undefined}
        data-lp-free-mode={freeStyle ? 'offset' : undefined}
        data-lp-free-id={freeStyle ? `${blockId}::${field}` : undefined}
        style={{
          ...freeStyle,
          ...(readCanvasElementLayer(blockStyle, blockId, field) != null
            ? ({
                position: 'relative',
                zIndex: readCanvasElementLayer(blockStyle, blockId, field),
              } as CSSProperties)
            : {}),
          ...(boxCss as CSSProperties),
          ...(pubWidth
            ? ({
                ['--lp-text-box-width' as string]: `${pubWidth}px`,
                width: `${pubWidth}px`,
                maxWidth: '100%',
                boxSizing: 'border-box',
              } as CSSProperties)
            : null),
          ...(pubHeight
            ? ({ ['--lp-text-box-height' as string]: `${pubHeight}px` } as CSSProperties)
            : null),
        }}
        className={fillParent ? 'block w-full' : 'inline-block max-w-full align-top'}
        {...hideAttrs}
      >
        {node}
      </span>
    );
  }

  const stop = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
  };

  const startEdit = (opts?: { clientX?: number; clientY?: number }) => {
    if (locked) return;
    if (
      typeof opts?.clientX === 'number' &&
      typeof opts?.clientY === 'number' &&
      Number.isFinite(opts.clientX) &&
      Number.isFinite(opts.clientY)
    ) {
      pendingCaretRef.current = { x: opts.clientX, y: opts.clientY };
    } else {
      pendingCaretRef.current = null;
    }
    handlers.onSelect({ blockId, element, field });
    const el = ref.current;
    const keep = (el?.innerText || value || draftRef.current || '').replace(/\u00a0/g, ' ');
    draftRef.current = keep;
    if (el) el.textContent = keep;
    setEditing(true);
  };

  const commit = () => {
    if (!ref.current) return;
    let text = (ref.current.innerText ?? '').replace(/\u00a0/g, ' ');
    if (ref.current.childElementCount > 0) {
      ref.current.textContent = text;
      text = (ref.current.innerText ?? '').replace(/\u00a0/g, ' ');
    }
    draftRef.current = text;
    setEditing(false);
    clearBrowserTextSelection();
    handlers.onFieldCommit(blockId, field, text);
  };

  const cancel = () => {
    const restore = value || '';
    if (ref.current) ref.current.textContent = restore;
    draftRef.current = restore;
    setEditing(false);
    clearBrowserTextSelection();
    handlers.onDeselect();
  };

  const textCursor = 'cursor-text';

  const keepEmptyChrome = Boolean(editing || selected || isPrimary);
  const isTextEmpty = !(value || '').trim();
  const emptyChromeStyle: CSSProperties | undefined =
    keepEmptyChrome && isTextEmpty
      ? {
          minWidth: '2ch',
          minHeight: '1.25em',
          display: isTextBoxResizable ? 'block' : 'inline-block',
          boxSizing: 'border-box',
          verticalAlign: 'top',
        }
      : undefined;

  const headingLevel = textStyle?.headingLevel;
  const allowHeadingTag = textRole !== 'button' && textRole !== 'form-label' && textRole !== 'cta';
  const ResolvedTag =
    allowHeadingTag && headingLevel && headingLevel >= 1 && headingLevel <= 6
      ? (`h${headingLevel}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6')
      : Tag;
  const viewport = handlers.viewport || 'desktop';
  const multiSelected = (handlers.selectedElementIds?.length || 0) > 1;
  // Four corner handles for content text; edge centres belong to insert +.
  // Hidden during multi-select so edge handles don't steal group drag gestures.
  const showTextBoxResize =
    Boolean(handlers) && isTextBoxResizable && isPrimary && !multiSelected && !locked && !editing;
  const textShellStyle = elementFreeDrag.shellStyle;
  const boxWidth =
    typeof textStyle?.width === 'number' && textStyle.width > 0 ? textStyle.width : undefined;
  const boxHeight =
    typeof textStyle?.height === 'number' && textStyle.height > 0 ? textStyle.height : undefined;

  const textBoxChromeOutline =
    isTextBoxResizable && !editing
      ? isPrimary
        ? 'outline outline-2 outline-offset-2 outline-[#F97316]/85 data-[lp-free-dragging=1]:outline-dashed data-[lp-free-dragging=1]:outline-blue-700'
        : selected
          ? 'outline outline-1 outline-offset-2 outline-dashed outline-[#F97316]/55'
          : '[@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-1 [@media(hover:hover)]:hover:outline-dashed [@media(hover:hover)]:hover:outline-[#F97316]/40'
      : '';

  // Builder hug: move mt/max-w off the text node onto the wrap so the selection
  // frame measures glyphs only (spacing stays between elements via wrap margin).
  const spaced =
    handlers && isTextBoxResizable
      ? liftTextSpacingFromClassName(className)
      : { textClassName: className || '', wrapClassName: '' };
  const textNodeClassName = spaced.textClassName;
  const wrapSpacingClassName = spaced.wrapClassName;

  const isBlockTag =
    Tag === 'h1' ||
    Tag === 'h2' ||
    Tag === 'h3' ||
    Tag === 'h4' ||
    Tag === 'h5' ||
    Tag === 'h6' ||
    Tag === 'p' ||
    Tag === 'div';

  const selectTextBox = (shiftKey?: boolean) => {
    handlers.onSelect({ blockId, element, field }, { shiftKey: Boolean(shiftKey) });
    clearBrowserTextSelection();
  };
  const isSpaciousNewTextBox = blockStyle?.lpNewTextBox === '1' && textRole === 'paragraph';

  return (
    <span
      ref={bindWrapRef}
      className={
        (fillParent
          ? 'relative flex h-full w-full min-w-0'
          : isBlockTag
            ? 'relative block'
            : 'relative inline-block align-top') +
        (wrapSpacingClassName ? ` ${wrapSpacingClassName}` : '') +
        (textBoxChromeOutline ? ` ${textBoxChromeOutline}` : '') +
        (isPrimary && handlers ? ' z-[8] overflow-visible' : '')
      }
      data-lp-inline-wrap={textRole}
      data-lp-block-wrap={isBlockTag ? '1' : undefined}
      data-lp-inline-empty={!(value || '').trim() && keepEmptyChrome ? '1' : undefined}
      data-lp-heading-resize={isTextBoxResizable ? '1' : undefined}
      data-lp-heading-auto-height={isTextBoxResizable && !boxHeight ? '1' : undefined}
      data-lp-text-hug="1"
      data-lp-size-accepted={acceptsTextSize(blockStyle, field) ? '1' : undefined}
      data-lp-heading-width-locked={boxWidth ? '1' : undefined}
      data-lp-heading-height-locked={boxHeight ? '1' : undefined}
      data-lp-fill-parent={fillParent ? '1' : undefined}
      data-lp-button-hit={fillParent && textRole === 'button' ? '1' : undefined}
      data-lp-cta-body={element === 'cta' || textRole === 'button' ? '1' : undefined}
      data-lp-free-child="1"
      data-lp-free-id={`${blockId}::${field}`}
      data-lp-free-mode="offset"
      data-lp-element-selected={selected ? '1' : '0'}
      data-lp-element-primary={isPrimary ? '1' : '0'}
      data-lp-bounding-box={isPrimary && !editing ? '1' : '0'}
      data-lp-text-hidden={hidden ? '1' : undefined}
      data-lp-text-locked={locked ? '1' : undefined}
      {...textBoxHideAttrs(textStyle?.box)}
      style={{
        ...textShellStyle,
        ...(hidden ? { display: 'none' } : undefined),
        ...(keepEmptyChrome && isTextEmpty ? { minWidth: '2ch', minHeight: '1.25em' } : undefined),
        // Locked width lives on the WRAP; the text node is width:100% so glyphs
        // wrap inside the orange frame instead of spilling past it.
        // While resizing, skip committed CSS vars — applyLiveBox owns them live.
        ...(boxResizing
          ? null
          : {
              ...(boxWidth
                ? ({
                    ['--lp-text-box-width' as string]:
                      viewport === 'desktop' ? `${boxWidth}px` : `min(100%, ${boxWidth}px)`,
                  } as CSSProperties)
                : null),
              ...(boxHeight
                ? ({ ['--lp-text-box-height' as string]: `${boxHeight}px` } as CSSProperties)
                : null),
              width: isTextBoxResizable
                ? boxWidth
                  ? `${boxWidth}px`
                  : isSpaciousNewTextBox
                    ? '100%'
                    : 'max-content'
                : isSpaciousNewTextBox
                  ? '100%'
                  : undefined,
              maxWidth: isTextBoxResizable ? (boxWidth ? 'none' : '100%') : undefined,
              height: 'auto',
              minHeight: boxHeight || (isSpaciousNewTextBox ? 188 : 0),
              ...(isSpaciousNewTextBox && !boxHeight ? { padding: '12px 14px 56px' } : null),
              maxHeight: 'none',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'visible',
              display:
                isTextBoxResizable || boxWidth
                  ? isBlockTag
                    ? 'block'
                    : 'inline-block'
                  : undefined,
              whiteSpace: 'normal',
              verticalAlign: isBlockTag ? undefined : 'top',
              flex: isTextBoxResizable ? '0 0 auto' : undefined,
            }),
        ...(textBoxChromeCss(textStyle?.box) as CSSProperties),
      }}
      onPointerDown={(e) => {
        if (
          (e.target as HTMLElement | null)?.closest?.(
            '[data-lp-resize-handle],[data-lp-heading-width-handle],[data-lp-heading-corner-handle],[data-lp-inline-field]',
          )
        ) {
          return;
        }
        if (editing) return;
        if (e.button !== 0) return;
        pointerRef.current = { x: e.clientX, y: e.clientY, moved: false, t: Date.now() };
      }}
      onPointerMove={(e) => {
        const p = pointerRef.current;
        if (!p || editing) return;
        if (Math.abs(e.clientX - p.x) > TAP_MOVE_PX || Math.abs(e.clientY - p.y) > TAP_MOVE_PX) {
          p.moved = true;
        }
      }}
      onPointerUp={(e) => {
        if (editing) return;
        if (
          document.documentElement.hasAttribute('data-lp-group-dragging') ||
          Date.now() - Number(document.documentElement.dataset.lpGroupDragEndedAt || '0') < 250
        ) {
          pointerRef.current = null;
          return;
        }
        if (
          (e.target as HTMLElement | null)?.closest?.(
            '[data-lp-resize-handle],[data-lp-heading-width-handle],[data-lp-heading-corner-handle],[data-lp-inline-field]',
          )
        ) {
          return;
        }
        if (elementFreeDrag.consumePointerUpForDrag()) return;
        const p = pointerRef.current;
        pointerRef.current = null;
        if (!p || p.moved) return;
        stop(e);
        selectTextBox(e.shiftKey);
      }}
      onClick={(e) => {
        stop(e);
      }}
      onDoubleClick={(e) => {
        if (
          (e.target as HTMLElement | null)?.closest?.(
            '[data-lp-resize-handle],[data-lp-heading-width-handle],[data-lp-heading-corner-handle],[data-lp-inline-field]',
          )
        ) {
          return;
        }
        e.preventDefault();
        stop(e);
        if (!editing && !locked) startEdit({ clientX: e.clientX, clientY: e.clientY });
      }}
    >
      {showTextBoxResize ? (
        <HeadingBoxResizeChrome
          width={boxWidth}
          height={boxHeight}
          baseFontSize={
            typeof textStyle?.fontSize === 'number' && textStyle.fontSize > 0
              ? textStyle.fontSize
              : undefined
          }
          baseLineHeight={textStyle?.lineHeight}
          freeOffset={
            elementFreeDrag.layout
              ? { x: elementFreeDrag.layout.x, y: elementFreeDrag.layout.y }
              : { x: 0, y: 0 }
          }
          wrapRef={wrapNodeRef}
          textRef={ref}
          onResizingChange={(active, meta) => {
            setBoxResizing(active);
            setBoxScaleTypography(active ? Boolean(meta?.scaleTypography) : false);
          }}
          onCommitBox={(next) => {
            const freeLayout = {
              x: next.offsetX,
              y: next.offsetY,
              width: next.width,
            };
            if (handlers.onTextBoxResizeCommit) {
              handlers.onTextBoxResizeCommit(blockId, field, {
                width: next.width,
                height: next.height,
                fontSize: next.fontSize,
                lineHeight: next.lineHeight,
                letterSpacing: next.letterSpacing,
                scaleTypography: next.scaleTypography,
                freeLayout,
                viewport,
              });
              return;
            }
            handlers.onTextStyleChange?.(blockId, field, {
              width: next.width,
              height: next.height,
              ...(next.scaleTypography && next.fontSize
                ? {
                    fontSize: next.fontSize,
                    lineHeight: next.lineHeight,
                    letterSpacing: next.letterSpacing,
                  }
                : null),
            });
            handlers.onElementFreeLayoutCommit?.(blockId, field, {
              positionMode: 'free',
              freeLayout,
              viewport,
            });
          }}
        />
      ) : null}
      <ResolvedTag
        // @ts-expect-error polymorphic ref
        ref={ref}
        data-lp-element-id={`${blockId}::${element}`}
        data-lp-element-kind="text"
        data-lp-field-anchor={field}
        data-lp-inline-field={field}
        data-lp-inline-role={textRole}
        data-lp-heading-level={headingLevel || undefined}
        data-lp-inline-editing={editing ? '1' : '0'}
        data-lp-element-selected={selected ? '1' : '0'}
        data-lp-element-primary={isPrimary ? '1' : '0'}
        data-lp-no-layout-shift="1"
        data-lp-edit-border={editing ? editBorderColor : ''}
        className={`${textNodeClassName || ''} ${textCursor} ${
          editing
            ? 'relative z-[2] rounded-sm'
            : isTextBoxResizable
              ? ''
              : isPrimary
                ? 'outline outline-2 outline-offset-2 outline-[#F97316]/85 data-[lp-free-dragging=1]:outline-dashed data-[lp-free-dragging=1]:outline-blue-700'
                : selected
                  ? 'outline outline-1 outline-offset-2 outline-dashed outline-[#F97316]/55'
                  : 'outline-offset-2 [@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-1 [@media(hover:hover)]:hover:outline-dashed [@media(hover:hover)]:hover:outline-[#F97316]/40'
        } ${
          isTextBoxResizable
            ? editing || Boolean(boxWidth) || boxResizing
              ? 'block w-full whitespace-normal break-words [overflow-wrap:anywhere] [word-break:break-word] [height:auto] [min-height:0] [max-width:100%] !m-0'
              : 'block w-full whitespace-normal [height:auto] [min-height:0] [max-width:100%] !m-0'
            : boxWidth
              ? 'block w-full whitespace-normal break-words [overflow-wrap:anywhere] [max-width:100%]'
              : ''
        }`}
        style={mergeFieldStyle(
          editing
            ? {
                boxShadow: `0 0 0 2px ${editBorderColor}`,
                outline: 'none',
                height: 'auto',
                minHeight: 0,
                margin: 0,
                maxWidth: '100%',
                width: '100%',
                minWidth: 0,
                whiteSpace: 'normal',
                overflowWrap: 'anywhere',
                wordBreak: 'break-word',
                ...emptyChromeStyle,
              }
            : isTextBoxResizable
              ? {
                  height: 'auto',
                  minHeight: 0,
                  margin: 0,
                  maxWidth: '100%',
                  width: '100%',
                  minWidth: 0,
                  whiteSpace: 'normal',
                  ...(boxWidth || boxResizing
                    ? {
                        overflowWrap: 'anywhere' as const,
                        wordBreak: 'break-word' as const,
                      }
                    : {}),
                  ...emptyChromeStyle,
                }
              : emptyChromeStyle,
        )}
        contentEditable={editing}
        suppressContentEditableWarning
        role={editing ? 'textbox' : undefined}
        aria-multiline={multiline || undefined}
        spellCheck={editing}
        onPointerDown={(e) => {
          if (
            (e.target as HTMLElement | null)?.closest?.(
              '[data-lp-resize-handle],[data-lp-heading-width-handle],[data-lp-heading-corner-handle]',
            )
          ) {
            e.stopPropagation();
            return;
          }
          if (editing) {
            stop(e);
            return;
          }
          if (locked) {
            stop(e);
            handlers.onSelect({ blockId, element, field }, { shiftKey: e.shiftKey });
            return;
          }
          if (e.button !== 0) return;
          // An already selected text box can move after a short pointer threshold.
          // Single click still selects, double click enters edit, and editing keeps the caret.
          pointerRef.current = { x: e.clientX, y: e.clientY, moved: false, t: Date.now() };
          if (isPrimary && !multiSelected) elementFreeDrag.armDrag(e);
        }}
        onPointerMove={(e) => {
          const p = pointerRef.current;
          if (!p || editing) return;
          if (Math.abs(e.clientX - p.x) > TAP_MOVE_PX || Math.abs(e.clientY - p.y) > TAP_MOVE_PX) {
            p.moved = true;
          }
        }}
        onPointerUp={(e) => {
          if (editing) return;
          if (
            document.documentElement.hasAttribute('data-lp-group-dragging') ||
            Date.now() - Number(document.documentElement.dataset.lpGroupDragEndedAt || '0') < 250
          ) {
            pointerRef.current = null;
            return;
          }
          if (elementFreeDrag.consumePointerUpForDrag()) return;
          const p = pointerRef.current;
          pointerRef.current = null;
          if (!p || p.moved) return;
          stop(e);
          // 1 click = select + bounding box. Do not preventDefault — that would
          // swallow the native dblclick needed to enter inline edit.
          selectTextBox(e.shiftKey);
        }}
        onClick={(e) => {
          stop(e);
        }}
        onDoubleClick={(e) => {
          e.preventDefault();
          stop(e);
          if (!editing && !locked) startEdit({ clientX: e.clientX, clientY: e.clientY });
        }}
        onPaste={(e) => {
          if (!editing) return;
          e.preventDefault();
          stop(e);
          const clip = e.clipboardData;
          const html = clip?.getData('text/html') || '';
          const plain = clip?.getData('text/plain') || '';
          const cleaned = sanitizeInlinePasteText(html || plain);
          document.execCommand('insertText', false, cleaned);
        }}
        onBlur={() => {
          if (!editingRef.current) return;
          commit();
        }}
        onInput={() => {
          if (!ref.current) return;
          if (ref.current.childElementCount > 0) {
            const t = ref.current.innerText ?? '';
            ref.current.textContent = t;
          }
          const text = (ref.current.innerText ?? '').replace(/\u00a0/g, ' ');
          draftRef.current = text;
          handlers.onFieldLive(blockId, field, text);
        }}
        onKeyDown={(e) => {
          stop(e);
          if (!multiline && e.key === 'Enter') {
            e.preventDefault();
            (e.target as HTMLElement).blur();
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
      />
    </span>
  );
}

/** Contrast against the rendered background, independent of the text's color. */
function resolveEditBorderColor(element: HTMLElement): string {
  const background = [0, 0, 0];
  let opacity = 0;
  // Composite transparent element/card/section backgrounds from front to back.
  for (let node: HTMLElement | null = element; node && opacity < 1; node = node.parentElement) {
    const color = window.getComputedStyle(node).backgroundColor;
    if (!/^rgba?\(/.test(color)) continue;
    const channels = color.match(/[\d.]+/g)?.map(Number);
    if (!channels || channels.length < 3) continue;
    const alpha = Math.max(0, Math.min(1, channels[3] ?? 1));
    const contribution = (1 - opacity) * alpha;
    for (let i = 0; i < 3; i += 1)
      background[i] = (background[i] ?? 0) + (channels[i] ?? 0) * contribution;
    opacity += contribution;
  }
  // The browser canvas is white when every ancestor is transparent.
  const linear = background.map((channel) => {
    const value = (channel + 255 * (1 - opacity)) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
  if (luminance < 0.179) return '#ffffff';
  return '#000000';
}

function clearBrowserTextSelection() {
  try {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    sel?.removeAllRanges();
  } catch {
    /* ignore */
  }
}

/** Place caret at click coordinates inside a contentEditable (single-click edit). */
function placeCaretAtPoint(el: HTMLElement, clientX: number, clientY: number): boolean {
  try {
    const doc = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (
        x: number,
        y: number,
      ) => { offsetNode: Node; offset: number } | null;
    };
    let range: Range | null = null;
    if (typeof doc.caretRangeFromPoint === 'function') {
      range = doc.caretRangeFromPoint(clientX, clientY);
    } else if (typeof doc.caretPositionFromPoint === 'function') {
      const pos = doc.caretPositionFromPoint(clientX, clientY);
      if (pos) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
        range.collapse(true);
      }
    }
    if (!range || !el.contains(range.startContainer)) return false;
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    return true;
  } catch {
    return false;
  }
}

export function mergeTextStyle(
  base: CSSProperties | undefined,
  textStyle: LandingPageInlineTextStyle | undefined,
  opts?: { widthOnWrapOnly?: boolean },
): CSSProperties | undefined {
  if (!textStyle && !base) return undefined;
  const next: CSSProperties = { ...(base || {}) };
  if (!textStyle) return next;
  if (textStyle.fontSize) {
    next.fontSize =
      textStyle.fontSizeUnit === 'rem'
        ? `${Math.round((textStyle.fontSize / 16) * 1000) / 1000}rem`
        : `${textStyle.fontSize}px`;
  }
  if (textStyle.fontWeight != null) {
    next.fontWeight = textStyle.fontWeight as CSSProperties['fontWeight'];
  }
  if (textStyle.textAlign) next.textAlign = textStyle.textAlign;
  if (textStyle.fontFamily) next.fontFamily = textStyle.fontFamily;
  if (textStyle.fontStyle) next.fontStyle = textStyle.fontStyle;
  if (textStyle.textTransform) next.textTransform = textStyle.textTransform;
  if (textStyle.textDecoration) next.textDecoration = textStyle.textDecoration;
  if (textStyle.letterSpacing) next.letterSpacing = textStyle.letterSpacing;
  if (textStyle.lineHeight != null) next.lineHeight = textStyle.lineHeight;
  if (typeof textStyle.width === 'number' && textStyle.width > 0 && !opts?.widthOnWrapOnly) {
    next.width = `${textStyle.width}px`;
    next.maxWidth = '100%';
    next.display = next.display || 'block';
    next.whiteSpace = 'normal';
    next.overflowWrap = 'anywhere';
    next.wordBreak = 'break-word';
    next.height = 'auto';
    next.overflow = 'visible';
  }
  // Never apply fixed height / overflow:hidden on inline text — clips wrapped headings.
  // Legacy `height` in meta is ignored so content can auto-grow.

  const hasGradientFill = Boolean(textStyle.backgroundImage) && !textStyle.color;
  if (hasGradientFill) {
    next.backgroundImage = textStyle.backgroundImage;
    next.backgroundSize = 'cover';
    next.backgroundPosition = 'center';
    next.WebkitBackgroundClip = 'text';
    next.backgroundClip = 'text';
    next.WebkitTextFillColor = textStyle.webkitTextFillColor || 'transparent';
    next.color = 'transparent';
  } else if (textStyle.color) {
    // Solid color from toolbar — clear any leftover gradient fill so color actually shows.
    next.color = textStyle.color;
    next.WebkitTextFillColor = textStyle.color;
    next.backgroundImage = 'none';
    next.backgroundClip = 'border-box';
    next.WebkitBackgroundClip = 'border-box';
  }
  return next;
}

/** rgb()/rgba() or #hex → #rrggbb for inspector color inputs. */
export function cssColorToHex(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    const h = s.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  }
  const m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
  if (!m) return null;
  const toByte = (n: string) => Math.min(255, Math.max(0, Math.round(Number(n))));
  const r = toByte(m[1]!);
  const g = toByte(m[2]!);
  const b = toByte(m[3]!);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** Painted color on canvas when inlineTextStyles has no explicit color (theme CSS vars). */
export function readCanvasInlineTextColorHex(blockId: string, field: string): string | null {
  if (typeof document === 'undefined') return null;
  const esc =
    typeof CSS !== 'undefined' && 'escape' in CSS
      ? CSS.escape(field)
      : field.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const el = document.querySelector(
    `[data-lp-canvas-root] [data-lp-block-id="${blockId}"] [data-lp-inline-field="${esc}"]`,
  ) as HTMLElement | null;
  if (!el) return null;
  return cssColorToHex(getComputedStyle(el).color);
}

export const LP_TEXT_COLOR_PRESETS = [
  '#ffffff',
  '#000000',
  '#111827',
  '#374151',
  '#6b7280',
  '#9ca3af',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#0A3D30',
];

const LP_TEXT_MY_COLORS_KEY = 'mkspa.lpTextMyColors.v1';

export function loadLpTextMyColors(): string[] {
  return loadMyTextColors();
}

export function rememberLpTextMyColor(color: string) {
  pushMyTextColor(color);
}

function loadMyTextColors(): string[] {
  try {
    const raw = localStorage.getItem(LP_TEXT_MY_COLORS_KEY);
    if (!raw) return LP_TEXT_COLOR_PRESETS.slice(0, 12);
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return LP_TEXT_COLOR_PRESETS.slice(0, 12);
    const colors = arr.filter(
      (c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c),
    );
    return colors.length ? colors.slice(0, 16) : LP_TEXT_COLOR_PRESETS.slice(0, 12);
  } catch {
    return LP_TEXT_COLOR_PRESETS.slice(0, 12);
  }
}

function pushMyTextColor(color: string) {
  try {
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return;
    const next = [
      color,
      ...loadMyTextColors().filter((c) => c.toLowerCase() !== color.toLowerCase()),
    ].slice(0, 16);
    localStorage.setItem(LP_TEXT_MY_COLORS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/**
 * Nested card/item reorder — drag ONLY via dedicated handle.
 * Item MIME never accepted by section drop; parent blockId must match.
 * Free-drag (opt-in) via pointer after select — separate from reorder MIME.
 */
export function ItemReorderChrome(props: ComponentProps<typeof ItemReorderChromeContent>) {
  const slot = 'item:' + props.itemId;
  return (
    <NativeSlotSource blockId={props.blockId} slot={slot}>
      <ItemReorderChromeContent {...props} />
    </NativeSlotSource>
  );
}

function ItemReorderChromeContent({
  blockId,
  index,
  itemId,
  handlers,
  children,
}: {
  blockId: string;
  index: number;
  itemId: string;
  handlers?: LandingPageCanvasHandlers | null;
  children: ReactNode;
}) {
  // React keeps ownership of the native grid children. Flow slots are siblings of
  // the painted card inside this stable cell, never moved React-owned nodes.
  return (
    <div
      data-lp-native-item-cell={itemId}
      data-lp-native-cell-parent={blockId}
      className="contents min-w-0"
    >
      {handlers ? (
        <ItemReorderChromeInteractive
          blockId={blockId}
          index={index}
          itemId={itemId}
          handlers={handlers}
        >
          {children}
        </ItemReorderChromeInteractive>
      ) : (
        <div
          data-lp-item-id={itemId}
          data-lp-item-parent={blockId}
          data-lp-item-index={index}
          className="min-w-0"
        >
          {children}
        </div>
      )}
    </div>
  );
}

function ItemReorderChromeInteractive({
  blockId,
  index,
  itemId,
  handlers,
  children,
}: {
  blockId: string;
  index: number;
  itemId: string;
  handlers: LandingPageCanvasHandlers;
  children: ReactNode;
}) {
  const element: LandingPageCanvasElementKey = `item:${itemId}`;
  const selected =
    handlers.selection?.blockId === blockId &&
    handlers.selection.element === element &&
    !handlers.selection.field;
  const pointerRef = useRef<{ x: number; y: number; moved: boolean; freeIntent?: boolean } | null>(
    null,
  );
  const viewport = handlers.viewport || 'desktop';
  const layoutRaw = handlers.getItemFreeLayout?.(blockId, itemId) ?? null;
  const layout = isPlausibleFreeLayout(layoutRaw, 'offset') ? layoutRaw : null;
  const freeEnabled =
    Boolean(handlers.onItemFreeLayoutCommit) && !handlers.isTextElementLocked?.(blockId, element);

  const freeDrag = useFreeDragBox({
    enabled: freeEnabled,
    selected: Boolean(selected),
    viewport,
    layout,
    mode: 'offset',
    onCommit: (payload) => {
      if (payload.positionMode !== 'free' || !payload.freeLayout) return;
      handlers.onItemFreeLayoutCommit?.(blockId, itemId, {
        positionMode: 'free',
        freeLayout: payload.freeLayout,
        viewport: payload.viewport,
      });
    },
  });

  return (
    <div
      ref={(node) => {
        freeDrag.shellRef.current = node;
      }}
      data-lp-item-id={itemId}
      data-lp-item-index={index}
      data-lp-item-parent={blockId}
      data-lp-element-id={`${blockId}::${element}`}
      data-lp-free-id={`${blockId}::${itemId}`}
      data-lp-free-box="1"
      data-lp-free-mode="offset"
      data-lp-position-mode={layout ? 'free' : 'flow'}
      data-lp-bounding-box={selected ? '1' : '0'}
      draggable={false}
      style={{
        ...freeDrag.shellStyle,
        height: 'auto',
        minHeight: freeDrag.shellStyle?.height ?? freeDrag.shellStyle?.minHeight,
        overflow: 'visible',
      }}
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes(LP_ITEM_MIME)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        e.currentTarget.setAttribute('data-lp-item-drop-over', '1');
      }}
      onDragLeave={(e) => e.currentTarget.removeAttribute('data-lp-item-drop-over')}
      onDrop={(e) => {
        if (!Array.from(e.dataTransfer.types).includes(LP_ITEM_MIME)) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.removeAttribute('data-lp-item-drop-over');
        try {
          const raw = e.dataTransfer.getData(LP_ITEM_MIME);
          const parsed = JSON.parse(raw) as { blockId: string; itemId: string };
          if (parsed.blockId !== blockId) return;
          if (parsed.itemId === itemId) return;
          handlers.onReorderItem(blockId, parsed.itemId, itemId);
        } catch {
          /* ignore */
        }
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-item-handle]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-inline-editing="1"]')) return;
        if ((e.target as HTMLElement | null)?.closest?.('[data-lp-free-drag-handle]')) return;
        if (
          (e.target as HTMLElement | null)?.closest?.(
            '[data-lp-resize-handle],[data-lp-rotate-handle]',
          )
        ) {
          return;
        }
        if (e.button !== 0) return;
        // Body never arms free-drag — Move handle / vertical toolbar only.
        pointerRef.current = { x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const p = pointerRef.current;
        if (!p || freeDrag.dragging) return;
        if (Math.abs(e.clientX - p.x) > TAP_MOVE_PX || Math.abs(e.clientY - p.y) > TAP_MOVE_PX) {
          p.moved = true;
        }
      }}
      onPointerUp={(e) => {
        if (freeDrag.isActive()) {
          if (!freeDrag.dragging) freeDrag.cancelPending();
          else return;
        }
        const p = pointerRef.current;
        pointerRef.current = null;
        if (!p || p.moved) return;
        const hit = e.target as HTMLElement | null;
        if (hit?.closest?.('[data-lp-item-handle]')) return;
        if (hit?.closest?.('[data-lp-inline-field],[data-lp-inline-wrap]')) return;
        // Nested image chrome selects itemImage — don't steal as the card box.
        if (
          hit?.closest?.(
            '[data-lp-content-image],[data-lp-element-kind="image"],[data-lp-element-field^="itemImage:"]',
          )
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handlers.onSelect({ blockId, element });
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={`relative min-w-0 outline-offset-2 ${
        selected
          ? 'z-[1] cursor-pointer outline outline-2 outline-[#F97316]/80 data-[lp-free-dragging=1]:outline-dashed data-[lp-free-dragging=1]:outline-blue-700'
          : '[@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-1 [@media(hover:hover)]:hover:outline-dashed [@media(hover:hover)]:hover:outline-[#F97316]/35 data-[lp-item-drop-over=1]:outline data-[lp-item-drop-over=1]:outline-2 data-[lp-item-drop-over=1]:outline-dashed data-[lp-item-drop-over=1]:outline-[#F97316]/60'
      }`}
    >
      {selected && freeEnabled ? (
        <button
          type="button"
          data-lp-free-drag-handle
          title="Kéo tự do"
          className="absolute left-1 top-1 z-[6] inline-flex h-7 cursor-grab touch-none items-center gap-1 rounded border border-zinc-200 bg-white/95 px-1.5 text-[10px] font-medium text-zinc-700 shadow-sm active:cursor-grabbing"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handlers.onSelect({ blockId, element });
            freeDrag.beginDrag(e, { force: true, immediate: true });
          }}
        >
          ✥
        </button>
      ) : null}
      {selected && handlers.onDuplicateItem ? (
        <button
          type="button"
          data-lp-item-dup
          title="Nhân bản card"
          className="absolute left-9 top-1 z-[6] inline-flex h-7 items-center justify-center rounded border border-zinc-200 bg-white/95 px-1.5 text-[10px] font-medium text-zinc-700 shadow-sm hover:bg-zinc-50"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            cancelAllFreeDrags();
            handlers.onDuplicateItem?.(blockId, itemId);
          }}
        >
          <CopyIcon />
        </button>
      ) : null}
      <button
        type="button"
        data-lp-item-handle
        title="Kéo đổi thứ tự card"
        draggable
        aria-label="Kéo đổi thứ tự"
        className="absolute right-1 top-1 z-[5] inline-flex h-7 w-7 cursor-grab touch-none items-center justify-center rounded border border-zinc-200 bg-white/95 text-zinc-600 shadow-sm active:cursor-grabbing"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handlers.onSelect({ blockId, element });
        }}
        onDragStart={(e) => {
          e.stopPropagation();
          const shell = (e.target as HTMLElement | null)?.closest?.('[data-lp-block-id]');
          if (shell?.querySelector?.('[data-lp-inline-editing="1"]')) {
            e.preventDefault();
            return;
          }
          e.dataTransfer.setData(LP_ITEM_MIME, JSON.stringify({ blockId, itemId, index }));
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.clearData(LP_BLOCK_MIME);
        }}
      >
        <GripIcon />
      </button>
      {selected && freeEnabled ? (
        <FreeTransformChrome
          visible
          hideHandles={freeDrag.dragging}
          liveAngle={freeDrag.liveAngle}
          onResizePointerDown={(handle: FreeResizeHandle, e) => {
            handlers.onSelect({ blockId, element });
            freeDrag.beginResize(handle, e);
          }}
          onRotatePointerDown={(e) => {
            handlers.onSelect({ blockId, element });
            freeDrag.beginRotate(e);
          }}
        />
      ) : null}
      {/* Clipping to the resized height happens on the shell itself now
          (freeLayoutStyle, offset mode: minHeight:0 + overflow:hidden) — that's
          also what neutralizes the CSS grid/flex "automatic minimum size"
          override that was silently keeping this shell at content height
          regardless of the explicit smaller `height`. See BUG note there. */}
      {children}
    </div>
  );
}

function GripIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M10 4h2v2h-2V4zm4 0h2v2h-2V4zM10 9h2v2h-2V9zm4 0h2v2h-2V9zm-4 5h2v2h-2v-2zm4 0h2v2h-2v-2zm-4 5h2v2h-2v-2zm4 0h2v2h-2v-2z" />
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}
function WandIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M15 4V2M15 16v-2M8 9H6M22 9h-2M18.4 13.4 20 15M18.4 4.6 20 3M11.6 13.4 10 15M11.6 4.6 10 3" />
      <path d="m4 20 8-8" />
    </svg>
  );
}
function ImageIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10.5" r="1.5" />
      <path d="m21 15-4.5-4.5L9 18" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  );
}
