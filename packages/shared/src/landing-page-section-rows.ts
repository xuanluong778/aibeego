import type { LandingPageBlock, LandingPageSpec } from './landing-page-types';
import type { LandingPageSectionPlacement } from './landing-page-section-elements';

/**
 * Opt-in row/column layout for section elements (Phase 1 upgrade: 12-track CSS Grid + Equal mode).
 *
 * Legacy section rows store only `sectionPlacement.row = { id, c }` with no `host.style.lpRows`,
 * rendering equal columns over non-empty columns (`repeat(N, minmax(0, 1fr))`).
 * Upgraded rows store explicit `LpRowConfig` entries in `host.style.lpRows`, supporting:
 * - `'grid12'`: 12-track CSS Grid (`repeat(12, minmax(0, 1fr))`) with per-column span `1..12`, empty columns, responsive overrides & wrap.
 * - `'equal'`: equal auto-reflow columns (`repeat(N, minmax(0, 1fr))`), preserving backwards-compatible column distribution up to 12 columns.
 */
export const LP_ROW_MAX_COLUMNS = 12;
export const LP_ROW_DEFAULT_GAP_X = 24;
export const LP_ROW_DEFAULT_GAP_Y = 16;
export const LP_BREAKPOINT_MOBILE_MAX = 767;
export const LP_BREAKPOINT_TABLET_MAX = 1023;

export type LpViewportMode = 'desktop' | 'tablet' | 'mobile';
export type LpRowMode = 'equal' | 'grid12';
export type LpRowAlign = 'start' | 'center' | 'end' | 'stretch';
export type LpRowColumnAlign = 'left' | 'center' | 'right' | 'justify';
export type LpRowBgType = 'transparent' | 'color' | 'gradient';
export type LpRowColStyle = 'normal' | 'divided' | 'dashed' | 'shadow';
export type LpRowWidthMode = 'container' | 'full' | 'custom';

export type LpRowPadding = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

export type LpRowStyleOverride = {
  gapX?: number;
  gapY?: number;
  maxWidth?: number;
  align?: LpRowAlign;
  padding?: LpRowPadding;
  bgType?: LpRowBgType;
  bgValue?: string;
  hidden?: boolean;
};

export type LpRowColumnConfig = {
  id: string;
  /** Stable references to built-in content; content remains on its original block. */
  nativeSlots?: string[];
  /** Stable order across native content, inserted blocks and nested rows. */
  flowOrder?: string[];
  spanDesktop: number;
  spanTablet?: number;
  spanMobile?: number;
  padding?: LpRowPadding;
  paddingTablet?: LpRowPadding;
  paddingMobile?: LpRowPadding;
  bgType?: LpRowBgType;
  bgValue?: string;
  borderRadius?: number;
  align?: LpRowColumnAlign;
  alignTablet?: LpRowColumnAlign;
  alignMobile?: LpRowColumnAlign;
  vAlign?: LpRowAlign;
  orderDesktop?: number;
  orderTablet?: number;
  orderMobile?: number;
  hidden?: boolean;
  hiddenDesktop?: boolean;
  hiddenTablet?: boolean;
  hiddenMobile?: boolean;
  locked?: boolean;
  label?: string;
  cssClass?: string;
  cssId?: string;
};

export type LpRowConfig = {
  id: string;
  /** Preserve the native renderer until a layout operation explicitly changes this row. */
  nativeFlow?: 'preserve' | 'custom';
  /** A nested row at a leaf inside a native card/form, rather than outside it. */
  nativeAnchor?: { slot: string; edge: 'before' | 'after' | 'replace' };
  /** Nested rows use their parent Column's own 12-part content width. */
  parentColId?: string;
  anchor?: LandingPageSectionPlacement['anchor'];
  edge?: 'before' | 'after';
  columnIndex?: number;
  mode: LpRowMode;
  equalCount?: number;
  columns: LpRowColumnConfig[];
  gapX?: number;
  gapY?: number;
  maxWidth?: number;
  widthMode?: LpRowWidthMode;
  colStyle?: LpRowColStyle;
  align?: LpRowAlign;
  padding?: LpRowPadding;
  bgType?: LpRowBgType;
  bgValue?: string;
  responsive?: {
    tablet?: LpRowStyleOverride;
    mobile?: LpRowStyleOverride;
  };
  hidden?: boolean;
  hiddenDesktop?: boolean;
  locked?: boolean;
  label?: string;
  cssClass?: string;
  cssId?: string;
};

export type LpRowPresetId =
  | 'one-col'
  | 'two-col'
  | 'three-col'
  | 'four-col'
  | 'large-left'
  | 'large-right'
  | 'equal-2'
  | 'equal-3'
  | 'equal-4'
  | 'equal-5';

export type LpRowPreset = {
  id: LpRowPresetId;
  label: string;
  shortLabel: string;
  mode: LpRowMode;
  spans: number[];
  equalCount?: number;
  description: string;
  colStyle?: LpRowColStyle;
  widthMode?: LpRowWidthMode;
};

export const LP_ROW_PRESETS: ReadonlyArray<LpRowPreset> = [
  {
    id: 'one-col',
    label: '1 cột (12/12)',
    shortLabel: '1 cột',
    mode: 'grid12',
    spans: [12],
    description: '1 cột chiếm toàn bộ 12 phần',
  },
  {
    id: 'two-col',
    label: '2 cột đều (6/6)',
    shortLabel: '6 / 6',
    mode: 'grid12',
    spans: [6, 6],
    description: '2 cột tỷ lệ 6-6',
  },
  {
    id: 'three-col',
    label: '3 cột đều (4/4/4)',
    shortLabel: '4 / 4 / 4',
    mode: 'grid12',
    spans: [4, 4, 4],
    description: '3 cột tỷ lệ 4-4-4',
  },
  {
    id: 'four-col',
    label: '4 cột đều (3/3/3/3)',
    shortLabel: '3 / 3 / 3 / 3',
    mode: 'grid12',
    spans: [3, 3, 3, 3],
    description: '4 cột tỷ lệ 3-3-3-3',
  },
  {
    id: 'large-left',
    label: 'Trái lớn (8/4)',
    shortLabel: '8 / 4',
    mode: 'grid12',
    spans: [8, 4],
    description: 'Cột trái 8 phần, cột phải 4 phần',
  },
  {
    id: 'large-right',
    label: 'Phải lớn (4/8)',
    shortLabel: '4 / 8',
    mode: 'grid12',
    spans: [4, 8],
    description: 'Cột trái 4 phần, cột phải 8 phần',
  },
  {
    id: 'equal-2',
    label: 'Chia đều (2 cột)',
    shortLabel: 'Đều ×2',
    mode: 'equal',
    equalCount: 2,
    spans: [6, 6],
    description: 'Chia đều tự co giãn 2 cột',
  },
  {
    id: 'equal-3',
    label: 'Chia đều (3 cột)',
    shortLabel: 'Đều ×3',
    mode: 'equal',
    equalCount: 3,
    spans: [4, 4, 4],
    description: 'Chia đều tự co giãn 3 cột',
  },
  {
    id: 'equal-4',
    label: 'Chia đều (4 cột)',
    shortLabel: 'Đều ×4',
    mode: 'equal',
    equalCount: 4,
    spans: [3, 3, 3, 3],
    description: 'Chia đều tự co giãn 4 cột',
  },
  {
    id: 'equal-5',
    label: 'Chia đều (5 cột)',
    shortLabel: 'Đều ×5',
    mode: 'equal',
    equalCount: 5,
    spans: [2, 2, 2, 2, 2],
    description: 'Chia đều tự co giãn 5 cột',
  },
];

export type LandingPageSectionRowRef = {
  id: string;
  c: number;
  colId?: string;
};

export type LandingPageSectionRowOp =
  /** New column on the left/right of `refId`, inside refId's row. */
  | { kind: 'column'; refId: string; side: 'left' | 'right' }
  /** Same column as `refId`, directly before/after it. */
  | { kind: 'stack'; refId: string; edge: 'before' | 'after' }
  /** New full-width row before/after refId's row. */
  | { kind: 'row'; refId: string; edge: 'before' | 'after' };

const ROW_ID = /^[\w-]{1,40}$/;
const COL_ID = /^[\w-]{1,60}$/;
const CSS_IDENT_TOKEN = /^[a-zA-Z_-][\w-]{0,47}$/;
const NATIVE_SLOT =
  /^(?:logo|menu|headline|subheadline|body|image|cta|countdown|video|form|submit|html|copyright|eyebrow|trustPoint:\d+|(?:item|plan|itemTitle|itemDesc|itemImage|itemIcon|itemQuestion|itemAnswer|itemQuote|itemAuthor|planName|planPrice|planCta):[\w:.-]{1,120})$/;

export function isLpNativeSlot(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 180 && NATIVE_SLOT.test(value);
}
export function isLpFlowToken(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.startsWith('native:')) return isLpNativeSlot(value.slice(7));
  return /^(?:element|row):[\w.-]{1,120}$/.test(value);
}

export type LpRowLayoutDefinition = {
  mode: LpRowMode;
  spans: number[];
  equalCount?: number;
  colStyle?: LpRowColStyle;
  widthMode?: LpRowWidthMode;
};
export function parseLpCustomSpans(input: string): {
  ok: boolean;
  spans: number[];
  error?: string;
} {
  const s = input.trim();
  if (!/^\d+(?:\s*[-/]\s*\d+|\s+\d+)*$/.test(s))
    return { ok: false, spans: [], error: 'Nhập tỷ lệ như 3-6-3, 5/7 hoặc 2 5 5.' };
  const spans = s.split(/\s*[-/]\s*|\s+/).map(Number);
  try {
    resolveLpRowShape({ mode: 'grid12', spans });
    return { ok: true, spans };
  } catch (e) {
    return { ok: false, spans: [], error: e instanceof Error ? e.message : 'Tỷ lệ không hợp lệ.' };
  }
}
function resolveLpRowShape(input: LpRowPresetId | LpRowLayoutDefinition): LpRowLayoutDefinition {
  if (typeof input === 'string') return getLpRowPreset(input);
  if (
    !input ||
    !['grid12', 'equal'].includes(input.mode) ||
    !Array.isArray(input.spans) ||
    input.spans.length < 1 ||
    input.spans.length > LP_ROW_MAX_COLUMNS ||
    input.spans.some((n) => !Number.isInteger(n) || n < 1 || n > LP_ROW_MAX_COLUMNS) ||
    (input.mode === 'grid12' && input.spans.reduce((a, b) => a + b, 0) !== 12)
  )
    throw Error('Chọn 1–12 cột; mỗi tỷ lệ là số nguyên 1–12 và tổng bằng 12.');
  return {
    mode: input.mode,
    spans: [...input.spans],
    ...(input.colStyle ? { colStyle: input.colStyle } : {}),
    ...(input.widthMode ? { widthMode: input.widthMode } : {}),
    ...(input.mode === 'equal' ? { equalCount: input.spans.length } : {}),
  };
}

export function sanitizeSectionRowRef(input: unknown): LandingPageSectionRowRef | undefined {
  if (!input || typeof input !== 'object') return;
  const r = input as Record<string, unknown>;
  const c = Number(r.c);
  if (typeof r.id !== 'string' || !ROW_ID.test(r.id) || !Number.isFinite(c)) return;
  const clampedC = Math.max(0, Math.min(LP_ROW_MAX_COLUMNS - 1, Math.round(c)));
  const colId = typeof r.colId === 'string' && COL_ID.test(r.colId) ? r.colId : undefined;
  return colId ? { id: r.id, c: clampedC, colId } : { id: r.id, c: clampedC };
}

export function sanitizeSectionRowOp(input: unknown): LandingPageSectionRowOp | undefined {
  if (!input || typeof input !== 'object') return;
  const o = input as Record<string, unknown>;
  if (typeof o.refId !== 'string' || !/^[\w:.-]{1,120}$/.test(o.refId)) return;
  if (o.kind === 'column' && (o.side === 'left' || o.side === 'right'))
    return { kind: 'column', refId: o.refId, side: o.side };
  if ((o.kind === 'stack' || o.kind === 'row') && (o.edge === 'before' || o.edge === 'after'))
    return { kind: o.kind, refId: o.refId, edge: o.edge };
}

function clampFiniteInt(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const rounded = Math.round(value);
  return Math.max(min, Math.min(max, rounded));
}

function clampPadding(input: unknown): LpRowPadding | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const p = input as Record<string, unknown>;
  const top = clampFiniteInt(p.top, 0, 400);
  const right = clampFiniteInt(p.right, 0, 400);
  const bottom = clampFiniteInt(p.bottom, 0, 400);
  const left = clampFiniteInt(p.left, 0, 400);
  if (top === undefined && right === undefined && bottom === undefined && left === undefined) {
    return undefined;
  }
  return {
    ...(top !== undefined ? { top } : {}),
    ...(right !== undefined ? { right } : {}),
    ...(bottom !== undefined ? { bottom } : {}),
    ...(left !== undefined ? { left } : {}),
  };
}

export function sanitizeRowCssId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, 48);
  return CSS_IDENT_TOKEN.test(trimmed) ? trimmed : undefined;
}

export function sanitizeRowCssClassList(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const tokens = value
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => CSS_IDENT_TOKEN.test(t))
    .slice(0, 12);
  return tokens.length ? tokens.join(' ') : undefined;
}

export function sanitizeRowBgValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const v = value.trim().slice(0, 240);
  if (!v) return undefined;
  if (
    // eslint-disable-next-line no-control-regex
    /[<>;{}\\\u0000-\u001f\u007f]/.test(v) ||
    /(javascript:|expression\s*\(|data:text\/html|@import|behavior\s*:)/i.test(v)
  ) {
    return undefined;
  }
  return v;
}

function clampLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value
    .replace(/[<>]/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 80);
  return clean || undefined;
}

function sanitizeAlign(value: unknown): LpRowAlign | undefined {
  return value === 'start' || value === 'center' || value === 'end' || value === 'stretch'
    ? value
    : undefined;
}

function sanitizeColAlign(value: unknown): LpRowColumnAlign | undefined {
  return value === 'left' || value === 'center' || value === 'right' || value === 'justify'
    ? value
    : undefined;
}

function sanitizeBgType(value: unknown): LpRowBgType | undefined {
  return value === 'transparent' || value === 'color' || value === 'gradient' ? value : undefined;
}

function sanitizeColStyle(value: unknown): LpRowColStyle | undefined {
  return value === 'normal' || value === 'divided' || value === 'dashed' || value === 'shadow'
    ? value
    : undefined;
}

function sanitizeWidthMode(value: unknown): LpRowWidthMode | undefined {
  return value === 'container' || value === 'full' || value === 'custom' ? value : undefined;
}

function sanitizeStyleOverride(input: unknown): LpRowStyleOverride | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const r = input as Record<string, unknown>;
  const gapX = clampFiniteInt(r.gapX, 0, 160);
  const gapY = clampFiniteInt(r.gapY, 0, 160);
  const maxWidth = clampFiniteInt(r.maxWidth, 240, 2400);
  const align = sanitizeAlign(r.align);
  const padding = clampPadding(r.padding);
  const bgType = sanitizeBgType(r.bgType);
  const bgValue = sanitizeRowBgValue(r.bgValue);
  const hidden = typeof r.hidden === 'boolean' ? r.hidden : undefined;
  const out: LpRowStyleOverride = {
    ...(gapX !== undefined ? { gapX } : {}),
    ...(gapY !== undefined ? { gapY } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    ...(align !== undefined ? { align } : {}),
    ...(padding !== undefined ? { padding } : {}),
    ...(bgType !== undefined ? { bgType } : {}),
    ...(bgValue !== undefined ? { bgValue } : {}),
    ...(hidden !== undefined ? { hidden } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}

export function sanitizeLpRowColumn(input: unknown): LpRowColumnConfig | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const c = input as Record<string, unknown>;
  if (typeof c.id !== 'string' || !COL_ID.test(c.id)) return undefined;
  const spanDesktop = clampFiniteInt(c.spanDesktop, 1, LP_ROW_MAX_COLUMNS);
  if (spanDesktop === undefined) return undefined;
  const spanTablet = clampFiniteInt(c.spanTablet, 1, LP_ROW_MAX_COLUMNS);
  const spanMobile = clampFiniteInt(c.spanMobile, 1, LP_ROW_MAX_COLUMNS);
  const padding = clampPadding(c.padding);
  const paddingTablet = clampPadding(c.paddingTablet);
  const paddingMobile = clampPadding(c.paddingMobile);
  const bgType = sanitizeBgType(c.bgType);
  const bgValue = sanitizeRowBgValue(c.bgValue);
  const borderRadius = clampFiniteInt(c.borderRadius, 0, 64);
  const align = sanitizeColAlign(c.align);
  const alignTablet = sanitizeColAlign(c.alignTablet);
  const alignMobile = sanitizeColAlign(c.alignMobile);
  const vAlign = sanitizeAlign(c.vAlign);
  const orderDesktop = clampFiniteInt(c.orderDesktop, -12, 24);
  const orderTablet = clampFiniteInt(c.orderTablet, -12, 24);
  const orderMobile = clampFiniteInt(c.orderMobile, -12, 24);
  const hidden = typeof c.hidden === 'boolean' ? c.hidden : undefined;
  const hiddenDesktop = typeof c.hiddenDesktop === 'boolean' ? c.hiddenDesktop : undefined;
  const hiddenTablet = typeof c.hiddenTablet === 'boolean' ? c.hiddenTablet : undefined;
  const hiddenMobile = typeof c.hiddenMobile === 'boolean' ? c.hiddenMobile : undefined;
  const locked = typeof c.locked === 'boolean' ? c.locked : undefined;
  const label = clampLabel(c.label);
  const cssClass = sanitizeRowCssClassList(c.cssClass);
  const cssId = sanitizeRowCssId(c.cssId);
  return {
    id: c.id,
    ...(Array.isArray(c.nativeSlots)
      ? { nativeSlots: [...new Set(c.nativeSlots.filter(isLpNativeSlot))] }
      : {}),
    ...(Array.isArray(c.flowOrder)
      ? { flowOrder: [...new Set(c.flowOrder.filter(isLpFlowToken))].slice(0, 500) }
      : {}),
    spanDesktop,
    ...(spanTablet !== undefined ? { spanTablet } : {}),
    ...(spanMobile !== undefined ? { spanMobile } : {}),
    ...(padding !== undefined ? { padding } : {}),
    ...(paddingTablet !== undefined ? { paddingTablet } : {}),
    ...(paddingMobile !== undefined ? { paddingMobile } : {}),
    ...(bgType !== undefined ? { bgType } : {}),
    ...(bgValue !== undefined ? { bgValue } : {}),
    ...(borderRadius !== undefined ? { borderRadius } : {}),
    ...(align !== undefined ? { align } : {}),
    ...(alignTablet !== undefined ? { alignTablet } : {}),
    ...(alignMobile !== undefined ? { alignMobile } : {}),
    ...(vAlign !== undefined ? { vAlign } : {}),
    ...(orderDesktop !== undefined ? { orderDesktop } : {}),
    ...(orderTablet !== undefined ? { orderTablet } : {}),
    ...(orderMobile !== undefined ? { orderMobile } : {}),
    ...(hidden !== undefined ? { hidden } : {}),
    ...(hiddenDesktop !== undefined ? { hiddenDesktop } : {}),
    ...(hiddenTablet !== undefined ? { hiddenTablet } : {}),
    ...(hiddenMobile !== undefined ? { hiddenMobile } : {}),
    ...(locked !== undefined ? { locked } : {}),
    ...(label !== undefined ? { label } : {}),
    ...(cssClass !== undefined ? { cssClass } : {}),
    ...(cssId !== undefined ? { cssId } : {}),
  };
}

function sanitizeRowAnchor(input: unknown): LandingPageSectionPlacement['anchor'] | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const a = input as Record<string, unknown>;
  if (a.kind === 'end') return { kind: 'end' };
  const idOk = typeof a.blockId === 'string' && /^[\w:.-]{1,120}$/.test(a.blockId);
  if (!idOk) return undefined;
  const blockId = a.blockId as string;
  if (a.kind === 'submit') return { kind: 'submit', blockId };
  if (a.kind === 'field' && typeof a.field === 'string' && /^[\w:-]{1,180}$/.test(a.field)) {
    return { kind: 'field', blockId, field: a.field };
  }
  return undefined;
}

export function sanitizeLpRowConfig(input: unknown): LpRowConfig | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const r = input as Record<string, unknown>;
  if (typeof r.id !== 'string' || !ROW_ID.test(r.id)) return undefined;
  if (!Array.isArray(r.columns) || !r.columns.length) return undefined;
  const seenColIds = new Set<string>();
  const columns: LpRowColumnConfig[] = [];
  for (const rawCol of r.columns.slice(0, LP_ROW_MAX_COLUMNS)) {
    const col = sanitizeLpRowColumn(rawCol);
    if (!col || seenColIds.has(col.id)) continue;
    seenColIds.add(col.id);
    columns.push(col);
  }
  if (!columns.length) return undefined;
  const mode: LpRowMode = r.mode === 'equal' ? 'equal' : 'grid12';
  const equalCount =
    mode === 'equal'
      ? clampFiniteInt(r.equalCount ?? columns.length, 1, LP_ROW_MAX_COLUMNS)
      : undefined;
  const anchor = sanitizeRowAnchor(r.anchor);
  const parentColId =
    typeof r.parentColId === 'string' && COL_ID.test(r.parentColId) ? r.parentColId : undefined;
  const edge = r.edge === 'before' || r.edge === 'after' ? r.edge : undefined;
  const columnIndex = clampFiniteInt(r.columnIndex, 0, LP_ROW_MAX_COLUMNS - 1);
  const gapX = clampFiniteInt(r.gapX, 0, 160);
  const gapY = clampFiniteInt(r.gapY, 0, 160);
  const maxWidth = clampFiniteInt(r.maxWidth, 240, 2400);
  const widthMode = sanitizeWidthMode(r.widthMode);
  const colStyle = sanitizeColStyle(r.colStyle);
  const align = sanitizeAlign(r.align);
  const padding = clampPadding(r.padding);
  const bgType = sanitizeBgType(r.bgType);
  const bgValue = sanitizeRowBgValue(r.bgValue);
  const tablet = sanitizeStyleOverride(
    r.responsive && typeof r.responsive === 'object'
      ? (r.responsive as Record<string, unknown>).tablet
      : undefined,
  );
  const mobile = sanitizeStyleOverride(
    r.responsive && typeof r.responsive === 'object'
      ? (r.responsive as Record<string, unknown>).mobile
      : undefined,
  );
  const hidden = typeof r.hidden === 'boolean' ? r.hidden : undefined;
  const hiddenDesktop = typeof r.hiddenDesktop === 'boolean' ? r.hiddenDesktop : undefined;
  const locked = typeof r.locked === 'boolean' ? r.locked : undefined;
  const label = clampLabel(r.label);
  const cssClass = sanitizeRowCssClassList(r.cssClass);
  const cssId = sanitizeRowCssId(r.cssId);
  return {
    id: r.id,
    ...(r.nativeFlow === 'preserve' || r.nativeFlow === 'custom'
      ? { nativeFlow: r.nativeFlow }
      : {}),
    ...(r.nativeAnchor &&
    typeof r.nativeAnchor === 'object' &&
    isLpNativeSlot((r.nativeAnchor as Record<string, unknown>).slot) &&
    ['before', 'after', 'replace'].includes(
      String((r.nativeAnchor as Record<string, unknown>).edge),
    )
      ? { nativeAnchor: r.nativeAnchor as LpRowConfig['nativeAnchor'] }
      : {}),
    ...(parentColId ? { parentColId } : {}),
    ...(anchor ? { anchor } : {}),
    ...(edge ? { edge } : {}),
    ...(columnIndex !== undefined ? { columnIndex } : {}),
    mode,
    ...(equalCount !== undefined ? { equalCount } : {}),
    columns,
    ...(gapX !== undefined ? { gapX } : {}),
    ...(gapY !== undefined ? { gapY } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    ...(widthMode !== undefined ? { widthMode } : {}),
    ...(colStyle !== undefined ? { colStyle } : {}),
    ...(align !== undefined ? { align } : {}),
    ...(padding !== undefined ? { padding } : {}),
    ...(bgType !== undefined ? { bgType } : {}),
    ...(bgValue !== undefined ? { bgValue } : {}),
    ...(tablet || mobile
      ? {
          responsive: {
            ...(tablet ? { tablet } : {}),
            ...(mobile ? { mobile } : {}),
          },
        }
      : {}),
    ...(hidden !== undefined ? { hidden } : {}),
    ...(hiddenDesktop !== undefined ? { hiddenDesktop } : {}),
    ...(locked !== undefined ? { locked } : {}),
    ...(label !== undefined ? { label } : {}),
    ...(cssClass !== undefined ? { cssClass } : {}),
    ...(cssId !== undefined ? { cssId } : {}),
  };
}

export function sanitizeLpRows(input: unknown): LpRowConfig[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const seenRowIds = new Set<string>();
  const rows: LpRowConfig[] = [];
  // Row metadata has no contracted 40-row limit. Preserve valid rows on read/save,
  // including existing/imported layouts and the row returned by appendRow.
  for (const rawRow of input) {
    const row = sanitizeLpRowConfig(rawRow);
    if (!row || seenRowIds.has(row.id)) continue;
    seenRowIds.add(row.id);
    rows.push(row);
  }
  return rows.length ? rows : undefined;
}

export type LpRowLayoutValidationResult = {
  ok: boolean;
  errors: string[];
};

/**
 * Strict validation for `lpRows` input before API write/import/autosave or Inspector commit.
 * Rejects malformed types, spans outside integer 1..12, > 12 columns, duplicate IDs, negative gaps/padding.
 */
export function validateLpRowsStrict(
  input: unknown,
  contextLabel = 'lpRows',
): LpRowLayoutValidationResult {
  const errors: string[] = [];
  if (input === undefined) return { ok: true, errors };
  if (!Array.isArray(input)) {
    return { ok: false, errors: [`${contextLabel}: phải là mảng cấu hình hàng.`] };
  }
  const seenRowIds = new Set<string>();
  const seenColIds = new Set<string>();

  const validatePaddingStrict = (pad: unknown, path: string) => {
    if (pad === undefined) return;
    if (!pad || typeof pad !== 'object' || Array.isArray(pad)) {
      errors.push(`${path}: padding không hợp lệ.`);
      return;
    }
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const val = (pad as Record<string, unknown>)[side];
      if (val === undefined) continue;
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 400) {
        errors.push(`${path}.${side}: padding phải là số từ 0 đến 400.`);
      }
    }
  };

  const validateGapStrict = (val: unknown, path: string) => {
    if (val === undefined) return;
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 160) {
      errors.push(`${path}: khoảng cách phải là số từ 0 đến 160.`);
    }
  };

  input.forEach((rawRow, rIdx) => {
    const rowPath = `${contextLabel}[${rIdx}]`;
    if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
      errors.push(`${rowPath}: cấu hình hàng không hợp lệ.`);
      return;
    }
    const r = rawRow as Record<string, unknown>;
    if (r.nativeFlow !== undefined && r.nativeFlow !== 'preserve' && r.nativeFlow !== 'custom')
      errors.push(`${rowPath}.nativeFlow: chế độ nội dung có sẵn không hợp lệ.`);
    if (r.nativeAnchor !== undefined) {
      const a = r.nativeAnchor as Record<string, unknown> | null;
      if (
        !a ||
        !isLpNativeSlot(a.slot) ||
        !['before', 'after', 'replace'].includes(String(a.edge)) ||
        !r.parentColId
      )
        errors.push(`${rowPath}.nativeAnchor: vị trí trong phần tử gốc không hợp lệ.`);
    }
    if (typeof r.id !== 'string' || !ROW_ID.test(r.id)) {
      errors.push(`${rowPath}.id: mã hàng không hợp lệ.`);
    } else if (seenRowIds.has(r.id)) {
      errors.push(`${rowPath}.id: trùng mã hàng "${r.id}".`);
    } else {
      seenRowIds.add(r.id);
    }
    if (r.mode !== undefined && r.mode !== 'equal' && r.mode !== 'grid12') {
      errors.push(`${rowPath}.mode: chế độ phải là "equal" hoặc "grid12".`);
    }
    validateGapStrict(r.gapX, `${rowPath}.gapX`);
    validateGapStrict(r.gapY, `${rowPath}.gapY`);
    validatePaddingStrict(r.padding, `${rowPath}.padding`);
    if (r.responsive !== undefined) {
      if (!r.responsive || typeof r.responsive !== 'object' || Array.isArray(r.responsive)) {
        errors.push(`${rowPath}.responsive: phải là object.`);
      } else {
        const resp = r.responsive as Record<string, unknown>;
        for (const vp of ['tablet', 'mobile'] as const) {
          const ov = resp[vp];
          if (ov === undefined) continue;
          if (!ov || typeof ov !== 'object' || Array.isArray(ov)) {
            errors.push(`${rowPath}.responsive.${vp}: phải là object.`);
            continue;
          }
          const o = ov as Record<string, unknown>;
          validateGapStrict(o.gapX, `${rowPath}.responsive.${vp}.gapX`);
          validateGapStrict(o.gapY, `${rowPath}.responsive.${vp}.gapY`);
          validatePaddingStrict(o.padding, `${rowPath}.responsive.${vp}.padding`);
        }
      }
    }
    if (!Array.isArray(r.columns) || r.columns.length === 0) {
      errors.push(`${rowPath}.columns: hàng phải có ít nhất 1 cột.`);
      return;
    }
    if (r.columns.length > LP_ROW_MAX_COLUMNS) {
      errors.push(`${rowPath}.columns: vượt quá tối đa ${LP_ROW_MAX_COLUMNS} cột trên một hàng.`);
      return;
    }
    r.columns.forEach((rawCol, cIdx) => {
      const colPath = `${rowPath}.columns[${cIdx}]`;
      if (!rawCol || typeof rawCol !== 'object' || Array.isArray(rawCol)) {
        errors.push(`${colPath}: cấu hình cột không hợp lệ.`);
        return;
      }
      const c = rawCol as Record<string, unknown>;
      if (
        c.flowOrder !== undefined &&
        (!Array.isArray(c.flowOrder) ||
          c.flowOrder.length > 500 ||
          c.flowOrder.some((s) => !isLpFlowToken(s)) ||
          new Set(c.flowOrder).size !== c.flowOrder.length)
      )
        errors.push(`${colPath}.flowOrder: thứ tự phần tử không hợp lệ.`);
      if (
        c.nativeSlots !== undefined &&
        (!Array.isArray(c.nativeSlots) ||
          c.nativeSlots.length > 200 ||
          c.nativeSlots.some((s) => !isLpNativeSlot(s)))
      )
        errors.push(`${colPath}.nativeSlots: danh sách nội dung có sẵn không hợp lệ.`);
      if (typeof c.id !== 'string' || !COL_ID.test(c.id)) {
        errors.push(`${colPath}.id: mã cột không hợp lệ.`);
      } else if (seenColIds.has(c.id)) {
        errors.push(`${colPath}.id: trùng mã cột "${c.id}".`);
      } else {
        seenColIds.add(c.id);
      }
      const checkSpan = (v: unknown, field: string, required: boolean) => {
        if (v === undefined) {
          if (required) errors.push(`${colPath}.${field}: thiếu độ rộng span (1..12).`);
          return;
        }
        if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > LP_ROW_MAX_COLUMNS) {
          errors.push(
            `${colPath}.${field}: span phải là số nguyên từ 1 đến ${LP_ROW_MAX_COLUMNS}.`,
          );
        }
      };
      checkSpan(c.spanDesktop, 'spanDesktop', true);
      checkSpan(c.spanTablet, 'spanTablet', false);
      checkSpan(c.spanMobile, 'spanMobile', false);
      validatePaddingStrict(c.padding, `${colPath}.padding`);
      validatePaddingStrict(c.paddingTablet, `${colPath}.paddingTablet`);
      validatePaddingStrict(c.paddingMobile, `${colPath}.paddingMobile`);
    });
  });

  const nativeOwners = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Record<string, unknown>).columns))
      continue;
    for (const c of (raw as { columns: Array<{ nativeSlots?: unknown }> }).columns) {
      if (!c || !Array.isArray(c.nativeSlots)) continue;
      for (const slot of c.nativeSlots)
        if (typeof slot === 'string') {
          if (nativeOwners.has(slot))
            errors.push(`${contextLabel}: nội dung có sẵn "${slot}" bị gắn nhiều cột.`);
          nativeOwners.add(slot);
        }
    }
  }
  const columnOwners = new Map<string, Record<string, unknown>>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const row = raw as Record<string, unknown>;
    if (Array.isArray(row.columns))
      for (const col of row.columns) {
        if (col && typeof col === 'object' && typeof col.id === 'string')
          columnOwners.set(col.id, row);
      }
  }
  for (const raw of input) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const row = raw as Record<string, unknown>;
    if (row.parentColId === undefined) continue;
    if (
      typeof row.parentColId !== 'string' ||
      !COL_ID.test(row.parentColId) ||
      !columnOwners.has(row.parentColId)
    ) {
      errors.push(
        `${contextLabel}: cột cha của Row "${String(row.id)}" không tồn tại hoặc không hợp lệ.`,
      );
      continue;
    }
    const visited = new Set<unknown>([row.id]);
    let parent = columnOwners.get(row.parentColId);
    while (parent) {
      if (visited.has(parent.id)) {
        errors.push(`${contextLabel}: vòng lặp Row/Cột tại "${String(row.id)}".`);
        break;
      }
      visited.add(parent.id);
      parent =
        typeof parent.parentColId === 'string' ? columnOwners.get(parent.parentColId) : undefined;
    }
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Default span fallback (`O-RESP`):
 * - Desktop: explicit `spanDesktop`
 * - Mobile (`<= 767px`): `12` (1 column full-width stacked vertically)
 * - Tablet (`768px..1023px`): 4-col wraps cleanly 2-up `[6,6,6,6]`; 3-col uses `[6,6,12]`; others keep `spanDesktop`.
 */
export function resolveDefaultColumnSpanForViewport(
  columnsLength: number,
  colIndex: number,
  spanDesktop: number,
  viewport: LpViewportMode,
): number {
  if (viewport === 'desktop') return spanDesktop;
  if (viewport === 'mobile') return LP_ROW_MAX_COLUMNS;
  if (columnsLength === 4) return 6;
  if (columnsLength === 3) return colIndex < 2 ? 6 : LP_ROW_MAX_COLUMNS;
  return spanDesktop;
}

export type ResolvedRowColumnLayout = {
  id: string;
  index: number;
  span: number;
  isSpanOverridden: boolean;
  padding?: LpRowPadding;
  bgType: LpRowBgType;
  bgValue?: string;
  borderRadius?: number;
  align?: LpRowColumnAlign;
  vAlign?: LpRowAlign;
  order?: number;
  hidden: boolean;
  locked: boolean;
  label?: string;
  cssClass?: string;
  cssId?: string;
};

export type ResolvedRowViewportLayout = {
  id: string;
  mode: LpRowMode;
  equalCount: number;
  gridTemplateColumns: string;
  gapX: number;
  gapY: number;
  maxWidth?: number;
  widthMode?: LpRowWidthMode;
  colStyle?: LpRowColStyle;
  align?: LpRowAlign;
  padding?: LpRowPadding;
  bgType: LpRowBgType;
  bgValue?: string;
  hidden: boolean;
  locked: boolean;
  columns: ResolvedRowColumnLayout[];
};

function inheritRowPadding(...values: Array<LpRowPadding | undefined>): LpRowPadding | undefined {
  const result: LpRowPadding = {};
  for (const value of values) {
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      if (value?.[side] !== undefined) result[side] = value[side];
    }
  }
  return Object.keys(result).length ? result : undefined;
}

/** Resolve Base -> Tablet -> Mobile styles; default span rules remain device-specific. */
export function resolveRowViewportLayout(
  row: LpRowConfig,
  viewport: LpViewportMode,
): ResolvedRowViewportLayout {
  const overrides =
    viewport === 'mobile'
      ? [row.responsive?.tablet, row.responsive?.mobile]
      : viewport === 'tablet'
        ? [row.responsive?.tablet]
        : [];
  const ov = Object.assign(
    {},
    ...overrides.map((value) =>
      Object.fromEntries(Object.entries(value || {}).filter(([, v]) => v !== undefined)),
    ),
  ) as LpRowStyleOverride;
  const gapX =
    ov?.gapX !== undefined ? ov.gapX : row.gapX !== undefined ? row.gapX : LP_ROW_DEFAULT_GAP_X;
  const gapY =
    ov?.gapY !== undefined ? ov.gapY : row.gapY !== undefined ? row.gapY : LP_ROW_DEFAULT_GAP_Y;
  const maxWidth = ov?.maxWidth !== undefined ? ov.maxWidth : row.maxWidth;
  const align = ov?.align !== undefined ? ov.align : row.align;
  const padding = inheritRowPadding(row.padding, ...overrides.map((value) => value?.padding));
  const bgType =
    ov?.bgType !== undefined ? ov.bgType : row.bgType !== undefined ? row.bgType : 'transparent';
  const bgValue =
    bgType === 'transparent' ? 'transparent' : ov?.bgValue !== undefined ? ov.bgValue : row.bgValue;
  const hidden =
    viewport === 'desktop'
      ? row.hiddenDesktop !== undefined
        ? row.hiddenDesktop
        : row.hidden === true
      : ov?.hidden !== undefined
        ? ov.hidden
        : row.hidden === true;
  const locked = row.locked === true;

  const colCount = Math.max(1, row.columns.length);
  const equalCount = Math.max(1, Math.min(LP_ROW_MAX_COLUMNS, row.equalCount ?? colCount));
  const hasResponsiveEqualSpanOverride =
    row.mode === 'equal' &&
    viewport !== 'desktop' &&
    row.columns.some((c) =>
      viewport === 'tablet' ? c.spanTablet !== undefined : c.spanMobile !== undefined,
    );

  let gridTemplateColumns: string;
  if (row.mode === 'equal' && !hasResponsiveEqualSpanOverride) {
    if (viewport === 'mobile') {
      gridTemplateColumns = 'minmax(0, 1fr)';
    } else if (viewport === 'tablet') {
      const tabletCols = equalCount >= 4 ? 2 : equalCount;
      gridTemplateColumns = `repeat(${tabletCols}, minmax(0, 1fr))`;
    } else {
      gridTemplateColumns = `repeat(${equalCount}, minmax(0, 1fr))`;
    }
  } else {
    gridTemplateColumns = `repeat(${LP_ROW_MAX_COLUMNS}, minmax(0, 1fr))`;
  }

  const columns: ResolvedRowColumnLayout[] = row.columns.map((col, index) => {
    const rawSpan =
      viewport === 'desktop'
        ? col.spanDesktop
        : viewport === 'tablet'
          ? col.spanTablet !== undefined
            ? col.spanTablet
            : resolveDefaultColumnSpanForViewport(colCount, index, col.spanDesktop, 'tablet')
          : col.spanMobile !== undefined
            ? col.spanMobile
            : resolveDefaultColumnSpanForViewport(colCount, index, col.spanDesktop, 'mobile');
    const isSpanOverridden =
      viewport === 'tablet'
        ? col.spanTablet !== undefined
        : viewport === 'mobile'
          ? col.spanMobile !== undefined
          : false;
    const colPadding =
      viewport === 'mobile'
        ? inheritRowPadding(col.padding, col.paddingTablet, col.paddingMobile)
        : viewport === 'tablet'
          ? inheritRowPadding(col.padding, col.paddingTablet)
          : col.padding;
    const colAlign =
      viewport === 'mobile'
        ? col.alignMobile !== undefined
          ? col.alignMobile
          : col.alignTablet !== undefined
            ? col.alignTablet
            : col.align
        : viewport === 'tablet'
          ? col.alignTablet !== undefined
            ? col.alignTablet
            : col.align
          : col.align;
    const colBgType = col.bgType !== undefined ? col.bgType : 'transparent';
    const colBgValue = colBgType === 'transparent' ? 'transparent' : col.bgValue;
    const order =
      viewport === 'mobile'
        ? (col.orderMobile ?? col.orderTablet ?? col.orderDesktop)
        : viewport === 'tablet'
          ? (col.orderTablet ?? col.orderDesktop)
          : col.orderDesktop;
    const hidden =
      viewport === 'mobile'
        ? col.hiddenMobile !== undefined
          ? col.hiddenMobile
          : col.hiddenTablet !== undefined
            ? col.hiddenTablet
            : col.hidden === true
        : viewport === 'tablet'
          ? col.hiddenTablet !== undefined
            ? col.hiddenTablet
            : col.hidden === true
          : col.hiddenDesktop !== undefined
            ? col.hiddenDesktop
            : col.hidden === true;
    return {
      id: col.id,
      index,
      span: Math.max(1, Math.min(LP_ROW_MAX_COLUMNS, Math.round(rawSpan))),
      isSpanOverridden,
      ...(colPadding !== undefined ? { padding: colPadding } : {}),
      bgType: colBgType,
      ...(colBgValue !== undefined ? { bgValue: colBgValue } : {}),
      ...(col.borderRadius !== undefined ? { borderRadius: col.borderRadius } : {}),
      ...(colAlign !== undefined ? { align: colAlign } : {}),
      ...(col.vAlign !== undefined ? { vAlign: col.vAlign } : {}),
      ...(order !== undefined ? { order } : {}),
      hidden,
      locked: col.locked === true,
      ...(col.label !== undefined ? { label: col.label } : {}),
      ...(col.cssClass !== undefined ? { cssClass: col.cssClass } : {}),
      ...(col.cssId !== undefined ? { cssId: col.cssId } : {}),
    };
  });

  return {
    id: row.id,
    mode: hasResponsiveEqualSpanOverride ? 'grid12' : row.mode,
    equalCount,
    gridTemplateColumns,
    gapX,
    gapY,
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    ...(row.widthMode !== undefined ? { widthMode: row.widthMode } : {}),
    ...(row.colStyle !== undefined ? { colStyle: row.colStyle } : {}),
    ...(align !== undefined ? { align } : {}),
    ...(padding !== undefined ? { padding } : {}),
    bgType,
    ...(bgValue !== undefined ? { bgValue } : {}),
    hidden,
    locked,
    columns,
  };
}

/** Collect all row and column IDs in use across all blocks in a spec. */
function collectUsedRowAndColIds(blocks: LandingPageBlock[]): {
  rowIds: Set<string>;
  colIds: Set<string>;
} {
  const rowIds = new Set<string>();
  const colIds = new Set<string>();
  for (const b of blocks) {
    if (b.sectionPlacement?.row?.id) rowIds.add(b.sectionPlacement.row.id);
    if (b.sectionPlacement?.row?.colId) colIds.add(b.sectionPlacement.row.colId);
    const lpRows = (b.style as { lpRows?: unknown } | undefined)?.lpRows;
    if (Array.isArray(lpRows)) {
      for (const r of lpRows) {
        if (r && typeof r === 'object') {
          const row = r as { id?: unknown; columns?: unknown };
          if (typeof row.id === 'string') rowIds.add(row.id);
          if (Array.isArray(row.columns)) {
            for (const c of row.columns) {
              if (c && typeof c === 'object' && typeof (c as { id?: unknown }).id === 'string') {
                colIds.add((c as { id: string }).id);
              }
            }
          }
        }
      }
    }
  }
  return { rowIds, colIds };
}

export function newLpRowId(blocks: LandingPageBlock[], extraUsed?: Set<string>): string {
  const { rowIds } = collectUsedRowAndColIds(blocks);
  for (;;) {
    const id = 'row_' + Math.random().toString(36).slice(2, 10);
    if (!rowIds.has(id) && !extraUsed?.has(id)) return id;
  }
}

export function newLpColumnId(blocks: LandingPageBlock[], extraUsed?: Set<string>): string {
  const { colIds } = collectUsedRowAndColIds(blocks);
  for (;;) {
    const id = 'col_' + Math.random().toString(36).slice(2, 10);
    if (!colIds.has(id) && !extraUsed?.has(id)) return id;
  }
}

export function readSectionLpRows(hostBlock?: LandingPageBlock | null): LpRowConfig[] {
  return sanitizeLpRows((hostBlock?.style as { lpRows?: unknown } | undefined)?.lpRows) || [];
}

export function getLpRowSubtree(rows: LpRowConfig[], rowId: string): LpRowConfig[] {
  const root = rows.find((row) => row.id === rowId);
  if (!root) return [];
  const found = new Set([rowId]),
    columns = new Set(root.columns.map((col) => col.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const row of rows)
      if (!found.has(row.id) && row.parentColId && columns.has(row.parentColId)) {
        found.add(row.id);
        row.columns.forEach((col) => columns.add(col.id));
        changed = true;
      }
  }
  return [root, ...rows.filter((row) => row.id !== rowId && found.has(row.id))];
}

/** Collect all nested rows directly or indirectly inside `colId`, preserving row order. */
export function getLpColumnSubtreeRows(rows: LpRowConfig[], colId: string): LpRowConfig[] {
  const found = new Set<string>();
  const columns = new Set<string>([colId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const row of rows) {
      if (!found.has(row.id) && row.parentColId && columns.has(row.parentColId)) {
        found.add(row.id);
        row.columns.forEach((col) => columns.add(col.id));
        changed = true;
      }
    }
  }
  return rows.filter((row) => found.has(row.id));
}

export function isLpRowPathLocked(host: LandingPageBlock, rowId: string, colId?: string): boolean {
  if (host.locked) return true;
  const rows = readSectionLpRows(host),
    seen = new Set<string>();
  let row = rows.find((row) => row.id === rowId);
  if (colId && row?.columns.find((col) => col.id === colId)?.locked) return true;
  while (row) {
    if (row.locked || seen.has(row.id)) return true;
    seen.add(row.id);
    if (!row.parentColId) break;
    const parentColumnId = row.parentColId;
    const parent = rows.find((r) => r.columns.some((c) => c.id === parentColumnId));
    if (!parent || parent.columns.find((c) => c.id === parentColumnId)?.locked) return true;
    row = parent;
  }
  return false;
}

/** Shared guard for commands acting on a block inside nested Rows/Columns. */
export function isLandingPageBlockPathLocked(spec: LandingPageSpec, blockId: string): boolean {
  const block = spec.blocks.find((candidate) => candidate.id === blockId);
  if (block?.locked) return true;
  const placement = block?.sectionPlacement;
  if (!placement) return false;
  const host = spec.blocks.find((candidate) => candidate.id === placement.sectionId);
  if (!host) return true;
  if (host.locked) return true;
  if (!placement.row) return false;
  const row = placement.row;
  const colId =
    row.colId ||
    readSectionLpRows(host).find((candidate) => candidate.id === row.id)?.columns[row.c]?.id;
  return isLpRowPathLocked(host, row.id, colId);
}

export function writeSectionLpRows(
  hostBlock: LandingPageBlock,
  lpRows: LpRowConfig[],
): LandingPageBlock {
  const style = { ...(hostBlock.style || {}) } as Record<string, unknown>;
  if (lpRows.length) {
    const previous = readSectionLpRows(hostBlock);
    style.lpRows = structuredClone(lpRows).map((r) => {
      const old = previous.find((p) => p.id === r.id);
      const layout = (row: LpRowConfig) => {
        const rest = { ...row };
        delete rest.locked;
        delete rest.label;
        return {
          ...rest,
          columns: row.columns.map((colItem) => {
            const col = { ...colItem };
            delete col.locked;
            delete col.label;
            return col;
          }),
        };
      };
      return old?.nativeFlow === 'preserve' &&
        JSON.stringify(layout(old)) !== JSON.stringify(layout(r))
        ? { ...r, nativeFlow: 'custom' }
        : r;
    });
    // A nested explicit/custom Row cannot render inside a preserved native wrapper.
    // Activate its ancestors in the same transaction; label/lock-only edits stay passive.
    const rows = style.lpRows as LpRowConfig[];
    let changed = true;
    while (changed) {
      changed = false;
      for (const child of rows) {
        if (!child.parentColId || child.nativeFlow === 'preserve') continue;
        const parent = rows.find((r) => r.columns.some((c) => c.id === child.parentColId));
        if (parent?.nativeFlow === 'preserve') {
          parent.nativeFlow = 'custom';
          changed = true;
        }
      }
    }
  } else {
    delete style.lpRows;
  }
  return {
    ...hostBlock,
    style: style as LandingPageBlock['style'],
  };
}

export function getLpRowPreset(presetId: LpRowPresetId): LpRowPreset {
  return LP_ROW_PRESETS.find((p) => p.id === presetId) || LP_ROW_PRESETS[0]!;
}

export function createLpRowConfig(
  blocks: LandingPageBlock[],
  presetId: LpRowPresetId | LpRowLayoutDefinition,
  options?: {
    anchor?: LandingPageSectionPlacement['anchor'];
    edge?: 'before' | 'after';
    columnIndex?: number;
    label?: string;
  },
): LpRowConfig {
  const preset = resolveLpRowShape(presetId);
  const extraColIds = new Set<string>();
  const rowId = newLpRowId(blocks);
  const columns: LpRowColumnConfig[] = preset.spans.map((spanDesktop) => {
    const colId = newLpColumnId(blocks, extraColIds);
    extraColIds.add(colId);
    return { id: colId, spanDesktop };
  });
  return {
    id: rowId,
    anchor: options?.anchor || { kind: 'end' },
    edge: options?.edge || 'after',
    ...(options?.columnIndex !== undefined ? { columnIndex: options.columnIndex } : {}),
    mode: preset.mode,
    ...(preset.mode === 'equal' ? { equalCount: preset.equalCount ?? columns.length } : {}),
    columns,
    ...(preset.colStyle ? { colStyle: preset.colStyle } : {}),
    ...(preset.widthMode ? { widthMode: preset.widthMode } : {}),
    gapX: LP_ROW_DEFAULT_GAP_X,
    gapY: LP_ROW_DEFAULT_GAP_Y,
    ...(options?.label ? { label: options.label } : {}),
  };
}

export function createCustomLpRowConfig(
  blocks: LandingPageBlock[],
  spans: number[],
  options?: { mode?: LpRowMode; label?: string },
): LpRowConfig {
  return createLpRowConfig(
    blocks,
    { mode: options?.mode || 'grid12', spans },
    { label: options?.label },
  );
}

export function previewCustomLpRowLayout(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  spans: number[],
  options?: { mode?: LpRowMode },
): LpRowReducePreview {
  return previewReduceRowPreset(blocks, hostId, rowId, { mode: options?.mode || 'grid12', spans });
}

export function applyCustomSpansToRow(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  spans: number[],
  options?: { mode?: LpRowMode; confirmReduce?: boolean },
): LandingPageBlock[] {
  const host = blocks.find((b) => b.id === hostId && !b.sectionPlacement);
  const row = readSectionLpRows(host).find((r) => r.id === rowId);
  if (row?.columns.some((c) => c.locked)) throw Error('Có cột đang khóa, chưa đổi bố cục.');
  return applyRowPresetToSectionBlocks(
    blocks,
    hostId,
    rowId,
    { mode: options?.mode || 'grid12', spans },
    options,
  );
}

export function applyCustomLpRowLayout(
  spec: LandingPageSpec,
  hostId: string,
  rowId: string,
  spans: number[],
  options?: { mode?: LpRowMode; confirmReduce?: boolean },
): LandingPageSpec {
  if ((spec.meta as { rowLayoutDisabled?: unknown } | undefined)?.rowLayoutDisabled === true)
    throw Error('Tính năng chỉnh sửa Row/Column đang bị khóa.');
  return { ...spec, blocks: applyCustomSpansToRow(spec.blocks, hostId, rowId, spans, options) };
}

/** Resolve which column index inside `row` owns `block`. */
export function resolveChildColumnIndex(block: LandingPageBlock, row?: LpRowConfig): number {
  const r = block.sectionPlacement?.row;
  if (!r) return 0;
  if (row && r.colId) {
    const idx = row.columns.findIndex((c) => c.id === r.colId);
    if (idx >= 0) return idx;
  }
  return Math.max(0, Math.min(LP_ROW_MAX_COLUMNS - 1, r.c));
}

export function getRowChildrenByColumn(
  blocks: LandingPageBlock[],
  hostId: string,
  row: LpRowConfig,
): Map<number, LandingPageBlock[]> {
  const byCol = new Map<number, LandingPageBlock[]>();
  for (let i = 0; i < row.columns.length; i++) byCol.set(i, []);
  for (const b of blocks) {
    const p = b.sectionPlacement;
    if (!p || p.sectionId !== hostId || p.row?.id !== row.id) continue;
    const colIdx = Math.min(row.columns.length - 1, Math.max(0, resolveChildColumnIndex(b, row)));
    const bucket = byCol.get(colIdx) || [];
    bucket.push(b);
    byCol.set(colIdx, bucket);
  }
  return byCol;
}

export function appendRowToSectionBlocks(
  blocks: LandingPageBlock[],
  hostId: string,
  presetId: LpRowPresetId | LpRowLayoutDefinition,
  options?: {
    anchor?: LandingPageSectionPlacement['anchor'];
    edge?: 'before' | 'after';
    afterRowId?: string;
    label?: string;
    parentColId?: string;
  },
): { blocks: LandingPageBlock[]; row: LpRowConfig } {
  const hostIdx = blocks.findIndex((b) => b.id === hostId && !b.sectionPlacement);
  if (hostIdx < 0) throw Error('Section đích không còn tồn tại.');
  const host = blocks[hostIdx]!;
  if (host.locked) throw Error('Section đang bị khóa, không thể thêm Row.');
  const existing = readSectionLpRows(host);
  const parent = options?.parentColId
    ? existing.find((r) => r.columns.some((c) => c.id === options.parentColId))
    : undefined;
  if (options?.parentColId && !parent) throw Error('Cột cha không còn tồn tại.');
  if (parent && isLpRowPathLocked(host, parent.id, options?.parentColId))
    throw Error('Cột cha hoặc hàng tổ tiên đang bị khóa.');
  const newRow = createLpRowConfig(blocks, presetId, {
    anchor: options?.anchor || parent?.anchor,
    edge: options?.edge || parent?.edge,
    ...(parent?.columnIndex !== undefined ? { columnIndex: parent.columnIndex } : {}),
    label: options?.label,
  });
  if (options?.parentColId) newRow.parentColId = options.parentColId;
  let nextRows: LpRowConfig[];
  if (options?.afterRowId) {
    const pos = existing.findIndex((r) => r.id === options.afterRowId);
    if (pos >= 0) {
      nextRows = existing.slice();
      nextRows.splice(pos + 1, 0, newRow);
    } else {
      nextRows = [...existing, newRow];
    }
  } else if (options?.anchor?.kind === 'end' && options?.edge === 'before') {
    nextRows = [newRow, ...existing];
  } else {
    nextRows = [...existing, newRow];
  }
  const nextBlocks = blocks.slice();
  nextBlocks[hostIdx] = writeSectionLpRows(host, nextRows);
  return { blocks: nextBlocks, row: newRow };
}

export type LpRowReducePreview = {
  requiresConfirm: boolean;
  rowId: string;
  fromCount: number;
  toCount: number;
  targetColIndex: number;
  targetColId: string;
  removedColumns: Array<{ index: number; colId: string; blockIds: string[]; rowIds?: string[] }>;
  movedBlockIds: string[];
  movedRowIds?: string[];
  summary: string;
};

/**
 * Preview column count & content redistribution (`D03`) when applying a preset to an existing Row.
 */
export function previewReduceRowPreset(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  presetId: LpRowPresetId | LpRowLayoutDefinition,
): LpRowReducePreview {
  const host = blocks.find((b) => b.id === hostId && !b.sectionPlacement);
  if (!host) throw Error('Section đích không còn tồn tại.');
  const rows = readSectionLpRows(host);
  const row = rows.find((r) => r.id === rowId);
  if (!row) throw Error('Row không còn tồn tại.');
  const preset = resolveLpRowShape(presetId);
  const fromCount = row.columns.length;
  const toCount = preset.spans.length;
  const targetColIndex = toCount - 1;
  const targetColId = row.columns[targetColIndex]?.id || '';
  if (toCount >= fromCount) {
    return {
      requiresConfirm: false,
      rowId,
      fromCount,
      toCount,
      targetColIndex,
      targetColId,
      removedColumns: [],
      movedBlockIds: [],
      movedRowIds: [],
      summary: `Chuyển Row từ ${fromCount} cột sang ${toCount} cột.`,
    };
  }
  const byCol = getRowChildrenByColumn(blocks, hostId, row);
  const removedColumns: Array<{
    index: number;
    colId: string;
    blockIds: string[];
    rowIds?: string[];
  }> = [];
  const movedBlockIds: string[] = [];
  const movedRowIds: string[] = [];
  for (let i = toCount; i < fromCount; i++) {
    const col = row.columns[i]!;
    const colBlocks = byCol.get(i) || [];
    const blockIds = colBlocks.map((b) => b.id);
    const childRowIds = rows.filter((r) => r.parentColId === col.id).map((r) => r.id);
    removedColumns.push({
      index: i,
      colId: col.id,
      blockIds,
      ...(childRowIds.length ? { rowIds: childRowIds } : {}),
    });
    movedBlockIds.push(...blockIds);
    movedRowIds.push(...childRowIds);
  }
  const movedNative = row.columns.slice(toCount).flatMap((c) => c.nativeSlots || []);
  const requiresConfirm =
    movedBlockIds.length > 0 || movedRowIds.length > 0 || movedNative.length > 0;
  const movedParts: string[] = [];
  if (movedBlockIds.length > 0) movedParts.push(`${movedBlockIds.length} phần tử`);
  if (movedRowIds.length > 0) movedParts.push(`${movedRowIds.length} hàng con`);
  if (movedNative.length > 0) movedParts.push(`${movedNative.length} nội dung có sẵn`);
  const summary = requiresConfirm
    ? `Giảm từ ${fromCount} cột xuống ${toCount} cột sẽ chuyển ${movedParts.join(' và ')} ở cột ${toCount + 1}..${fromCount} vào cuối cột ${toCount}.`
    : `Giảm từ ${fromCount} cột rỗng xuống ${toCount} cột.`;
  return {
    requiresConfirm,
    rowId,
    fromCount,
    toCount,
    targetColIndex,
    targetColId,
    removedColumns,
    movedBlockIds,
    movedRowIds,
    summary,
  };
}

/**
 * Apply preset to an existing Row atomically.
 * - Preserves surviving columns' IDs, content order, actions, and CRM fields.
 * - When shrinking with overflow content, requires `confirmReduce: true` (`D03`) and appends overflow
 *   elements onto the end of the last surviving column (`C2 = [...C2, ...C3]`).
 */
export function applyRowPresetToSectionBlocks(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  presetId: LpRowPresetId | LpRowLayoutDefinition,
  options?: { confirmReduce?: boolean },
): LandingPageBlock[] {
  const hostIdx = blocks.findIndex((b) => b.id === hostId && !b.sectionPlacement);
  if (hostIdx < 0) throw Error('Section đích không còn tồn tại.');
  const host = blocks[hostIdx]!;
  if (host.locked) throw Error('Section đang bị khóa.');
  const rows = readSectionLpRows(host);
  const rowIdx = rows.findIndex((r) => r.id === rowId);
  if (rowIdx < 0) throw Error('Row không còn tồn tại.');
  const row = rows[rowIdx]!;
  if (isLpRowPathLocked(host, row.id)) throw Error('Row hoặc cột tổ tiên đang bị khóa.');
  // Presets can resize/remove columns or clear their responsive overrides. Keep
  // the same lock contract as custom spans, including late picker callbacks.
  if (row.columns.some((c) => c.locked)) throw Error('Có cột đang khóa, chưa đổi bố cục.');

  const preview = previewReduceRowPreset(blocks, hostId, rowId, presetId);
  if (preview.requiresConfirm && !options?.confirmReduce) {
    throw Error(preview.summary);
  }

  const preset = resolveLpRowShape(presetId);
  const extraColIds = new Set<string>(row.columns.map((c) => c.id));
  const nextColumns: LpRowColumnConfig[] = preset.spans.map((spanDesktop, idx) => {
    const existingCol = row.columns[idx];
    if (existingCol) {
      return {
        ...existingCol,
        spanDesktop,
        // Clear stale tablet/mobile overrides only if switching to incompatible column count so responsive fallback follows D04 cleanly
        ...(row.columns.length !== preset.spans.length
          ? { spanTablet: undefined, spanMobile: undefined }
          : {}),
      };
    }
    const newColId = newLpColumnId(blocks, extraColIds);
    extraColIds.add(newColId);
    return { id: newColId, spanDesktop };
  });

  const nextRow: LpRowConfig = {
    ...row,
    mode: preset.mode,
    ...(preset.colStyle ? { colStyle: preset.colStyle } : {}),
    ...(preset.widthMode ? { widthMode: preset.widthMode } : {}),
    ...(preset.mode === 'equal'
      ? { equalCount: preset.equalCount ?? nextColumns.length }
      : { equalCount: undefined }),
    columns: nextColumns,
  };
  if (nextRow.equalCount === undefined) delete nextRow.equalCount;

  const targetColIdx = nextColumns.length - 1;
  const targetColId = nextColumns[targetColIdx]!.id;
  const movedNative = row.columns.slice(nextColumns.length).flatMap((c) => c.nativeSlots || []);
  // Materialize each source column's effective render order BEFORE moving its
  // content. Explicit flowOrder alone omits implicit native/Element/Row tokens,
  // which would otherwise be appended after the overflow on the next render.
  const effectiveOrder = (col: LpRowColumnConfig, index: number): string[] => {
    const available = [
      ...(col.nativeSlots || []).map((slot) => `native:${slot}`),
      ...blocks
        .filter(
          (b) =>
            b.sectionPlacement?.sectionId === hostId &&
            b.sectionPlacement.row?.id === rowId &&
            resolveChildColumnIndex(b, row) === index,
        )
        .map((b) => `element:${b.id}`),
      ...rows.filter((r) => r.parentColId === col.id && !r.nativeAnchor).map((r) => `row:${r.id}`),
    ];
    return [
      ...new Set([
        ...(col.flowOrder || []).filter((token) => available.includes(token)),
        ...available,
      ]),
    ];
  };
  if (row.columns.length > nextColumns.length)
    nextColumns[targetColIdx] = {
      ...nextColumns[targetColIdx]!,
      flowOrder: [
        ...new Set(
          row.columns
            .slice(targetColIdx)
            .flatMap((col, offset) => effectiveOrder(col, targetColIdx + offset)),
        ),
      ],
    };
  if (movedNative.length)
    nextColumns[targetColIdx] = {
      ...nextColumns[targetColIdx]!,
      nativeSlots: [
        ...new Set([...(nextColumns[targetColIdx]!.nativeSlots || []), ...movedNative]),
      ],
    };
  const removedColIdSet = new Set(row.columns.slice(nextColumns.length).map((c) => c.id));
  const nextRows = rows.map((r, i) => {
    if (i === rowIdx) return nextRow;
    if (r.parentColId && removedColIdSet.has(r.parentColId)) {
      return { ...r, parentColId: targetColId };
    }
    return r;
  });

  const overflowSet = new Set(preview.movedBlockIds);

  // Build next blocks list: update host lpRows, remap remaining blocks' row.colId, move overflow blocks in order after target column's existing members
  const overflowBlocks: LandingPageBlock[] = [];
  const baseBlocks: LandingPageBlock[] = [];
  for (let i = 0; i < blocks.length; i++) {
    if (i === hostIdx) {
      baseBlocks.push(writeSectionLpRows(host, nextRows));
      continue;
    }
    const b = blocks[i]!;
    if (overflowSet.has(b.id)) {
      const p = b.sectionPlacement!;
      overflowBlocks.push({
        ...b,
        sectionPlacement: {
          ...p,
          row: { id: rowId, c: targetColIdx, colId: targetColId },
        },
      });
      continue;
    }
    const p = b.sectionPlacement;
    if (p && p.sectionId === hostId && p.row?.id === rowId) {
      const resolvedIdx = resolveChildColumnIndex(b, row);
      const boundedIdx = Math.min(targetColIdx, Math.max(0, resolvedIdx));
      const colId = nextColumns[boundedIdx]!.id;
      baseBlocks.push({
        ...b,
        sectionPlacement: {
          ...p,
          row: { id: rowId, c: boundedIdx, colId },
        },
      });
      continue;
    }
    baseBlocks.push(b);
  }

  if (!overflowBlocks.length) return baseBlocks;

  // Insert overflow blocks right after the last member of target column (or after last member of the row, or after host section)
  let insertAfter = -1;
  for (let i = 0; i < baseBlocks.length; i++) {
    const p = baseBlocks[i]!.sectionPlacement;
    if (p && p.sectionId === hostId && p.row?.id === rowId && p.row.c === targetColIdx) {
      insertAfter = i;
    }
  }
  if (insertAfter < 0) {
    for (let i = 0; i < baseBlocks.length; i++) {
      const p = baseBlocks[i]!.sectionPlacement;
      if (p && p.sectionId === hostId && p.row?.id === rowId) {
        insertAfter = i;
      }
    }
  }
  if (insertAfter < 0) {
    insertAfter = baseBlocks.findIndex((b) => b.id === hostId);
  }
  baseBlocks.splice(insertAfter + 1, 0, ...overflowBlocks);
  return baseBlocks;
}

export function addColumnToLpRow(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  afterIndex?: number,
): { blocks: LandingPageBlock[]; colId: string; colIndex: number } {
  const hostIdx = blocks.findIndex((b) => b.id === hostId && !b.sectionPlacement);
  if (hostIdx < 0) throw Error('Section đích không còn tồn tại.');
  const host = blocks[hostIdx]!;
  if (host.locked) throw Error('Section đang bị khóa.');
  const rows = readSectionLpRows(host);
  const rowIdx = rows.findIndex((r) => r.id === rowId);
  if (rowIdx < 0) throw Error('Row không còn tồn tại.');
  const row = rows[rowIdx]!;
  if (isLpRowPathLocked(host, row.id)) throw Error('Row hoặc cột tổ tiên đang bị khóa.');
  if (row.columns.length >= LP_ROW_MAX_COLUMNS) {
    throw Error(`Hàng này đã đạt tối đa ${LP_ROW_MAX_COLUMNS} cột.`);
  }

  const insertAt =
    afterIndex !== undefined
      ? Math.max(0, Math.min(row.columns.length, afterIndex + 1))
      : row.columns.length;
  const colId = newLpColumnId(blocks);

  const usedSum = row.columns.reduce((acc, c) => acc + c.spanDesktop, 0);
  const remaining = LP_ROW_MAX_COLUMNS - usedSum;
  const newCount = row.columns.length + 1;
  const newSpan =
    row.mode === 'equal'
      ? Math.max(1, Math.floor(LP_ROW_MAX_COLUMNS / newCount))
      : remaining > 0
        ? Math.min(remaining, 4)
        : 3;

  const nextColumns = row.columns.slice();
  nextColumns.splice(insertAt, 0, { id: colId, spanDesktop: newSpan });

  const nextRow: LpRowConfig = {
    ...row,
    ...(row.mode === 'equal' ? { equalCount: newCount } : {}),
    columns: nextColumns,
  };
  const nextRows = rows.slice();
  nextRows[rowIdx] = nextRow;

  const nextBlocks = blocks.map((b, i) => {
    if (i === hostIdx) return writeSectionLpRows(host, nextRows);
    const p = b.sectionPlacement;
    if (!p || p.sectionId !== hostId || p.row?.id !== rowId) return b;
    const prevIdx = resolveChildColumnIndex(b, row);
    const nextIdx = prevIdx >= insertAt ? prevIdx + 1 : prevIdx;
    const nextColId = p.row!.colId || row.columns[prevIdx]?.id;
    return nextIdx !== p.row!.c || nextColId !== p.row!.colId
      ? {
          ...b,
          sectionPlacement: {
            ...p,
            row: { id: rowId, c: nextIdx, ...(nextColId ? { colId: nextColId } : {}) },
          },
        }
      : b;
  });

  return { blocks: nextBlocks, colId, colIndex: insertAt };
}

export function resizeRowColumnPair(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  leftIndex: number,
  rightIndex: number,
  deltaSpan: number,
  viewport: LpViewportMode = 'desktop',
): LandingPageBlock[] {
  if (!Number.isFinite(deltaSpan) || Math.round(deltaSpan) === 0) return blocks;
  const hostIdx = blocks.findIndex((b) => b.id === hostId && !b.sectionPlacement);
  if (hostIdx < 0) return blocks;
  const host = blocks[hostIdx]!;
  if (host.locked) throw Error('Section đang bị khóa.');
  const rows = readSectionLpRows(host);
  const rowIdx = rows.findIndex((r) => r.id === rowId);
  if (rowIdx < 0) return blocks;
  const row = rows[rowIdx]!;
  if (isLpRowPathLocked(host, row.id)) throw Error('Row hoặc cột tổ tiên đang bị khóa.');
  const leftCol = row.columns[leftIndex];
  const rightCol = row.columns[rightIndex];
  if (!leftCol || !rightCol || leftIndex === rightIndex) return blocks;
  if (leftCol.locked || rightCol.locked)
    throw Error('Cột đang bị khóa, không thể thay đổi độ rộng.');

  const getSpan = (col: LpRowColumnConfig, idx: number) =>
    viewport === 'desktop'
      ? col.spanDesktop
      : viewport === 'tablet'
        ? col.spanTablet !== undefined
          ? col.spanTablet
          : resolveDefaultColumnSpanForViewport(row.columns.length, idx, col.spanDesktop, 'tablet')
        : col.spanMobile !== undefined
          ? col.spanMobile
          : resolveDefaultColumnSpanForViewport(row.columns.length, idx, col.spanDesktop, 'mobile');

  const curLeft = getSpan(leftCol, leftIndex);
  const curRight = getSpan(rightCol, rightIndex);
  const pairSum = curLeft + curRight;
  if (pairSum < 2) return blocks;
  const targetLeft = Math.max(
    1,
    Math.min(Math.min(LP_ROW_MAX_COLUMNS, pairSum - 1), curLeft + Math.round(deltaSpan)),
  );
  const targetRight = Math.max(1, Math.min(LP_ROW_MAX_COLUMNS, pairSum - targetLeft));
  if (targetLeft === curLeft && targetRight === curRight) return blocks;

  const updateSpan = (col: LpRowColumnConfig, nextSpan: number): LpRowColumnConfig => {
    if (viewport === 'tablet') return { ...col, spanTablet: nextSpan };
    if (viewport === 'mobile') return { ...col, spanMobile: nextSpan };
    return { ...col, spanDesktop: nextSpan };
  };

  const nextColumns = row.columns.map((c, i) =>
    i === leftIndex ? updateSpan(c, targetLeft) : i === rightIndex ? updateSpan(c, targetRight) : c,
  );
  const nextRows = rows.slice();
  nextRows[rowIdx] = {
    ...row,
    mode: 'grid12',
    columns: nextColumns,
  };
  delete nextRows[rowIdx]!.equalCount;

  const nextBlocks = blocks.slice();
  nextBlocks[hostIdx] = writeSectionLpRows(host, nextRows);
  return nextBlocks;
}

export function setRowColumnSpan(
  blocks: LandingPageBlock[],
  hostId: string,
  rowId: string,
  colId: string,
  span: number | undefined,
  viewport: LpViewportMode = 'desktop',
): LandingPageBlock[] {
  if (span === undefined) {
    if (viewport === 'desktop') throw Error('Span Desktop phải là số nguyên từ 1 đến 12.');
  } else if (
    typeof span !== 'number' ||
    !Number.isInteger(span) ||
    span < 1 ||
    span > LP_ROW_MAX_COLUMNS
  ) {
    throw Error(`Span cột phải là số nguyên từ 1 đến ${LP_ROW_MAX_COLUMNS}.`);
  }

  const hostIdx = blocks.findIndex((b) => b.id === hostId && !b.sectionPlacement);
  if (hostIdx < 0) throw Error('Section không còn tồn tại.');
  const host = blocks[hostIdx]!;
  if (host.locked) throw Error('Section đang bị khóa.');
  const rows = readSectionLpRows(host);
  const rowIdx = rows.findIndex((r) => r.id === rowId);
  if (rowIdx < 0) throw Error('Row không còn tồn tại.');
  const row = rows[rowIdx]!;
  if (isLpRowPathLocked(host, row.id, colId)) throw Error('Row hoặc cột tổ tiên đang bị khóa.');
  const colIdx = row.columns.findIndex((c) => c.id === colId);
  if (colIdx < 0) throw Error('Cột không còn tồn tại.');

  const nextColumns = row.columns.map((c, i) => {
    if (i !== colIdx) return c;
    if (viewport === 'desktop') return { ...c, spanDesktop: span! };
    if (viewport === 'tablet') {
      const next = { ...c };
      if (span === undefined) delete next.spanTablet;
      else next.spanTablet = span;
      return next;
    }
    const next = { ...c };
    if (span === undefined) delete next.spanMobile;
    else next.spanMobile = span;
    return next;
  });

  const nextRows = rows.slice();
  nextRows[rowIdx] = {
    ...row,
    ...(viewport === 'desktop' ? { mode: 'grid12' as LpRowMode, equalCount: undefined } : {}),
    columns: nextColumns,
  };
  if (nextRows[rowIdx]!.mode === 'grid12') delete nextRows[rowIdx]!.equalCount;

  const nextBlocks = blocks.slice();
  nextBlocks[hostIdx] = writeSectionLpRows(host, nextRows);
  return nextBlocks;
}

export function remapLpRowsForClone(
  lpRows: unknown,
  usedRowIds?: Set<string>,
  usedColIds?: Set<string>,
): {
  lpRows: LpRowConfig[] | undefined;
  rowIdMap: Map<string, string>;
  colIdMap: Map<string, string>;
} {
  const sanitized = sanitizeLpRows(lpRows);
  const rowIdMap = new Map<string, string>();
  const colIdMap = new Map<string, string>();
  if (!sanitized || !sanitized.length) return { lpRows: undefined, rowIdMap, colIdMap };
  const rowSeen = new Set<string>(usedRowIds);
  const colSeen = new Set<string>(usedColIds);

  const allocRowId = () => {
    for (;;) {
      const id = 'row_' + Math.random().toString(36).slice(2, 10);
      if (!rowSeen.has(id)) {
        rowSeen.add(id);
        return id;
      }
    }
  };
  const allocColId = () => {
    for (;;) {
      const id = 'col_' + Math.random().toString(36).slice(2, 10);
      if (!colSeen.has(id)) {
        colSeen.add(id);
        return id;
      }
    }
  };

  const remapped: LpRowConfig[] = sanitized.map((row) => {
    const newRowId = allocRowId();
    rowIdMap.set(row.id, newRowId);
    const nextCols = row.columns.map((col) => {
      const newColId = allocColId();
      colIdMap.set(col.id, newColId);
      const nextCol: LpRowColumnConfig = { ...col, id: newColId };
      delete nextCol.cssId;
      return nextCol;
    });
    const nextRow: LpRowConfig = { ...row, id: newRowId, columns: nextCols };
    delete nextRow.cssId;
    return nextRow;
  });

  for (const row of remapped) {
    if (row.parentColId) row.parentColId = colIdMap.get(row.parentColId) || row.parentColId;
    for (const col of row.columns)
      if (col.flowOrder)
        col.flowOrder = col.flowOrder.map((t) =>
          t.startsWith('row:') ? 'row:' + (rowIdMap.get(t.slice(4)) || t.slice(4)) : t,
        );
  }

  return { lpRows: remapped, rowIdMap, colIdMap };
}

/** Slot identity: everything but the row (legacy key == JSON of the whole placement). */
export function sectionSlotKey(p: LandingPageSectionPlacement): string {
  if (!p.row) return JSON.stringify(p);
  const rest: LandingPageSectionPlacement = { ...p };
  delete rest.row;
  return JSON.stringify(rest);
}

function sameRow(b: LandingPageBlock, slot: string, rowId: string): boolean {
  const p = b.sectionPlacement;
  return Boolean(p?.row && p.row.id === rowId && sectionSlotKey(p) === slot);
}

/** Distinct used columns of a row, ascending — the rendered column order. */
export function sectionRowColumns(
  blocks: LandingPageBlock[],
  placement: LandingPageSectionPlacement,
): number[] {
  if (!placement.row) return [0];
  const slot = sectionSlotKey(placement);
  const cols = new Set<number>();
  for (const b of blocks)
    if (sameRow(b, slot, placement.row.id)) cols.add(b.sectionPlacement!.row!.c);
  return [...cols].sort((a, b) => a - b);
}

function newRowId(blocks: LandingPageBlock[]): string {
  return newLpRowId(blocks);
}

function stripFree(block: LandingPageBlock): LandingPageBlock {
  const rest: Record<string, unknown> = { ...(block as Record<string, unknown>) };
  delete rest.freeLayout;
  delete rest.responsiveFreeLayout;
  delete rest.positionMode;
  const style = { ...((rest.style as Record<string, unknown> | undefined) || {}) };
  for (const k of ['lpCanvasAbsolute', 'lpCanvasX', 'lpCanvasY']) delete style[k];
  return { ...rest, style } as LandingPageBlock;
}

/**
 * Place `block` (new or moved; must NOT be in `blocks`) relative to `op.refId`.
 * Pure: returns a new array; only the target row's members change. Throws a user-facing
 * Vietnamese message when the drop is not allowed.
 */
export function placeInSectionRow(
  blocks: LandingPageBlock[],
  block: LandingPageBlock,
  op: LandingPageSectionRowOp,
): LandingPageBlock[] {
  if (blocks.some((b) => b.id === block.id)) throw Error('Element đã tồn tại ở vị trí khác.');
  const refIndex = blocks.findIndex((b) => b.id === op.refId);
  const ref = blocks[refIndex];
  if (!ref?.sectionPlacement) throw Error('Vị trí thả không còn tồn tại. Hãy kéo lại.');
  let list = blocks.slice();
  let refPlacement = ref.sectionPlacement;
  // Opt-in: the reference element joins a row only when the user builds one next to it.
  if (!refPlacement.row) {
    refPlacement = { ...refPlacement, row: { id: newRowId(list), c: 0 } };
    list[refIndex] = { ...ref, sectionPlacement: refPlacement };
  }
  const slot = sectionSlotKey(refPlacement);
  const rowId = refPlacement.row!.id;
  const base: LandingPageSectionPlacement = { ...refPlacement };
  delete base.row;
  const memberIdx = list.map((b, i) => (sameRow(b, slot, rowId) ? i : -1)).filter((i) => i >= 0);
  const first = memberIdx[0]!;
  const last = memberIdx[memberIdx.length - 1]!;
  let row: LandingPageSectionRowRef;
  let at: number;
  if (op.kind === 'column') {
    const cols = sectionRowColumns(list, refPlacement);
    if (cols.length >= LP_ROW_MAX_COLUMNS) throw Error(`Hàng này đã đủ ${LP_ROW_MAX_COLUMNS} cột.`);
    const rank = cols.indexOf(refPlacement.row!.c);
    const insertAt = op.side === 'left' ? rank : rank + 1;
    // Also insert column into explicit host.style.lpRows if that row is tracked there
    const hostIdx = list.findIndex((b) => b.id === refPlacement.sectionId && !b.sectionPlacement);
    if (hostIdx >= 0) {
      const host = list[hostIdx]!;
      const rows = readSectionLpRows(host);
      const explicitRowIdx = rows.findIndex((r) => r.id === rowId);
      if (explicitRowIdx >= 0) {
        const res = addColumnToLpRow(list, host.id, rowId, rank - (op.side === 'left' ? 1 : 0));
        list = res.blocks;
        row = { id: rowId, c: res.colIndex, colId: res.colId };
        at = last + 1;
        const placed = {
          ...stripFree(block),
          sectionPlacement: { ...base, row },
        } as LandingPageBlock;
        list.splice(at, 0, placed);
        return list;
      }
    }
    // Legacy row without host lpRows: compact 0..n-1 and open gap at insertAt
    list = list.map((b) => {
      if (!sameRow(b, slot, rowId)) return b;
      const p = b.sectionPlacement!;
      const r = cols.indexOf(p.row!.c);
      const c = r >= insertAt ? r + 1 : r;
      return c === p.row!.c
        ? b
        : {
            ...b,
            sectionPlacement: {
              ...p,
              row: { id: rowId, c, ...(p.row!.colId ? { colId: p.row!.colId } : {}) },
            },
          };
    });
    row = { id: rowId, c: insertAt };
    at = last + 1;
  } else if (op.kind === 'stack') {
    row = {
      id: rowId,
      c: refPlacement.row!.c,
      ...(refPlacement.row!.colId ? { colId: refPlacement.row!.colId } : {}),
    };
    at = op.edge === 'before' ? refIndex : refIndex + 1;
  } else {
    row = { id: newRowId(list), c: 0 };
    at = op.edge === 'before' ? first : last + 1;
  }
  const placed = { ...stripFree(block), sectionPlacement: { ...base, row } } as LandingPageBlock;
  list.splice(at, 0, placed);
  return list;
}

/** Move an existing section element into a row position (one transaction for undo/redo). */
export function moveIntoSectionRow(
  blocks: LandingPageBlock[],
  id: string,
  op: LandingPageSectionRowOp,
): LandingPageBlock[] {
  const el = blocks.find((b) => b.id === id);
  if (!el?.sectionPlacement) throw Error('Element không còn tồn tại.');
  if (op.refId === id) return blocks;
  return placeInSectionRow(
    blocks.filter((b) => b.id !== id),
    el,
    op,
  );
}
