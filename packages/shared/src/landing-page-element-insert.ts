import type { LandingPageBlock, LandingPageSpec } from './landing-page-types';
import { LP_MAX_BLOCKS } from './landing-page-lifecycle';
import {
  getLandingPageNativeSlots,
  stampCanonicalTemplateLpRows,
} from './landing-page-template-rows';
import {
  createLpRowConfig,
  isLpRowPathLocked,
  readSectionLpRows,
  writeSectionLpRows,
  appendRowToSectionBlocks,
  applyRowPresetToSectionBlocks,
  type LpRowLayoutDefinition,
  type LpRowColumnConfig,
  type LpRowConfig,
} from './landing-page-section-rows';

export type LpElementDirection = 'top' | 'bottom' | 'left' | 'right';
export type LpElementInsertTarget = { blockId: string; slot?: string };
export function lpColumnFlowOrder(
  row: LpRowConfig,
  col: LpRowColumnConfig,
  blocks: LandingPageBlock[],
  rows: LpRowConfig[],
): string[] {
  const index = row.columns.findIndex((c) => c.id === col.id);
  const available = [
    ...(col.nativeSlots || []).map((s) => 'native:' + s),
    ...blocks
      .filter(
        (b) =>
          b.sectionPlacement?.row?.id === row.id &&
          (b.sectionPlacement.row.colId
            ? b.sectionPlacement.row.colId === col.id
            : b.sectionPlacement.row.c === index),
      )
      .map((b) => 'element:' + b.id),
    ...rows.filter((r) => r.parentColId === col.id && !r.nativeAnchor).map((r) => 'row:' + r.id),
  ];
  return [
    ...new Set([...(col.flowOrder || []).filter((t) => available.includes(t)), ...available]),
  ];
}
export function locateLpElement(spec: LandingPageSpec, target: LpElementInsertTarget) {
  const block = spec.blocks.find((b) => b.id === target.blockId);
  if (!block) throw new Error('Không tìm thấy phần tử.');
  const host = block.sectionPlacement
    ? spec.blocks.find((b) => b.id === block.sectionPlacement!.sectionId)
    : block;
  if (!host || host.sectionPlacement) throw new Error('Không tìm thấy Section.');
  const rows = readSectionLpRows(host);
  if (block.sectionPlacement) {
    const row = rows.find((r) => r.id === block.sectionPlacement!.row?.id);
    const col = row?.columns.find((c, i) =>
      block.sectionPlacement!.row?.colId
        ? c.id === block.sectionPlacement!.row.colId
        : i === block.sectionPlacement!.row?.c,
    );
    if (!row || !col) throw new Error('Phần tử chưa có Row/Column hợp lệ.');
    return {
      block,
      host,
      rows,
      row,
      col,
      token: 'element:' + block.id,
      leaf: false,
      slot: undefined as string | undefined,
    };
  }
  const rawSlot = target.slot;
  if (!rawSlot) throw new Error('Chọn phần tử bên trong Section.');
  const slot =
    host.type === 'Pricing' && rawSlot.startsWith('item:') ? 'plan:' + rawSlot.slice(5) : rawSlot;
  const definitions = getLandingPageNativeSlots(host);
  const contains = (s: import('./landing-page-template-rows').LpNativeSlot): boolean =>
    s.key === slot || Boolean(s.children?.some(contains));
  const root = definitions.find(contains);
  const row =
    rows.find((r) => r.columns.some((c) => c.nativeSlots?.includes(slot))) ||
    rows.find((r) => r.columns.some((c) => c.nativeSlots?.includes(root?.key || '')));
  const col = row?.columns.find(
    (c) => c.nativeSlots?.includes(slot) || c.nativeSlots?.includes(root?.key || ''),
  );
  if (!row || !col) throw new Error('Phần tử gốc chưa có vị trí hợp lệ.');
  return {
    block,
    host,
    rows,
    row,
    col,
    token: 'native:' + slot,
    leaf: !col.nativeSlots?.includes(slot),
    slot,
  };
}
/** Pure, atomic insertion. The caller commits one history entry after validation. */
function insertElement(
  input: LandingPageSpec,
  target: LpElementInsertTarget,
  direction: LpElementDirection,
  element: LandingPageBlock,
  countsAsBlock = true,
): LandingPageSpec {
  if (input.meta?.rowLayoutDisabled) throw new Error('Chỉnh sửa Row/Column đang tạm khóa.');
  if (countsAsBlock && input.blocks.length >= LP_MAX_BLOCKS)
    throw new Error(`Trang đã đạt giới hạn ${LP_MAX_BLOCKS} phần tử.`);
  if (input.blocks.some((b) => b.id === element.id)) throw new Error('Mã phần tử bị trùng.');
  const spec = stampCanonicalTemplateLpRows(input),
    location = locateLpElement(spec, target);
  const { block, host, row, col, token, leaf, slot } = location;
  if (block.locked || isLpRowPathLocked(host, row.id, col.id))
    throw new Error('Phần tử hoặc cột đang bị khóa.');
  const rows = structuredClone(location.rows);
  let blocks = [...spec.blocks];
  const edited = rows.find((r) => r.id === row.id)!,
    column = edited.columns.find((c) => c.id === col.id)!;
  const order = lpColumnFlowOrder(row, col, blocks, rows),
    vertical = direction === 'top' || direction === 'bottom',
    before = direction === 'top' || direction === 'left';
  let destination = edited,
    destinationCol = column;
  const nextToken = 'element:' + element.id;
  const freshRow = (kind: 'one-col' | 'two-col') => {
    // Include newly-created rows in the ID allocator's view.
    const all = blocks.map((b) =>
      b.id === host.id ? ({ ...b, style: { ...b.style, lpRows: rows } } as LandingPageBlock) : b,
    );
    return createLpRowConfig(all, kind);
  };
  if (leaf) {
    const nested = freshRow(vertical ? 'one-col' : 'two-col');
    nested.parentColId = col.id;
    nested.nativeFlow = 'custom';
    nested.nativeAnchor = {
      slot: slot!,
      edge: vertical ? (before ? 'before' : 'after') : 'replace',
    };
    if (!vertical) nested.columns[before ? 1 : 0]!.nativeSlots = [slot!];
    rows.push(nested);
    destination = nested;
    destinationCol = nested.columns[vertical ? 0 : before ? 0 : 1]!;
  } else if (vertical) {
    const at = order.indexOf(token);
    if (at < 0) throw new Error('Vị trí chèn không còn hợp lệ.');
    order.splice(at + (before ? 0 : 1), 0, nextToken);
    column.flowOrder = order;
  } else if (order.length === 1) {
    if (edited.columns.length >= 12) throw new Error('Row đã có tối đa 12 cột. Hãy dùng Row con.');
    const nextCol = freshRow('one-col').columns[0]!,
      index = edited.columns.findIndex((c) => c.id === col.id);
    if (edited.mode === 'equal') {
      nextCol.spanDesktop = 1;
      edited.equalCount = edited.columns.length + 1;
    } else if (column.spanDesktop >= 2) {
      const total = column.spanDesktop;
      column.spanDesktop = Math.ceil(total / 2);
      nextCol.spanDesktop = Math.floor(total / 2);
    }
    edited.columns.splice(index + (before ? 0 : 1), 0, nextCol);
    if (edited.mode === 'grid12' && edited.columns.reduce((n, c) => n + c.spanDesktop, 0) !== 12)
      edited.columns.forEach((c, i) => {
        c.spanDesktop =
          Math.floor(12 / edited.columns.length) + (i < 12 % edited.columns.length ? 1 : 0);
      });
    destinationCol = nextCol;
  } else {
    const nested = freshRow('two-col');
    nested.parentColId = col.id;
    nested.nativeFlow = 'custom';
    const oldCol = nested.columns[before ? 1 : 0]!;
    if (slot) {
      oldCol.nativeSlots = [slot];
      column.nativeSlots = column.nativeSlots?.filter((s) => s !== slot);
    } else
      blocks = blocks.map((b) =>
        b.id === block.id
          ? {
              ...b,
              sectionPlacement: {
                ...b.sectionPlacement!,
                row: { id: nested.id, c: before ? 1 : 0, colId: oldCol.id },
              },
            }
          : b,
      );
    column.flowOrder = order.map((t) => (t === token ? 'row:' + nested.id : t));
    rows.push(nested);
    destination = nested;
    destinationCol = nested.columns[before ? 0 : 1]!;
  }
  edited.nativeFlow = 'custom';
  const added = {
    ...element,
    positionMode: 'flow' as const,
    sectionPlacement: {
      sectionId: host.id,
      anchor: { kind: 'end' as const },
      edge: 'after' as const,
      row: {
        id: destination.id,
        c: destination.columns.findIndex((c) => c.id === destinationCol.id),
        colId: destinationCol.id,
      },
    },
  };
  delete (added as LandingPageBlock).freeLayout;
  blocks = blocks.map((b) => (b.id === host.id ? writeSectionLpRows(host, rows) : b));
  blocks.push(added);
  return { ...spec, blocks };
}

export function insertLpElementAdjacent(
  input: LandingPageSpec,
  target: LpElementInsertTarget,
  direction: LpElementDirection,
  element: LandingPageBlock,
): LandingPageSpec {
  return insertElement(input, target, direction, element);
}
/** Row choice uses the same directional placement, with no synthetic block left
 * in the persisted spec and no extra history operation. */
export function insertLpRowAdjacent(
  input: LandingPageSpec,
  target: LpElementInsertTarget,
  direction: LpElementDirection,
  layout: LpRowLayoutDefinition,
): LandingPageSpec {
  const original = stampCanonicalTemplateLpRows(input),
    origin = locateLpElement(original, target);
  let id = 'row_placeholder_' + Math.random().toString(36).slice(2, 10);
  while (original.blocks.some((b) => b.id === id)) id += 'x';
  const temp = insertElement(
    original,
    target,
    direction,
    { id, type: 'Benefits', enabled: true, headline: '', items: [] },
    false,
  );
  const placed = temp.blocks.find((b) => b.id === id)!.sectionPlacement!;
  let blocks = temp.blocks.filter((b) => b.id !== id);
  if ((direction === 'top' || direction === 'bottom') && !origin.leaf) {
    const appended = appendRowToSectionBlocks(blocks, origin.host.id, layout, {
      parentColId: placed.row!.colId,
    });
    blocks = appended.blocks;
    const host = blocks.find((b) => b.id === origin.host.id)!;
    const rows = readSectionLpRows(host).map((r) => ({
      ...r,
      columns: r.columns.map((c) => ({
        ...c,
        ...(c.flowOrder
          ? {
              flowOrder: c.flowOrder.map((t) =>
                t === 'element:' + id ? 'row:' + appended.row.id : t,
              ),
            }
          : {}),
      })),
    }));
    blocks = blocks.map((b) => (b.id === host.id ? writeSectionLpRows(host, rows) : b));
  } else {
    blocks = applyRowPresetToSectionBlocks(blocks, origin.host.id, placed.row!.id, layout, {
      confirmReduce: true,
    });
  }
  const host = blocks.find((b) => b.id === origin.host.id)!;
  const rows = readSectionLpRows(host).map((r) => ({
    ...r,
    columns: r.columns.map((c) => ({
      ...c,
      ...(c.flowOrder ? { flowOrder: c.flowOrder.filter((t) => t !== 'element:' + id) } : {}),
    })),
  }));
  return {
    ...temp,
    blocks: blocks.map((b) => (b.id === host.id ? writeSectionLpRows(host, rows) : b)),
  };
}
