import type { LandingPageBlock, LandingPageSpec } from './landing-page-types';
import {
  readSectionLpRows,
  writeSectionLpRows,
  isLpNativeSlot,
  type LpRowConfig,
} from './landing-page-section-rows';

export type LpNativeSlot = {
  key: string;
  kind:
    | 'text'
    | 'heading'
    | 'image'
    | 'button'
    | 'form'
    | 'video'
    | 'countdown'
    | 'item'
    | 'plan'
    | 'logo'
    | 'menu'
    | 'html';
  label: string;
  field?: string;
  children?: LpNativeSlot[];
};
const text = (v: unknown) =>
  typeof v === 'string'
    ? v
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';
const short = (v: unknown, fallback: string) => text(v).slice(0, 50) || fallback;

/** Pure description of native content. No HTML, actions, field values or ownership are copied. */
function describeNativeSlots(block: LandingPageBlock): LpNativeSlot[] {
  const b = block as unknown as Record<string, unknown>,
    out: LpNativeSlot[] = [];
  const add = (key: string, kind: LpNativeSlot['kind'], label: string, field?: string) =>
    out.push({ key, kind, label, ...(field ? { field } : {}) });
  if (block.type === 'Header') {
    if (b.logoText || b.logoUrl || b.brandName)
      add('logo', 'logo', short(b.logoText || b.brandName, 'Logo'));
    add('menu', 'menu', 'Menu điều hướng');
  }
  for (const field of (block.type === 'Hero'
    ? ['body', 'headline', 'subheadline']
    : ['headline', 'subheadline', 'body']) as Array<'headline' | 'subheadline' | 'body'>)
    if (
      text(b[field]) &&
      (field !== 'body' || ['Hero', 'CTA', 'Guarantee', 'Footer'].includes(block.type))
    )
      add(field, field === 'headline' ? 'heading' : 'text', short(b[field], field), field);
  if (
    ['Header', 'Hero', 'CTA', 'Guarantee', 'Footer'].includes(block.type) &&
    typeof b.imageUrl === 'string' &&
    b.imageUrl.trim()
  )
    add('image', 'image', 'Hình ảnh chính');
  if (['Header', 'Hero', 'CTA', 'Guarantee', 'Footer'].includes(block.type) && text(b.ctaLabel))
    add('cta', 'button', short(b.ctaLabel, 'Nút bấm'), 'ctaLabel');
  if (Array.isArray(b.trustPoints))
    b.trustPoints.forEach((point, i) => {
      if (text(point))
        add('trustPoint:' + i, 'text', short(point, 'Điểm nổi bật'), 'trustPoint:' + i);
    });
  if (block.type === 'LeadForm') add('form', 'form', 'Biểu mẫu');
  if (block.type === 'Countdown') add('countdown', 'countdown', 'Đồng hồ đếm ngược');
  if (block.type === 'Video') add('video', 'video', 'Trình phát video');
  const listTypes = [
    'Benefits',
    'Features',
    'Gallery',
    'Process',
    'Testimonials',
    'FAQ',
    'Product',
    'Speaker',
  ];
  if (listTypes.includes(block.type) && Array.isArray(b.items))
    b.items.forEach((raw, index) => {
      if (!raw || typeof raw !== 'object') return;
      const item = raw as Record<string, unknown>,
        id = String(item.id || 'item_' + index),
        children: LpNativeSlot[] = [];
      for (const [field, prefix, kind, label] of [
        ['imageUrl', 'itemImage', 'image', 'Ảnh'],
        ['title', 'itemTitle', 'heading', 'Tiêu đề'],
        ['description', 'itemDesc', 'text', 'Mô tả'],
        ['question', 'itemQuestion', 'heading', 'Câu hỏi'],
        ['answer', 'itemAnswer', 'text', 'Trả lời'],
        ['quote', 'itemQuote', 'text', 'Nội dung'],
        ['author', 'itemAuthor', 'text', 'Khách hàng'],
      ] as const)
        if (text(item[field]))
          children.push({
            key: prefix + ':' + id,
            kind,
            label: short(item[field], label),
            field: prefix + ':' + id,
          });
      out.push({
        key: 'item:' + id,
        kind: 'item',
        label: short(
          item.title || item.question || item.author || item.caption,
          'Mục ' + (index + 1),
        ),
        children,
      });
    });
  if (block.type === 'Pricing' && Array.isArray(b.plans)) {
    const plans: LpNativeSlot[] = [];
    b.plans.forEach((raw, index) => {
      if (!raw || typeof raw !== 'object') return;
      const p = raw as Record<string, unknown>,
        id = String(p.id || 'plan_' + index),
        children: LpNativeSlot[] = [];
      for (const [field, prefix] of [
        ['name', 'planName'],
        ['price', 'planPrice'],
        ['ctaLabel', 'planCta'],
      ] as const)
        if (text(p[field]))
          children.push({
            key: prefix + ':' + id,
            kind: field === 'ctaLabel' ? 'button' : 'text',
            label: short(p[field], field),
            field: prefix + ':' + id,
          });
      plans.push({
        key: 'plan:' + id,
        kind: 'plan',
        label: short(p.name, 'Gói ' + (index + 1)),
        children,
      });
    });
    if (b.variant === 'comparison' && plans.length)
      out.push({ key: 'html', kind: 'html', label: 'Bảng so sánh gói', children: plans });
    else out.push(...plans);
    if (!plans.length) add('cta', 'button', 'Tư vấn chi phí');
  }
  if (block.type === 'Footer') {
    if (b.variant === 'columns' || (Array.isArray(b.links) && b.links.length))
      add('menu', 'menu', 'Liên kết');
    if (b.variant === 'columns' || !out.length || text(b.copyright))
      add('copyright', 'text', short(b.copyright, 'Thông tin chân trang'));
  }
  if (typeof b.html === 'string' && b.html.trim()) add('html', 'html', 'Khối HTML');
  return out;
}
export function readRemovedNativeSlots(block: LandingPageBlock): string[] {
  const values = (block.style as Record<string, unknown> | undefined)?.lpNativeRemovedSlots;
  return Array.isArray(values) ? values.filter(isLpNativeSlot) : [];
}
export function markNativeSlotsRemoved(block: LandingPageBlock, slots: string[]): LandingPageBlock {
  if (!slots.length) return block;
  return {
    ...block,
    style: {
      ...block.style,
      lpNativeRemovedSlots: [
        ...new Set([...readRemovedNativeSlots(block), ...slots.filter(isLpNativeSlot)]),
      ],
    },
  } as LandingPageBlock;
}
export function getLandingPageNativeSlots(block: LandingPageBlock): LpNativeSlot[] {
  const removed = new Set(readRemovedNativeSlots(block));
  const filter = (slots: LpNativeSlot[]): LpNativeSlot[] =>
    slots
      .filter((s) => !removed.has(s.key))
      .map((s) => ({ ...s, ...(s.children ? { children: filter(s.children) } : {}) }));
  return filter(describeNativeSlots(block));
}

function token(s: string): string {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return (n >>> 0).toString(36);
}

const LEGACY_SYSTEM_ROW_LABELS =
  /^(Row(\s+\d+)?|Tiêu đề|Nội dung|Điều hướng|Hàng(\s+\d+)?|Phần tử bổ sung)$/i;

function isPristinePreserveHierarchy(block: LandingPageBlock, rows: LpRowConfig[]): boolean {
  if (!rows.length) return false;
  for (const row of rows) {
    if (row.nativeFlow !== 'preserve') return false;
    if (
      row.parentColId ||
      row.nativeAnchor ||
      row.locked ||
      row.hidden ||
      row.hiddenDesktop ||
      row.responsive ||
      row.padding ||
      row.bgType ||
      row.bgValue ||
      row.align ||
      row.gapX !== undefined ||
      row.gapY !== undefined ||
      row.maxWidth !== undefined ||
      row.colStyle ||
      row.widthMode ||
      row.cssClass ||
      row.cssId
    ) {
      return false;
    }
    if (row.label && !LEGACY_SYSTEM_ROW_LABELS.test(row.label.trim())) return false;
    for (const col of row.columns) {
      if (col.label && !/^(Column|Cột)(\s+\d+)?$/i.test(col.label.trim())) return false;
      if (
        col.flowOrder?.length ||
        col.locked ||
        col.hidden ||
        col.hiddenDesktop ||
        col.hiddenTablet ||
        col.hiddenMobile ||
        col.padding ||
        col.paddingTablet ||
        col.paddingMobile ||
        col.bgType ||
        col.bgValue ||
        col.borderRadius !== undefined ||
        col.align ||
        col.alignTablet ||
        col.alignMobile ||
        col.vAlign ||
        col.orderDesktop !== undefined ||
        col.orderTablet !== undefined ||
        col.orderMobile !== undefined ||
        col.cssClass ||
        col.cssId ||
        col.spanTablet !== undefined ||
        col.spanMobile !== undefined
      ) {
        return false;
      }
    }
  }
  const ownedKeys = rows.flatMap((r) => r.columns.flatMap((c) => c.nativeSlots || []));
  const currentKeys = getLandingPageNativeSlots(block).map((s) => s.key);
  return (
    ownedKeys.length === currentKeys.length &&
    ownedKeys.every((k, i) => currentKeys.includes(k) && ownedKeys.indexOf(k) === i)
  );
}

/** Build pure canonical Row/Column groups for a block's unowned or pristine native slots. */
function buildCanonicalRowsForSlots(
  block: LandingPageBlock,
  slots: LpNativeSlot[],
  seed: string,
  initialRows: LpRowConfig[] = [],
): LpRowConfig[] {
  const rows = [...initialRows];
  const used = new Set(rows.map((r) => r.id));
  const append = (label: string, columns: string[][], spans?: number[]) => {
    let key = `native_${seed}_${rows.length}`;
    while (used.has(key)) key += 'x';
    used.add(key);
    const count = Math.max(1, columns.length);
    rows.push({
      id: key,
      ...(columns.some((c) => c.length) ? { nativeFlow: 'preserve' as const } : {}),
      mode: 'grid12',
      label,
      anchor: { kind: 'end' },
      edge: 'after',
      columns: columns.map((keys, i) => ({
        id: `col_${token(key)}_${i}`,
        spanDesktop: spans?.[i] || (count <= 4 ? Math.floor(12 / count) : 12),
        ...(keys.length ? { nativeSlots: keys } : {}),
      })),
    });
  };
  const keys = slots.map((s) => s.key),
    lists = slots.filter((s) => s.kind === 'item' || s.kind === 'plan'),
    main = keys.filter((k) => !lists.some((s) => s.key === k));
  const b = block as unknown as Record<string, unknown>,
    variant = String(b.variant || '');
  if (!slots.length) {
    append('Row', [[]], [12]);
    return rows;
  }
  if (lists.length) {
    if (main.length) append('Row', [main], [12]);
    const columns =
      /editorial-list|minimal-list|timeline|alternating|comparison|accordion|quote-centered/.test(
        variant,
      )
        ? 1
        : block.type === 'FAQ'
          ? Math.min(2, lists.length)
          : block.type === 'Testimonials'
            ? Math.min(3, lists.length)
            : lists.length <= 4
              ? lists.length
              : lists.length % 3 === 0 && lists.length % 4 !== 0
                ? 3
                : 4;
    for (let offset = 0; offset < lists.length; offset += columns) {
      const page = lists.slice(offset, offset + columns);
      const colSlots: string[][] = page.map((s) => [s.key]);
      while (colSlots.length < columns) colSlots.push([]);
      append(
        'Row',
        colSlots,
        colSlots.map(() => 12 / columns),
      );
    }
  } else if (
    block.type === 'Footer' &&
    variant === 'columns' &&
    keys.includes('menu') &&
    keys.includes('copyright')
  ) {
    const col1 = keys.filter((k) => k !== 'menu' && k !== 'copyright' && k !== 'cta');
    const col3 = ['copyright', ...(keys.includes('cta') ? ['cta'] : [])];
    append('Row', [col1, ['menu'], col3], [4, 4, 4]);
  } else if (
    (['Hero', 'Guarantee', 'CTA'].includes(block.type) &&
      !/centered|minimal-copy/.test(variant) &&
      keys.includes('image')) ||
    (block.type === 'LeadForm' &&
      keys.includes('form') &&
      keys.length > 1 &&
      (/split|two-col|side/.test(variant) || keys.includes('subheadline')))
  ) {
    const media = block.type === 'LeadForm' ? 'form' : 'image';
    const left = keys.filter((k) => k !== media);
    if (left.length) {
      const cols = [left, [media]];
      if (/right/.test(variant)) cols.reverse();
      append('Row', cols, [6, 6]);
    } else {
      append('Row', [keys], [12]);
    }
  } else if (block.type === 'Header' && keys.includes('menu')) {
    const cta = keys.includes('cta');
    const brand = keys.filter((k) => k !== 'menu' && k !== 'cta');
    append(
      'Row',
      [...(brand.length ? [brand] : []), ['menu'], ...(cta ? [['cta']] : [])],
      brand.length ? (cta ? [3, 6, 3] : [4, 8]) : cta ? [8, 4] : [12],
    );
  } else if (block.type === 'Footer' && keys.includes('cta') && keys.length > 1) {
    append('Row', [keys.filter((k) => k !== 'cta'), ['cta']], [8, 4]);
  } else append('Row', [keys], [12]);
  return rows;
}

/** Add missing native rows and normalize stale unedited preserve rows without altering user edits. */
export function ensureSectionRowColumnHierarchy(
  block: LandingPageBlock,
  nativeOverride?: LpNativeSlot[],
  options?: { hasPlacedChildren?: boolean },
): LpRowConfig[] {
  const rows = readSectionLpRows(block);
  const seed = token(block.id);
  if (!nativeOverride && !options?.hasPlacedChildren && isPristinePreserveHierarchy(block, rows)) {
    const canonical = buildCanonicalRowsForSlots(block, getLandingPageNativeSlots(block), seed);
    const sameShape =
      canonical.length === rows.length &&
      canonical.every(
        (cr, idx) =>
          cr.columns.length === rows[idx]!.columns.length &&
          cr.columns.every(
            (cc, cIdx) =>
              cc.spanDesktop === rows[idx]!.columns[cIdx]!.spanDesktop &&
              JSON.stringify(cc.nativeSlots || []) ===
                JSON.stringify(rows[idx]!.columns[cIdx]!.nativeSlots || []),
          ),
      );
    if (sameShape) {
      return rows.some((r) => (r.label || '') !== 'Row')
        ? rows.map((r) => ({ ...r, label: 'Row' }))
        : rows;
    }
    return canonical;
  }
  const owned = new Set(rows.flatMap((r) => r.columns.flatMap((c) => c.nativeSlots || [])));
  const slots = (nativeOverride || getLandingPageNativeSlots(block)).filter(
    (s) => !owned.has(s.key),
  );
  if (!slots.length && rows.length) return rows;
  return buildCanonicalRowsForSlots(block, slots, seed, rows);
}

export function stampCanonicalTemplateLpRows(spec: LandingPageSpec): LandingPageSpec {
  let changed = false;
  const placements = new Map<string, NonNullable<LandingPageBlock['sectionPlacement']>>();
  const blocks = spec.blocks.map((block) => {
    if (block.sectionPlacement) return block;
    const html = spec.meta?.htmlSections?.find((s) => s.blockId === block.id && s.html.trim());
    const hasPlacedChildren = spec.blocks.some((b) => b.sectionPlacement?.sectionId === block.id);
    const rows = ensureSectionRowColumnHierarchy(
      block,
      html ? [{ key: 'html', kind: 'html', label: html.label || 'Khối HTML' }] : undefined,
      { hasPlacedChildren },
    );
    for (const child of spec.blocks.filter(
      (b) => b.sectionPlacement?.sectionId === block.id && !b.sectionPlacement.row,
    )) {
      const p = child.sectionPlacement!;
      const rowId = 'legacy_' + token(block.id + JSON.stringify([p.anchor, p.edge, p.columnIndex]));
      let row = rows.find((r) => r.id === rowId);
      if (!row) {
        row = {
          id: rowId,
          mode: 'grid12',
          nativeFlow: 'preserve',
          label: 'Phần tử bổ sung',
          anchor: p.anchor,
          edge: p.edge,
          ...(p.columnIndex !== undefined ? { columnIndex: p.columnIndex } : {}),
          columns: [{ id: 'col_' + token(rowId), spanDesktop: 12 }],
        };
        rows.push(row);
      }
      placements.set(child.id, { ...p, row: { id: row.id, c: 0, colId: row.columns[0]!.id } });
    }
    if (JSON.stringify(rows) === JSON.stringify(readSectionLpRows(block))) return block;
    changed = true;
    return { ...block, style: { ...block.style, lpRows: rows } } as LandingPageBlock;
  });
  const hydrated = placements.size
    ? blocks.map((b) =>
        placements.has(b.id) ? { ...b, sectionPlacement: placements.get(b.id)! } : b,
      )
    : blocks;
  return changed || placements.size ? { ...spec, blocks: hydrated } : spec;
}

export function remapLpNativeSlots(slots: string[], ids: ReadonlyMap<string, string>): string[] {
  return slots.map((key) => {
    const split = key.indexOf(':');
    if (split < 0 || key.startsWith('trustPoint:')) return key;
    const id = key.slice(split + 1),
      mapped = ids.get(id);
    return mapped ? key.slice(0, split + 1) + mapped : key;
  });
}

/** Activate only newly committed/moved elements, never passive hydration of old drafts. */
export function activateChangedLpPlacements(
  previous: LandingPageSpec,
  next: LandingPageSpec,
): LandingPageSpec {
  const changes = next.blocks.filter(
    (b) =>
      b.sectionPlacement?.row &&
      JSON.stringify(previous.blocks.find((old) => old.id === b.id)?.sectionPlacement) !==
        JSON.stringify(b.sectionPlacement),
  );
  if (!changes.length) return next;
  return {
    ...next,
    blocks: next.blocks.map((host) => {
      const targets = changes.filter((b) => b.sectionPlacement!.sectionId === host.id);
      if (!targets.length) return host;
      const rows = structuredClone(readSectionLpRows(host));
      for (const target of targets) {
        const row = rows.find((r) => r.id === target.sectionPlacement!.row!.id);
        if (row?.nativeFlow === 'preserve') row.nativeFlow = 'custom';
      }
      return writeSectionLpRows(host, rows);
    }),
  };
}
