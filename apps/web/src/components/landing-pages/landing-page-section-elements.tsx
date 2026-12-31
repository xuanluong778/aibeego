'use client';
import { NativeSlotTarget, NativeInlineRow, usesNativeRowFlow } from './landing-page-native-slots';
import { LandingPageFlowCopy } from './landing-page-flow-copy';
import { readCanvasGroups } from './landing-page-canvas-groups';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  LP_ROW_DEFAULT_GAP_X,
  LP_ROW_MAX_COLUMNS,
  applySplitColumnsToBlocks,
  isLpRowPathLocked,
  placeInSectionRow,
  readContentColumns,
  readNativeColumnIndices,
  readSectionLpRows,
  resolveRowViewportLayout,
  lpColumnFlowOrder,
  sectionSlotKey,
  type LandingPageBlock,
  type LandingPageSpec,
  type LpRowConfig,
  type LpRowPadding,
  type LpViewportMode,
} from '@marketingspa/shared';
import {
  ElementChrome,
  InlineEditable,
  ItemReorderChrome,
  type LandingPageCanvasHandlers,
} from './landing-page-canvas-ux';
import {
  sectionAnchor,
  sectionHost,
  nativeItemBoxes,
  nativeItemRow,
  sectionPlacementFromInsertPos,
} from './landing-page-section-insert-target';
import type { LpSidebarInsertPos } from './landing-page-sidebar-dnd';
import { registerCanvasGestureCanceler } from './landing-page-free-drag';

/** Keep native block/field IDs so inspector, history and autosave remain shared. */
export function attachNewSectionElement(
  previous: LandingPageSpec,
  next: LandingPageSpec,
  pos: LpSidebarInsertPos,
): LandingPageSpec {
  const placement = sectionPlacementFromInsertPos(pos);
  if (!placement) return next;
  if (pos.mode === 'section-element' && pos.rowOp)
    return attachRowElement(previous, next, pos.rowOp);
  const host = previous.blocks.find((b) => b.id === placement.sectionId && !b.sectionPlacement);
  if (!host || host.locked)
    throw Error('Section đích không còn tồn tại hoặc đang khóa. Chưa chèn element.');
  const oldIds = new Set(previous.blocks.map((b) => b.id));
  const added = next.blocks.filter((b) => !oldIds.has(b.id));
  if (added.length !== 1) throw Error('Loại element này không hỗ trợ vị trí đã thả.');
  const allowed = ['Benefits', 'CTA', 'Gallery', 'LeadForm', 'Video', 'Countdown'];
  if (
    !allowed.includes(added[0]!.type) &&
    typeof placement.columnIndex !== 'number' &&
    !placement.row
  )
    throw Error('Loại element này không hỗ trợ vị trí đã thả.');
  if (placement.row) {
    const targetRow = readSectionLpRows(host).find((r) => r.id === placement.row!.id);
    if (targetRow) {
      const targetCol = targetRow.columns.find((c, idx) =>
        placement.row!.colId ? c.id === placement.row!.colId : idx === placement.row!.c,
      );
      if (isLpRowPathLocked(host, targetRow.id, targetCol?.id))
        throw Error('Row hoặc cột đích đang bị khóa. Chưa chèn element.');
    }
  }
  // Shift only existing occupants. The new element already owns the new column.
  const existing =
    pos.mode === 'section-element' && (pos.splitColumns ?? pos.columnCount ?? 1) >= 2
      ? applySplitColumnsToBlocks(
          previous.blocks,
          pos.blockId,
          (pos.splitColumns ?? pos.columnCount)!,
          pos.columnIndex ?? 0,
          pos.nativeColumnIndices,
        )
      : previous.blocks;
  const shifted = new Map(existing.map((b) => [b.id, b]));
  const attached = next.blocks.map((b) => {
    if (oldIds.has(b.id)) {
      const old = shifted.get(b.id)!;
      return {
        ...b,
        style:
          pos.mode === 'section-element' && b.id === pos.blockId && pos.nativeItemIds
            ? { ...old.style, lpNativeItemIds: JSON.stringify(pos.nativeItemIds) }
            : old.style,
        sectionPlacement: old.sectionPlacement,
      };
    }
    if (b.id !== added[0]!.id) return b;
    const rest = { ...b } as Partial<LandingPageBlock>;
    delete rest.freeLayout;
    delete rest.responsiveFreeLayout;
    delete rest.positionMode;
    return { ...rest, sectionPlacement: placement, spacing: 'none' } as LandingPageBlock;
  });
  return { ...next, blocks: attached };
}

/** Row/column drop: the new element is positioned by the shared row model (one history entry). */
function attachRowElement(
  previous: LandingPageSpec,
  next: LandingPageSpec,
  op: NonNullable<Extract<LpSidebarInsertPos, { mode: 'section-element' }>['rowOp']>,
): LandingPageSpec {
  const ref = previous.blocks.find((b) => b.id === op.refId);
  const host = ref?.sectionPlacement
    ? previous.blocks.find((b) => b.id === ref.sectionPlacement!.sectionId && !b.sectionPlacement)
    : undefined;
  if (!ref || !host || host.locked)
    throw Error('Section đích không còn tồn tại hoặc đang khóa. Chưa chèn element.');
  if (ref.sectionPlacement?.row) {
    const targetRow = readSectionLpRows(host).find((r) => r.id === ref.sectionPlacement!.row!.id);
    if (targetRow) {
      const targetCol = targetRow.columns.find((c, idx) =>
        ref.sectionPlacement!.row!.colId
          ? c.id === ref.sectionPlacement!.row!.colId
          : idx === ref.sectionPlacement!.row!.c,
      );
      if (isLpRowPathLocked(host, targetRow.id, op.kind === 'stack' ? targetCol?.id : undefined))
        throw Error('Row hoặc cột đích đang bị khóa. Chưa chèn element.');
    }
  }
  const oldIds = new Set(previous.blocks.map((b) => b.id));
  const added = next.blocks.filter((b) => !oldIds.has(b.id));
  if (added.length !== 1) throw Error('Loại element này không hỗ trợ vị trí đã thả.');
  const before = new Map(previous.blocks.map((b) => [b.id, b]));
  // Existing blocks keep their previous placement; only the target row changes below.
  const rest = next.blocks
    .filter((b) => b.id !== added[0]!.id)
    .map((b) => {
      const old = before.get(b.id);
      return old && old.sectionPlacement !== b.sectionPlacement
        ? { ...b, sectionPlacement: old.sectionPlacement }
        : b;
    });
  const blocks = placeInSectionRow(rest, { ...added[0]!, spacing: 'none' } as LandingPageBlock, op);
  return { ...next, blocks };
}

function formatRowPadding(pad?: LpRowPadding): string {
  if (!pad) return '0px';
  const top = pad.top ?? 0;
  const right = pad.right ?? 0;
  const bottom = pad.bottom ?? 0;
  const left = pad.left ?? 0;
  return `${top}px ${right}px ${bottom}px ${left}px`;
}

function rowAlignToCss(align?: string): string {
  if (align === 'center') return 'center';
  if (align === 'end') return 'end';
  if (align === 'stretch') return 'stretch';
  return 'start';
}

function partitionHostRows(allHostRows: LpRowConfig[]): {
  topLevelRows: LpRowConfig[];
  nestedRowIds: Set<string>;
} {
  const colOwner = new Map<string, LpRowConfig>();
  for (const r of allHostRows) {
    for (const c of r.columns) colOwner.set(c.id, r);
  }
  const nestedRowIds = new Set<string>();
  for (const r of allHostRows) {
    if (!r.parentColId || !colOwner.has(r.parentColId)) continue;
    const seen = new Set<string>([r.id]);
    let cur: LpRowConfig | undefined = colOwner.get(r.parentColId);
    let cyclic = false;
    while (cur) {
      if (seen.has(cur.id)) {
        cyclic = true;
        break;
      }
      seen.add(cur.id);
      cur = cur.parentColId ? colOwner.get(cur.parentColId) : undefined;
    }
    if (!cyclic) nestedRowIds.add(r.id);
  }
  const topLevelRows = allHostRows.filter((r) => !nestedRowIds.has(r.id));
  return { topLevelRows, nestedRowIds };
}

function ExplicitSectionRow({
  hostBlock,
  row,
  allHostRows,
  allHostBlocks,
  depth = 0,
  ancestorRowIds,
  canvas,
  renderNative,
}: {
  hostBlock: LandingPageBlock;
  row: LpRowConfig;
  allHostRows: LpRowConfig[];
  allHostBlocks: LandingPageBlock[];
  depth?: number;
  ancestorRowIds?: ReadonlySet<string>;
  canvas: LandingPageCanvasHandlers | null;
  renderNative: (b: LandingPageBlock) => ReactNode;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [liveDragInfo, setLiveDragInfo] = useState<{
    colIndex: number;
    leftSpan: number;
    rightSpan: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  if (ancestorRowIds?.has(row.id)) return null;
  const nextAncestors = new Set(ancestorRowIds);
  nextAncestors.add(row.id);

  const desktop = resolveRowViewportLayout(row, 'desktop');
  const tablet = resolveRowViewportLayout(row, 'tablet');
  const mobile = resolveRowViewportLayout(row, 'mobile');
  const activeViewport: LpViewportMode = canvas?.viewport ?? 'desktop';
  const activeLayout =
    activeViewport === 'mobile' ? mobile : activeViewport === 'tablet' ? tablet : desktop;

  const isGlobalHidden = desktop.hidden && tablet.hidden && mobile.hidden;
  if (!canvas && isGlobalHidden) return null;

  const isSectionLocked =
    hostBlock.locked === true || Boolean(canvas?.isBlockLocked?.(hostBlock.id));
  const isRowLocked = isSectionLocked || isLpRowPathLocked(hostBlock, row.id);
  const isRowSelected =
    Boolean(canvas?.selection) &&
    canvas?.selection?.blockId === hostBlock.id &&
    canvas?.selection?.rowId === row.id &&
    !canvas?.selection?.colId;
  const canEditGrid = Boolean(canvas && !isRowLocked && !canvas.isRowLayoutDisabled);

  const isNestedRow = depth > 0;
  const isCustomWidth = row.widthMode === 'custom';
  const isFullWidth = row.widthMode === 'full';
  const resolveMaxWidthCss = (px?: number): string => {
    if (isNestedRow) return px !== undefined ? `${px}px` : '100%';
    if (isFullWidth) return '100%';
    if (isCustomWidth) {
      return px !== undefined ? `min(${px}px, 100%)` : 'var(--lp-safe-frame-w, 100%)';
    }
    // Default ('container' = "Khung chuẩn"): keep top-level rows strictly inside the landing page safe-area frame.
    return px !== undefined
      ? `min(${px}px, var(--lp-safe-frame-w, 1200px))`
      : 'var(--lp-safe-frame-w, 100%)';
  };

  const rowCssVars: Record<string, string | number | undefined> = {
    '--lp-row-cols-desktop': desktop.gridTemplateColumns,
    '--lp-row-cols-tablet': tablet.gridTemplateColumns,
    '--lp-row-cols-mobile': mobile.gridTemplateColumns,
    '--lp-row-gap-x-desktop': `${desktop.gapX}px`,
    '--lp-row-gap-x-tablet': `${tablet.gapX}px`,
    '--lp-row-gap-x-mobile': `${mobile.gapX}px`,
    '--lp-row-gap-y-desktop': `${desktop.gapY}px`,
    '--lp-row-gap-y-tablet': `${tablet.gapY}px`,
    '--lp-row-gap-y-mobile': `${mobile.gapY}px`,
    '--lp-row-pad-desktop': formatRowPadding(desktop.padding),
    '--lp-row-pad-tablet': formatRowPadding(tablet.padding),
    '--lp-row-pad-mobile': formatRowPadding(mobile.padding),
    '--lp-row-bg-desktop': desktop.bgValue || 'transparent',
    '--lp-row-bg-tablet': tablet.bgValue || desktop.bgValue || 'transparent',
    '--lp-row-bg-mobile': mobile.bgValue || tablet.bgValue || desktop.bgValue || 'transparent',
    '--lp-row-max-w-desktop': resolveMaxWidthCss(desktop.maxWidth),
    '--lp-row-max-w-tablet': resolveMaxWidthCss(tablet.maxWidth ?? desktop.maxWidth),
    '--lp-row-max-w-mobile': resolveMaxWidthCss(mobile.maxWidth ?? desktop.maxWidth),
    '--lp-row-align-desktop': rowAlignToCss(desktop.align),
    '--lp-row-align-tablet': rowAlignToCss(tablet.align),
    '--lp-row-align-mobile': rowAlignToCss(mobile.align),
  };

  const startSplitterDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    leftIdx: number,
    rightIdx: number,
  ) => {
    if (!canEditGrid || !canvas?.onResizeRowColumns || !rowRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    dragCleanupRef.current?.();
    const rowEl = rowRef.current;
    const rect = rowEl.getBoundingClientRect();
    const gapX = activeLayout.gapX ?? LP_ROW_DEFAULT_GAP_X;
    const scale = rowEl.offsetWidth > 0 ? rect.width / rowEl.offsetWidth : 1;
    const trackStep = Math.max(10, (rect.width + gapX * scale) / LP_ROW_MAX_COLUMNS);
    const startX = e.clientX;
    const baseLeftSpan = activeLayout.columns[leftIdx]!.span;
    const baseRightSpan = activeLayout.columns[rightIdx]!.span;
    let lastDelta = 0;
    let unregisterCancel: (() => void) | null = null;

    setLiveDragInfo({ colIndex: leftIdx, leftSpan: baseLeftSpan, rightSpan: baseRightSpan });

    const cleanup = () => {
      unregisterCancel?.();
      unregisterCancel = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown, true);
      dragCleanupRef.current = null;
      setLiveDragInfo(null);
    };

    const computePair = (delta: number) => {
      const pairSum = baseLeftSpan + baseRightSpan;
      const nextLeft = Math.max(
        1,
        Math.min(Math.min(LP_ROW_MAX_COLUMNS, pairSum - 1), baseLeftSpan + delta),
      );
      return { leftSpan: nextLeft, rightSpan: pairSum - nextLeft };
    };

    const onMove = (ev: PointerEvent) => {
      const rawDelta = Math.round((ev.clientX - startX) / trackStep);
      const { leftSpan, rightSpan } = computePair(rawDelta);
      const clampedDelta = leftSpan - baseLeftSpan;
      setLiveDragInfo({ colIndex: leftIdx, leftSpan, rightSpan });
      if (clampedDelta !== lastDelta) {
        lastDelta = clampedDelta;
        canvas.onResizeRowColumns?.(hostBlock.id, row.id, leftIdx, rightIdx, clampedDelta, false);
      }
    };

    const onUp = (ev: PointerEvent) => {
      const rawDelta = Math.round((ev.clientX - startX) / trackStep);
      const { leftSpan } = computePair(rawDelta);
      const finalDelta = leftSpan - baseLeftSpan;
      cleanup();
      if (finalDelta !== 0) {
        canvas.onResizeRowColumns?.(hostBlock.id, row.id, leftIdx, rightIdx, finalDelta, true);
      } else {
        canvas.onResizeRowColumnsCancel?.();
      }
    };

    const onCancel = () => {
      cleanup();
      canvas.onResizeRowColumnsCancel?.();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        onCancel();
      }
    };

    unregisterCancel = registerCanvasGestureCanceler(onCancel);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKeyDown, true);
    dragCleanupRef.current = cleanup;
  };

  return (
    <div
      ref={rowRef}
      id={row.cssId || undefined}
      className={row.cssClass || undefined}
      data-lp-section-row={row.id}
      data-lp-row-config="1"
      data-lp-row-host={hostBlock.id}
      data-lp-row-parent-col={row.parentColId || undefined}
      data-lp-row-nested={depth > 0 ? '1' : undefined}
      data-lp-row-depth={depth}
      data-lp-row-mode={row.mode}
      data-lp-row-native-anchor={row.nativeAnchor?.slot}
      data-lp-row-col-style={row.colStyle && row.colStyle !== 'normal' ? row.colStyle : undefined}
      data-lp-row-width-mode={
        row.widthMode && row.widthMode !== 'container' ? row.widthMode : undefined
      }
      data-lp-row-columns={row.columns.length}
      data-lp-row-selected={isRowSelected ? '1' : undefined}
      data-lp-row-locked={isRowLocked ? '1' : undefined}
      data-lp-row-editor={canvas ? '1' : undefined}
      data-lp-hide-desktop={desktop.hidden ? '1' : undefined}
      data-lp-hide-tablet={tablet.hidden ? '1' : undefined}
      data-lp-hide-mobile={mobile.hidden ? '1' : undefined}
      {...(canvas ? { 'data-lp-row-guide': '1' } : {})}
      style={rowCssVars as CSSProperties}
    >
      {canvas ? (
        <div
          data-lp-row-chrome="1"
          data-lp-row-chrome-selected={isRowSelected ? '1' : undefined}
          style={{
            position: 'absolute',
            top: depth > 0 ? -10 : -12,
            left: 4,
            zIndex: 14 + depth,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            pointerEvents: 'auto',
          }}
        >
          <button
            type="button"
            data-lp-row-select-btn={row.id}
            onClick={(e) => {
              e.stopPropagation();
              canvas.onSelectRow?.(hostBlock.id, row.id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: depth > 0 ? '1px 6px' : '2px 8px',
              borderRadius: 999,
              border: '1px solid rgba(2,132,199,0.5)',
              background: isRowSelected ? '#0284c7' : '#e0f2fe',
              color: isRowSelected ? '#ffffff' : '#0369a1',
              fontSize: depth > 0 ? 9 : 10,
              fontWeight: 600,
              lineHeight: '14px',
              cursor: 'pointer',
            }}
            title={`Chọn ${row.label || `${depth > 0 ? 'Row con' : 'Row'} (${row.columns.length} cột)`}`}
          >
            <span>{row.label || (depth > 0 ? 'Row con' : 'Row')}</span>
            <span aria-hidden="true">⚙</span>
            {isRowLocked ? (
              <span aria-label="Đang khóa" style={{ fontSize: 9, opacity: 0.9, paddingLeft: 2 }}>
                Khóa
              </span>
            ) : null}
            {activeLayout.hidden ? (
              <span
                aria-label="Đang ẩn ở viewport này"
                style={{ fontSize: 9, opacity: 0.9, paddingLeft: 2 }}
              >
                Ẩn
              </span>
            ) : null}
          </button>
        </div>
      ) : null}

      {row.columns.map((col, idx) => {
        const dCol = desktop.columns[idx]!;
        const tCol = tablet.columns[idx]!;
        const mCol = mobile.columns[idx]!;
        const aCol = activeLayout.columns[idx]!;
        const colMembers = allHostBlocks.filter((b) => {
          const r = b.sectionPlacement?.row;
          if (!r || r.id !== row.id) return false;
          if (r.colId) return r.colId === col.id;
          return r.c === idx;
        });
        const childRows = allHostRows.filter(
          (r) => r.parentColId === col.id && !nextAncestors.has(r.id),
        );
        const isColEmpty =
          colMembers.length === 0 && childRows.length === 0 && !col.nativeSlots?.length;

        const isColGlobalHidden = dCol.hidden && tCol.hidden && mCol.hidden;
        if (!canvas && isColGlobalHidden) return null;

        const isColLocked = isRowLocked || col.locked === true;
        const isColSelected =
          Boolean(canvas?.selection) &&
          canvas?.selection?.blockId === hostBlock.id &&
          canvas?.selection?.rowId === row.id &&
          canvas?.selection?.colId === col.id;

        const hasNextCol = idx < row.columns.length - 1;
        const showSplitter =
          canEditGrid &&
          !isColLocked &&
          !activeLayout.columns[idx + 1]?.locked &&
          hasNextCol &&
          activeLayout.mode === 'grid12' &&
          aCol.span + (activeLayout.columns[idx + 1]?.span || 0) <= LP_ROW_MAX_COLUMNS;

        const colVars: Record<string, string | number | undefined> = {
          '--lp-col-span-desktop':
            desktop.mode === 'grid12' ? `span ${dCol.span} / span ${dCol.span}` : 'auto',
          '--lp-col-span-tablet':
            tablet.mode === 'grid12' ? `span ${tCol.span} / span ${tCol.span}` : 'auto',
          '--lp-col-span-mobile':
            mobile.mode === 'grid12' ? `span ${mCol.span} / span ${mCol.span}` : 'auto',
          '--lp-col-pad-desktop': formatRowPadding(dCol.padding),
          '--lp-col-pad-tablet': formatRowPadding(tCol.padding),
          '--lp-col-pad-mobile': formatRowPadding(mCol.padding),
          '--lp-col-bg': aCol.bgValue || dCol.bgValue || 'transparent',
          '--lp-col-radius': col.borderRadius !== undefined ? `${col.borderRadius}px` : '0px',
          '--lp-col-align-desktop': dCol.align || 'inherit',
          '--lp-col-align-tablet': tCol.align || dCol.align || 'inherit',
          '--lp-col-align-mobile': mCol.align || tCol.align || dCol.align || 'inherit',
          '--lp-col-valign': rowAlignToCss(aCol.vAlign || 'stretch'),
          '--lp-col-order-desktop': dCol.order ?? 0,
          '--lp-col-order-tablet': tCol.order ?? dCol.order ?? 0,
          '--lp-col-order-mobile': mCol.order ?? tCol.order ?? dCol.order ?? 0,
        };

        return (
          <div
            key={col.id}
            id={col.cssId || undefined}
            className={col.cssClass || undefined}
            data-lp-row-column={idx}
            data-lp-col-config="1"
            data-lp-col-id={col.id}
            data-lp-col-span={aCol.span}
            data-lp-col-empty={isColEmpty ? '1' : undefined}
            data-lp-col-has-nested={childRows.length > 0 ? '1' : undefined}
            data-lp-col-selected={isColSelected ? '1' : undefined}
            data-lp-col-locked={isColLocked ? '1' : undefined}
            data-lp-hide-desktop={dCol.hidden ? '1' : undefined}
            data-lp-hide-tablet={tCol.hidden ? '1' : undefined}
            data-lp-hide-mobile={mCol.hidden ? '1' : undefined}
            onClick={
              canvas
                ? (e) => {
                    const targetEl = e.target as HTMLElement;
                    if (targetEl.closest('[data-lp-section-element]')) return;
                    if (targetEl.closest('[data-lp-col-id]') !== e.currentTarget) return;
                    e.stopPropagation();
                    canvas.onSelectColumn?.(hostBlock.id, row.id, col.id);
                  }
                : undefined
            }
            style={colVars as CSSProperties}
          >
            {canvas && isColSelected ? (
              <span
                data-lp-col-chrome={col.id}
                style={{
                  position: 'absolute',
                  top: -11,
                  left: 4,
                  zIndex: 13 + depth,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: '#0369a1',
                  color: '#ffffff',
                  fontSize: 9,
                  fontWeight: 600,
                  lineHeight: '14px',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {col.label || `Cột ${idx + 1}`} · {aCol.span}/12
              </span>
            ) : null}

            {lpColumnFlowOrder(row, col, allHostBlocks, allHostRows).map((token) => {
              if (token.startsWith('native:'))
                return (
                  <NativeSlotTarget key={token} blockId={hostBlock.id} slot={token.slice(7)} />
                );
              if (token.startsWith('element:')) {
                const b = colMembers.find((b) => b.id === token.slice(8));
                return b ? (
                  <InsertedElement
                    key={token}
                    block={b}
                    canvas={canvas}
                    renderNative={renderNative}
                  />
                ) : null;
              }
              const childRow = childRows.find((r) => r.id === token.slice(4));
              return childRow ? (
                <ExplicitSectionRow
                  key={token}
                  hostBlock={hostBlock}
                  row={childRow}
                  allHostRows={allHostRows}
                  allHostBlocks={allHostBlocks}
                  depth={depth + 1}
                  ancestorRowIds={nextAncestors}
                  canvas={canvas}
                  renderNative={renderNative}
                />
              ) : null;
            })}
            {childRows
              .filter((r) => r.nativeAnchor)
              .map((childRow) => (
                <NativeInlineRow key={childRow.id} blockId={hostBlock.id} rowId={childRow.id}>
                  <ExplicitSectionRow
                    hostBlock={hostBlock}
                    row={childRow}
                    allHostRows={allHostRows}
                    allHostBlocks={allHostBlocks}
                    depth={depth + 1}
                    ancestorRowIds={nextAncestors}
                    canvas={canvas}
                    renderNative={renderNative}
                  />
                </NativeInlineRow>
              ))}

            {canvas && isColEmpty ? (
              <div
                data-lp-col-placeholder={col.id}
                data-lp-col-placeholder-selected={isColSelected ? '1' : undefined}
                style={{
                  minHeight: 74,
                  width: '100%',
                  borderRadius: 6,
                  border: isColSelected
                    ? '1.5px solid #0284c7'
                    : '1px dashed rgba(2, 132, 199, 0.35)',
                  background: isColSelected
                    ? 'rgba(224, 242, 254, 0.45)'
                    : 'rgba(240, 249, 255, 0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '10px 6px',
                  boxSizing: 'border-box',
                  transition: 'background-color 140ms ease, border-color 140ms ease',
                }}
              >
                <button
                  type="button"
                  data-lp-col-add-btn={col.id}
                  data-lp-empty-col-trigger="1"
                  disabled={isColLocked}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isColLocked) return;
                    canvas.onRequestAddElement?.({
                      sectionId: hostBlock.id,
                      rowId: row.id,
                      colId: col.id,
                      colIndex: idx,
                    });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: 4,
                    maxWidth: '100%',
                    padding: '5px 10px',
                    borderRadius: 999,
                    border: 'none',
                    background: isColLocked ? '#cbd5e1' : '#0284c7',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 600,
                    lineHeight: 1.25,
                    textAlign: 'center',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.28)',
                    cursor: isColLocked ? 'not-allowed' : 'pointer',
                  }}
                  title={
                    isColLocked
                      ? 'Cột đang bị khóa'
                      : `Thêm phần tử vào ${col.label || `Cột ${idx + 1}`}`
                  }
                >
                  <span>+</span>
                  <span>Thêm phần tử</span>
                </button>
              </div>
            ) : null}

            {showSplitter ? (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={`Kéo thay đổi độ rộng giữa cột ${idx + 1} và cột ${idx + 2}`}
                aria-valuemin={1}
                aria-valuemax={Math.max(
                  1,
                  aCol.span + (activeLayout.columns[idx + 1]?.span || 1) - 1,
                )}
                aria-valuenow={liveDragInfo?.colIndex === idx ? liveDragInfo.leftSpan : aCol.span}
                tabIndex={0}
                data-lp-row-splitter={`${row.id}:${idx}`}
                onPointerDown={(e) => startSplitterDrag(e, idx, idx + 1)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    e.stopPropagation();
                    canvas?.onResizeRowColumns?.(hostBlock.id, row.id, idx, idx + 1, 1, true);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    e.stopPropagation();
                    canvas?.onResizeRowColumns?.(hostBlock.id, row.id, idx, idx + 1, -1, true);
                  } else if (e.key === 'Escape') {
                    (e.currentTarget as HTMLElement).blur();
                  }
                }}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  right: -Math.max(
                    6,
                    Math.round((activeLayout.gapX ?? LP_ROW_DEFAULT_GAP_X) / 2) + 5,
                  ),
                  width: 10,
                  cursor: 'col-resize',
                  zIndex: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  userSelect: 'none',
                  touchAction: 'none',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 4,
                    height: 36,
                    borderRadius: 999,
                    background:
                      liveDragInfo?.colIndex === idx ? '#0284c7' : 'rgba(2, 132, 199, 0.45)',
                    transition: 'background 0.12s ease',
                  }}
                />
                {liveDragInfo?.colIndex === idx ? (
                  <span
                    data-lp-splitter-tooltip="1"
                    style={{
                      position: 'absolute',
                      top: -24,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: '#0f172a',
                      color: '#ffffff',
                      fontSize: 10,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      pointerEvents: 'none',
                    }}
                  >
                    {liveDragInfo.leftSpan} / {liveDragInfo.rightSpan}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function SectionRow({
  rowId,
  blocks,
  canvas,
  renderNative,
}: {
  rowId: string;
  blocks: LandingPageBlock[];
  canvas: LandingPageCanvasHandlers | null;
  renderNative: (b: LandingPageBlock) => ReactNode;
}) {
  // Equal columns from the used column indices (1 → 100%, 2 → 50/50, …); gap is inside the grid.
  const cols = [...new Set(blocks.map((b) => b.sectionPlacement!.row!.c))].sort((a, b) => a - b);
  return (
    <div
      data-lp-section-row={rowId}
      data-lp-row-columns={cols.length}
      {...(canvas ? { 'data-lp-row-guide': '1' } : {})}
      style={{ gridTemplateColumns: `repeat(${cols.length},minmax(0,1fr))` }}
    >
      {cols.map((c, i) => (
        <div key={c} data-lp-row-column={i}>
          {blocks
            .filter((b) => b.sectionPlacement!.row!.c === c)
            .map((b) => (
              <InsertedElement key={b.id} block={b} canvas={canvas} renderNative={renderNative} />
            ))}
        </div>
      ))}
    </div>
  );
}

function InsertedElement({
  block,
  canvas,
  renderNative,
  copyOrigin,
}: {
  copyOrigin?: { x: number; y: number };
  block: LandingPageBlock;
  canvas: LandingPageCanvasHandlers | null;
  renderNative: (b: LandingPageBlock) => ReactNode;
}) {
  const text = (field: string, value: string | undefined, as: 'h2' | 'p' | 'span') => (
    <InlineEditable
      blockId={block.id}
      field={field}
      value={value || ''}
      as={as}
      handlers={canvas}
      blockStyle={block.style as Record<string, unknown>}
      textRole={as === 'h2' ? 'heading' : 'paragraph'}
      multiline
    />
  );
  return (
    <div
      id={!canvas && block.id !== 'lead-form' ? block.id : undefined}
      data-lp-section-element="1"
      data-lp-block-id={block.id}
      data-lp-block-type={block.type}
      data-lp-new-text-box={block.style?.lpNewTextBox === '1' ? '1' : undefined}
      style={{
        minWidth: 0,
        position: block.style?.lpCanvasAbsolute === '1' ? 'absolute' : 'relative',
        ...(block.style?.lpCanvasAbsolute === '1'
          ? {
              left: (Number(block.style?.lpCanvasX) || 0) - (copyOrigin?.x || 0),
              top: (Number(block.style?.lpCanvasY) || 0) - (copyOrigin?.y || 0),
            }
          : {}),
        zIndex: Number(block.style?.lpZIndex) || 0,
      }}
    >
      {block.type === 'Benefits' ? (
        <div>
          {block.headline ? (
            text('headline', block.headline, 'h2')
          ) : (
            <span hidden data-lp-field-anchor="headline" />
          )}
          {block.subheadline ? (
            text('subheadline', block.subheadline, 'p')
          ) : (
            <span hidden data-lp-field-anchor="subheadline" />
          )}
          {block.items.length ? (
            <ul>
              {block.items.map((item, index) => (
                <li key={item.id}>
                  <ItemReorderChrome
                    itemId={item.id}
                    blockId={block.id}
                    index={index}
                    handlers={canvas}
                  >
                    {text(`itemTitle:${item.id}`, item.title, 'span')}
                  </ItemReorderChrome>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : block.type === 'CTA' &&
        block.style?.lpCanvasAbsolute === '1' &&
        block.imageUrl &&
        !block.headline &&
        !block.subheadline &&
        !block.ctaLabel ? (
        <ElementChrome
          blockId={block.id}
          element="image"
          kind="image"
          handlers={canvas}
          blockStyle={block.style as Record<string, unknown>}
        >
          {renderNative(block)}
        </ElementChrome>
      ) : (
        renderNative(block)
      )}
    </div>
  );
}

type ColumnState = { inner: HTMLElement; grid: HTMLElement; groups: ChildNode[][] };
const columnStates = new WeakMap<HTMLElement, ColumnState>();

const FOREIGN_SLOT =
  '[data-lp-section-element-slot],[data-lp-sidebar-drop-indicator],[data-lp-drop-line],[data-lp-drop-image-target]';

function isForeignSlot(n: Node) {
  return n instanceof HTMLElement && n.matches(FOREIGN_SLOT);
}

/** Move a node without throwing HierarchyRequestError when it currently wraps `parent`. */
function moveNode(parent: Node | null | undefined, node: Node, before: Node | null = null) {
  if (!parent || node === parent || before === node) return;
  try {
    if (node.contains(parent)) {
      const liftInto = node.parentNode;
      if (!liftInto) return;
      while (node.firstChild) liftInto.insertBefore(node.firstChild, node);
    }
    if (before && !parent.contains(before)) {
      if (node.parentNode !== parent) parent.appendChild(node);
      return;
    }
    if (node.contains(parent)) return;
    parent.insertBefore(node, before);
  } catch {
    /* HierarchyRequestError: the new child still contains the parent — skip this frame. */
  }
}

function hostOwnedInner(host: HTMLElement): HTMLElement | null {
  const owned = (n: HTMLElement) =>
    n.closest('[data-lp-section-chrome="1"]') === host &&
    !n.closest('[data-lp-section-element],[data-lp-section-element-slot]');
  const inner = Array.from(
    host.querySelectorAll<HTMLElement>(
      '[data-lp-container-inner],[data-lp-cta-split],[data-lp-form-split],.blank-container',
    ),
  ).find(owned);
  if (inner) return inner;
  return (
    Array.from(host.querySelectorAll<HTMLElement>('section,footer,header')).find(owned) || null
  );
}

const nativeGridStyles = new WeakMap<HTMLElement, { columns: string; gap: string }>();
function ensureNativeColumns(
  host: HTMLElement,
  count: number,
  indices: number[],
  ids: string[],
): boolean {
  const boxes = nativeItemBoxes(host);
  if (!boxes.length) return false;
  const row = nativeItemRow(boxes[0]!);
  if (!row) return false;
  const css = getComputedStyle(row);
  if (
    !row.hasAttribute('data-lp-native-flow-grid') &&
    !css.display.includes('grid') &&
    !(css.display.includes('flex') && !css.flexDirection.startsWith('column'))
  )
    return false;
  const cells = boxes.map((n) => n.closest<HTMLElement>('[data-lp-native-item-cell]'));
  if (cells.some((n) => !n || n.parentElement !== row)) return false;
  row.dataset.lpNativeFlowGrid = '1';
  if (count < 2) {
    const saved = nativeGridStyles.get(row);
    if (saved) {
      row.style.gridTemplateColumns = saved.columns;
      row.style.gap = saved.gap;
      nativeGridStyles.delete(row);
    }
    row.removeAttribute('data-lp-content-columns');
    row.style.removeProperty('--lp-content-column-count');
    for (const cell of cells) {
      cell!.style.display = '';
      cell!.style.gridColumn = '';
      cell!.style.gridRow = '';
      cell!.style.order = '';
      cell!.removeAttribute('data-lp-content-column');
      cell!.removeAttribute('data-lp-native-group');
    }
    row.querySelectorAll(':scope > [data-lp-native-empty-column]').forEach((n) => n.remove());
    return true;
  }
  if (!nativeGridStyles.has(row))
    nativeGridStyles.set(row, { columns: row.style.gridTemplateColumns, gap: row.style.gap });
  row.dataset.lpContentColumns = String(count);
  // The chosen row owns N equal tracks. Responsive stacking is handled by the
  // container query below; a desktop width heuristic must not wrap column 4.
  const physical = count;
  row.style.setProperty('--lp-content-column-count', String(physical));
  row.style.gridTemplateColumns = `repeat(${physical},minmax(0,1fr))`;
  const occupied = new Set<number>(),
    ranks = new Map<number, number>();
  const present = new Set(boxes.map((box) => box.dataset.lpItemId!));
  const positions = ids
    .filter((id) => present.has(id))
    .map((id) => indices[ids.indexOf(id)] ?? ids.indexOf(id));
  let previous = positions[0] ?? 0,
    knownCursor = 0;
  cells.forEach((cell, i) => {
    const itemId = boxes[i]!.dataset.lpItemId!,
      savedIndex = ids.indexOf(itemId);
    const index = Math.max(
      0,
      Math.min(
        count - 1,
        savedIndex >= 0
          ? (positions[knownCursor++] ?? indices[savedIndex] ?? savedIndex)
          : positions.length
            ? previous
            : (indices[i] ?? i),
      ),
    );
    previous = index;
    occupied.add(index);
    const rank = (ranks.get(index) || 0) + 1;
    ranks.set(index, rank);
    cell!.dataset.lpContentColumn = String(index);
    cell!.dataset.lpNativeGroup = String(i);
    cell!.style.display = 'block';
    cell!.style.gridColumn = String((index % physical) + 1);
    cell!.style.gridRow = String(rank);
    cell!.style.order = String(index);
  });
  for (const old of Array.from(
    row.querySelectorAll<HTMLElement>(':scope > [data-lp-native-empty-column]'),
  ))
    if (
      occupied.has(Number(old.dataset.lpContentColumn)) ||
      Number(old.dataset.lpContentColumn) >= count
    )
      old.remove();
  for (let i = 0; i < count; i++)
    if (
      !occupied.has(i) &&
      !row.querySelector(`:scope > [data-lp-native-empty-column][data-lp-content-column="${i}"]`)
    ) {
      const cell = document.createElement('div');
      cell.dataset.lpNativeEmptyColumn = '1';
      cell.dataset.lpContentColumn = String(i);
      cell.style.gridColumn = String((i % physical) + 1);
      cell.style.gridRow = '1';
      cell.style.order = String(i);
      row.appendChild(cell);
    }
  const spans = new Map<number, number>();
  for (const [column, n] of ranks) {
    const group = Math.floor(column / physical);
    spans.set(group, Math.max(spans.get(group) || 1, n));
  }
  for (const cell of Array.from(row.children) as HTMLElement[]) {
    const column = Number(cell.dataset.lpContentColumn);
    if (!Number.isFinite(column)) continue;
    const group = Math.floor(column / physical);
    let base = 0;
    for (let i = 0; i < group; i++) base += spans.get(i) || 1;
    const rank = cell.hasAttribute('data-lp-native-empty-column')
      ? 1
      : Number(cell.style.gridRow) || 1;
    cell.style.gridRow = String(base + rank);
  }
  return true;
}

function ensureSectionColumns(
  host: HTMLElement,
  count: number,
  nativeIndices: number[],
  nativeIds: string[] = [],
) {
  if (ensureNativeColumns(host, count, nativeIndices, nativeIds)) return;
  let state = columnStates.get(host);
  if (state && !host.contains(state.inner)) {
    columnStates.delete(host);
    state = undefined;
  }
  if (!state && count < 2) {
    const split = Array.from(
      host.querySelectorAll<HTMLElement>(
        '[data-lp-hero-grid],[data-lp-cta-split],[data-lp-form-split]',
      ),
    ).find(
      (n) =>
        n.closest('[data-lp-section-chrome="1"]') === host &&
        !n.closest('[data-lp-section-element],[data-lp-section-element-slot]'),
    );
    if (split)
      Array.from(split.children).forEach((node, i) => {
        if (node instanceof HTMLElement) {
          node.dataset.lpContentColumn = String(i);
          node.dataset.lpNativeGroup = String(i);
        }
      });
    return;
  }
  if (!state) {
    // Use the actual content container, above the section background and inside its copy.
    // Never pick a nested section-element's inner — that wraps the slot into its own parent.
    const inner = hostOwnedInner(host);
    if (!inner) return;
    const kids = Array.from(inner.childNodes).filter((n) => !isForeignSlot(n));
    const splitHost = inner.matches(
      '[data-lp-native-flow-grid],[data-lp-hero-grid],[data-lp-cta-split],[data-lp-form-split]',
    );
    const groups =
      splitHost && kids.filter((n) => n instanceof HTMLElement).length >= 2
        ? kids.filter((n) => n instanceof HTMLElement).map((n) => [n])
        : [kids];
    if (splitHost)
      for (const node of kids)
        if (node instanceof HTMLElement) {
          node.removeAttribute('data-lp-content-column');
          node.removeAttribute('data-lp-native-group');
        }
    const grid = document.createElement('div');
    grid.dataset.lpContentColumns = String(count);
    grid.style.gridColumn = '1 / -1';
    inner.appendChild(grid);
    state = { inner, grid, groups };
    columnStates.set(host, state);
  }
  const { inner, grid, groups } = state;
  if (count < 2) {
    // Undo must restore the original React-owned nodes and remove all generated cells.
    for (const group of groups) for (const node of group) moveNode(inner, node, grid);
    grid.remove();
    columnStates.delete(host);
    ensureSectionColumns(host, count, nativeIndices);
    return;
  }
  grid.dataset.lpContentColumns = String(count);
  grid.style.setProperty('--lp-content-column-count', String(count));
  for (let i = 0; i < count; i++) {
    if (grid.querySelector(`:scope > [data-lp-content-column="${i}"]`)) continue;
    const cell = document.createElement('div');
    cell.dataset.lpContentColumn = String(i);
    grid.appendChild(cell);
  }
  groups.forEach((nodes, i) => {
    const index = Math.max(0, Math.min(count - 1, nativeIndices[i] ?? i));
    const cell = grid.querySelector<HTMLElement>(`:scope > [data-lp-content-column="${index}"]`)!;
    cell.dataset.lpNativeGroup = String(i);
    for (const node of nodes) if (node.parentNode !== cell) moveNode(cell, node, null);
  });
  for (const cell of Array.from(grid.children)) {
    if (Number((cell as HTMLElement).dataset.lpContentColumn) >= count) cell.remove();
    else if (
      !groups.some(
        (_, i) => (nativeIndices[i] ?? i) === Number((cell as HTMLElement).dataset.lpContentColumn),
      )
    )
      cell.removeAttribute('data-lp-native-group');
  }
}

/** Portals participate in the host's normal flow, including inside a form column. */
export function LandingPageSectionElements({
  spec,
  canvas,
  renderNative,
}: {
  spec: LandingPageSpec;
  canvas: LandingPageCanvasHandlers | null;
  renderNative: (b: LandingPageBlock) => ReactNode;
}) {
  const marker = useRef<HTMLSpanElement>(null);
  const containers = useRef(new Map<string, HTMLDivElement>());
  const [slots, setSlots] = useState<
    Array<{
      key: string;
      hostId: string;
      node: HTMLDivElement;
      blocks: LandingPageBlock[];
    }>
  >([]);
  const entries = spec.blocks.filter((b) => b.enabled && !b.hidden && b.sectionPlacement);
  const hostRowsSignature = spec.blocks
    .filter((b) => b.enabled && !b.hidden && !b.sectionPlacement)
    .map((h) => [
      h.id,
      readSectionLpRows(h).map((r) => [
        r.id,
        r.parentColId || null,
        r.anchor,
        r.edge,
        r.columns.length,
        r.mode,
      ]),
    ]);
  const signature = JSON.stringify([
    entries.map((b) => [b.id, b.sectionPlacement]),
    hostRowsSignature,
  ]);
  const columnSig = JSON.stringify(
    spec.blocks
      .filter((b) => !b.sectionPlacement)
      .map((b) => [
        b.id,
        readContentColumns(b.style),
        readNativeColumnIndices(b.style),
        b.style?.lpNativeItemIds,
      ]),
  );
  useLayoutEffect(() => {
    const root = marker.current?.closest<HTMLElement>('[data-lp-canvas-root]');
    if (!root) return;
    let raf = 0;
    const sync = () => {
      observer?.disconnect();
      try {
        for (const hostBlock of spec.blocks) {
          if (hostBlock.sectionPlacement) continue;
          const count = readContentColumns(hostBlock.style);
          const host = sectionHost(root, hostBlock.id);
          if (host) {
            let nativeIds: string[] = [];
            try {
              const ids = JSON.parse(String(hostBlock.style?.lpNativeItemIds || '[]'));
              if (Array.isArray(ids))
                nativeIds = ids.filter((id: unknown): id is string => typeof id === 'string');
            } catch {
              /* ignore malformed native item ids */
            }
            ensureSectionColumns(host, count, readNativeColumnIndices(hostBlock.style), nativeIds);
          }
        }
        const nestedRowIdsByHost = new Map<string, Set<string>>();
        const topLevelRowsByHost = new Map<string, LpRowConfig[]>();
        for (const hostBlock of spec.blocks) {
          if (hostBlock.sectionPlacement || !hostBlock.enabled || hostBlock.hidden) continue;
          const partitioned = partitionHostRows(
            readSectionLpRows(hostBlock).filter(
              (r) => usesNativeRowFlow(hostBlock) || r.nativeFlow !== 'preserve',
            ),
          );
          nestedRowIdsByHost.set(hostBlock.id, partitioned.nestedRowIds);
          topLevelRowsByHost.set(hostBlock.id, partitioned.topLevelRows);
        }
        const groups = new Map<
          string,
          {
            hostId: string;
            placement: NonNullable<LandingPageBlock['sectionPlacement']>;
            blocks: LandingPageBlock[];
          }
        >();
        for (const b of entries) {
          const p = b.sectionPlacement!;
          if (p.row?.id && nestedRowIdsByHost.get(p.sectionId)?.has(p.row.id)) continue;
          const key = sectionSlotKey(p);
          const cur = groups.get(key);
          if (cur) cur.blocks.push(b);
          else groups.set(key, { hostId: p.sectionId, placement: p, blocks: [b] });
        }
        for (const hostBlock of spec.blocks) {
          if (hostBlock.sectionPlacement || !hostBlock.enabled || hostBlock.hidden) continue;
          for (const row of topLevelRowsByHost.get(hostBlock.id) || []) {
            const synthPlacement = {
              sectionId: hostBlock.id,
              anchor: row.anchor || { kind: 'end' as const },
              edge: row.edge || ('after' as const),
              ...(row.columnIndex !== undefined ? { columnIndex: row.columnIndex } : {}),
            };
            const key = sectionSlotKey(synthPlacement);
            if (!groups.has(key)) {
              groups.set(key, { hostId: hostBlock.id, placement: synthPlacement, blocks: [] });
            }
          }
        }
        const next: Array<{
          key: string;
          hostId: string;
          node: HTMLDivElement;
          blocks: LandingPageBlock[];
        }> = [];
        const syncSlotContainerFlags = (slotEl: HTMLDivElement) => {
          const parent = slotEl.parentElement;
          const inContainer = Boolean(
            parent?.closest(
              '.container,.blank-container,.sl2-container,[data-lp-container-inner],[data-lp-content-column],[data-lp-row-column],[data-lp-registration-row],[data-lp-section-element]',
            ),
          );
          if (inContainer) slotEl.dataset.lpSlotInContainer = '1';
          else delete slotEl.dataset.lpSlotInContainer;
          if (parent?.classList.contains('sl2-stage')) slotEl.dataset.lpSlotSl2 = '1';
          else delete slotEl.dataset.lpSlotSl2;
        };
        for (const [key, group] of groups) {
          const p = group.placement,
            host = sectionHost(root, p.sectionId),
            anchor = host ? sectionAnchor(host, p) : null;
          if (!anchor) continue;
          let node = containers.current.get(key);
          if (!node) {
            node = document.createElement('div');
            node.dataset.lpSectionElementSlot = '1';
            node.style.width = '100%';
            node.style.minWidth = '0';
            node.style.maxWidth = '100%';
            node.style.boxSizing = 'border-box';
            containers.current.set(key, node);
          }
          node.style.display = '';
          // Nested element inside this slot — moving the slot into its own descendant
          // throws HierarchyRequestError and crashes the whole builder.
          if (node === anchor.node || node.contains(anchor.node)) {
            syncSlotContainerFlags(node);
            next.push({ key, hostId: group.hostId, node, blocks: group.blocks });
            continue;
          }
          if (anchor.end) {
            if (p.edge === 'before') {
              if (node.parentNode !== anchor.node || anchor.node.firstChild !== node)
                moveNode(anchor.node, node, anchor.node.firstChild);
            } else if (node.parentNode !== anchor.node || anchor.node.lastChild !== node)
              moveNode(anchor.node, node, null);
          } else if (p.edge === 'before') {
            if (node.nextSibling !== anchor.node)
              moveNode(anchor.node.parentNode, node, anchor.node);
          } else if (node.previousSibling !== anchor.node)
            moveNode(anchor.node.parentNode, node, anchor.node.nextSibling);
          syncSlotContainerFlags(node);
          next.push({ key, hostId: group.hostId, node, blocks: group.blocks });
        }
        for (const [key, node] of containers.current)
          if (!groups.has(key)) {
            node.remove();
            containers.current.delete(key);
          }
        setSlots((old) =>
          old.length === next.length &&
          old.every(
            (s, i) =>
              s.key === next[i]?.key &&
              s.hostId === next[i]?.hostId &&
              s.node === next[i]?.node &&
              s.blocks.map((b) => b.id).join(',') === next[i]?.blocks.map((b) => b.id).join(','),
          )
            ? old
            : next,
        );
      } catch {
        /* Keep the builder mounted if a one-frame DOM cycle is still settling. */
      } finally {
        if (root.isConnected) observer?.observe(root, { childList: true, subtree: true });
      }
    };
    const observer: MutationObserver | undefined = new MutationObserver(() => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sync();
        });
    });
    sync();
    const sizeObserver = new ResizeObserver(() => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sync();
        });
    });
    sizeObserver.observe(root);
    return () => {
      sizeObserver.disconnect();
      observer?.disconnect();
      cancelAnimationFrame(raf);
    };
    // Text/style updates render through current spec below; only ownership changes relocate slots.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, columnSig, canvas]);
  useLayoutEffect(
    () => () => {
      for (const node of containers.current.values()) node.remove();
      containers.current.clear();
    },
    [],
  );
  const renderSlot = (slotKey: string, hostId: string, blocks: LandingPageBlock[]) => {
    const rendered = new Set<string>(),
      renderedExplicitRows = new Set<string>(),
      groups = readCanvasGroups(spec);
    const hostBlock = spec.blocks.find((b) => b.id === hostId && !b.sectionPlacement);
    const allHostRows = hostBlock ? readSectionLpRows(hostBlock) : [];
    const { topLevelRows, nestedRowIds } = partitionHostRows(
      allHostRows.filter((r) => usesNativeRowFlow(hostBlock) || r.nativeFlow !== 'preserve'),
    );
    const allHostBlocks = spec.blocks.filter(
      (b) => b.enabled && !b.hidden && b.sectionPlacement?.sectionId === hostId,
    );
    const hostExplicitRows = hostBlock
      ? topLevelRows.filter((r) => {
          const k = sectionSlotKey({
            sectionId: hostBlock.id,
            anchor: r.anchor || { kind: 'end' },
            edge: r.edge || 'after',
            ...(r.columnIndex !== undefined ? { columnIndex: r.columnIndex } : {}),
          });
          return k === slotKey;
        })
      : [];
    const live = spec.blocks.filter(
      (b) =>
        b.enabled &&
        !b.hidden &&
        b.sectionPlacement &&
        sectionSlotKey(b.sectionPlacement) === slotKey &&
        !(b.sectionPlacement.row?.id && nestedRowIds.has(b.sectionPlacement.row.id)),
    );
    const explicitRowMap = new Map(hostExplicitRows.map((r) => [r.id, r]));

    const renderedItems: ReactNode[] = live.map((block) => {
      if (rendered.has(block.id)) return null;
      const row = block.sectionPlacement?.row;
      if (
        row &&
        !usesNativeRowFlow(hostBlock) &&
        allHostRows.find((r) => r.id === row.id)?.nativeFlow === 'preserve'
      ) {
        rendered.add(block.id);
        return (
          <InsertedElement
            key={block.id}
            block={block}
            canvas={canvas}
            renderNative={renderNative}
          />
        );
      }
      if (row) {
        const members = live.filter((b) => b.sectionPlacement?.row?.id === row.id);
        members.forEach((b) => rendered.add(b.id));
        const explicitRow = explicitRowMap.get(row.id);
        if (explicitRow && hostBlock) {
          renderedExplicitRows.add(explicitRow.id);
          return (
            <ExplicitSectionRow
              key={'row:' + explicitRow.id}
              hostBlock={hostBlock}
              row={explicitRow}
              allHostRows={allHostRows}
              allHostBlocks={allHostBlocks}
              depth={0}
              canvas={canvas}
              renderNative={renderNative}
            />
          );
        }
        return (
          <SectionRow
            key={'row:' + row.id}
            rowId={row.id}
            blocks={members}
            canvas={canvas}
            renderNative={renderNative}
          />
        );
      }
      if (block.style?.lpCanvasAbsolute !== '1')
        return (
          <InsertedElement
            key={block.id}
            block={block}
            canvas={canvas}
            renderNative={renderNative}
          />
        );
      const group = groups.find((g) => g.members.some((key) => key.split('::')[0] === block.id));
      const ids = new Set(group?.members.map((key) => key.split('::')[0]) || [block.id]);
      const copies = blocks
        .map((row) => spec.blocks.find((b) => b.id === row.id)!)
        .filter(
          (b) => b && ids.has(b.id) && b.style?.lpCanvasAbsolute === '1' && b.enabled && !b.hidden,
        );
      copies.forEach((b) => rendered.add(b.id));
      const origin = {
        x: Math.min(...copies.map((b) => Number(b.style?.lpCanvasX) || 0)),
        y: Math.min(...copies.map((b) => Number(b.style?.lpCanvasY) || 0)),
      };
      return (
        <LandingPageFlowCopy key={block.id}>
          {copies.map((b) => (
            <InsertedElement
              key={b.id}
              block={b}
              canvas={canvas}
              renderNative={renderNative}
              copyOrigin={origin}
            />
          ))}
        </LandingPageFlowCopy>
      );
    });

    if (hostBlock && hostExplicitRows.length) {
      for (const explicitRow of hostExplicitRows) {
        if (renderedExplicitRows.has(explicitRow.id)) continue;
        renderedExplicitRows.add(explicitRow.id);
        renderedItems.push(
          <ExplicitSectionRow
            key={'row:' + explicitRow.id}
            hostBlock={hostBlock}
            row={explicitRow}
            allHostRows={allHostRows}
            allHostBlocks={allHostBlocks}
            depth={0}
            canvas={canvas}
            renderNative={renderNative}
          />,
        );
      }
    }

    return renderedItems;
  };
  return (
    <>
      <style>{`[data-lp-canvas-root]{container-type:inline-size}[data-lp-section-element-slot="1"]{--lp-safe-frame-w:min(1200px,calc(100cqi - 48px),100%);width:100%;max-width:100%;min-width:0;grid-column:1 / -1;box-sizing:border-box}[data-lp-section-element-slot="1"][data-lp-slot-sl2="1"]{--lp-safe-frame-w:min(1200px,100%)}[data-lp-section-element-slot="1"][data-lp-slot-in-container="1"]{--lp-safe-frame-w:100%}[data-lp-viewport="mobile"] [data-lp-section-element-slot="1"]:not([data-lp-slot-in-container="1"]):not([data-lp-slot-sl2="1"]){--lp-safe-frame-w:min(1200px,calc(100cqi - 32px),100%)}@media (max-width:767px){[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-section-element-slot="1"]:not([data-lp-slot-in-container="1"]):not([data-lp-slot-sl2="1"]){--lp-safe-frame-w:min(1200px,calc(100cqi - 32px),100%)}}[data-lp-section-element="1"]{max-width:100%;margin-top:12px;margin-bottom:12px;box-sizing:border-box}[data-lp-section-element-slot="1"]>[data-lp-section-element="1"]{width:100%;max-width:var(--lp-safe-frame-w,100%);margin-left:auto;margin-right:auto}[data-lp-section-element-slot="1"]>[data-lp-flow-copy]{width:100%;max-width:var(--lp-safe-frame-w,100%);margin-left:auto!important;margin-right:auto!important;box-sizing:border-box}[data-lp-content-columns]{display:grid;grid-template-columns:repeat(var(--lp-content-column-count),minmax(0,1fr));align-items:stretch;width:100%;gap:1.5rem;position:relative;z-index:1}:is(section,header,footer)>[data-lp-content-columns]{max-width:min(1200px,calc(100cqi - 48px),100%);margin-left:auto;margin-right:auto}[data-lp-content-column]{min-width:0;min-height:64px}[data-lp-canvas-root][data-lp-non-overlap="1"] [data-lp-content-column] [data-lp-text-hug="1"]:not([data-lp-size-accepted="1"]){max-width:100%!important;min-width:0!important;height:auto!important;min-height:min-content!important;overflow-wrap:anywhere}[data-lp-native-flow-grid] [data-lp-item-id]{min-height:min-content!important}[data-lp-native-flow-grid] [data-lp-item-id]>:not(button):not([data-lp-transform-chrome]){min-height:min-content!important;height:100%!important}[data-lp-native-flow-grid][data-lp-content-columns] [data-lp-item-id]{width:100%!important;max-width:100%!important;min-width:0!important;min-height:min-content!important}[data-lp-native-flow-grid][data-lp-content-columns] [data-lp-item-id]>:not(button):not([data-lp-transform-chrome]){max-width:100%!important;min-width:0!important;height:100%!important;box-sizing:border-box}[data-lp-native-flow-grid][data-lp-content-columns] [data-lp-inline-wrap]{max-width:100%!important;min-width:0;overflow-wrap:anywhere}@container(max-width:767px){[data-lp-content-columns]{grid-template-columns:minmax(0,1fr)}[data-lp-native-flow-grid][data-lp-content-columns]{grid-template-columns:minmax(0,1fr)!important}[data-lp-native-flow-grid][data-lp-content-columns]>[data-lp-content-column]{grid-column:1!important;grid-row:auto!important}}[data-lp-section-element] [data-lp-inline-wrap]:is([data-lp-inline-wrap="heading"],[data-lp-inline-wrap="paragraph"]):not([data-lp-heading-width-locked="1"]):not([data-lp-heading-width-live]){max-width:100%!important;width:100%!important;box-sizing:border-box}[data-lp-canvas-root] [data-lp-new-text-box="1"] [data-lp-inline-wrap="paragraph"][data-lp-text-hug="1"]:not([data-lp-heading-height-locked="1"]):not([data-lp-heading-height-live]),[data-lp-new-text-box="1"]:not(:has([data-lp-inline-wrap])) p{min-height:188px!important;padding:12px 14px 56px!important;box-sizing:border-box!important}[data-lp-canvas-root] [data-lp-new-text-box="1"] [data-lp-inline-wrap="paragraph"][data-lp-text-hug="1"]:not([data-lp-heading-width-locked="1"]):not([data-lp-heading-width-live]){width:100%!important;max-width:100%!important}[data-lp-section-row]:not([data-lp-row-config="1"]){display:grid;column-gap:24px;row-gap:0;width:100%;max-width:var(--lp-safe-frame-w,100%);box-sizing:border-box;align-items:start;margin:0 auto}[data-lp-section-row]:not([data-lp-row-config="1"])>[data-lp-row-column]{min-width:0;display:flex;flex-direction:column;box-sizing:border-box;container-type:inline-size}[data-lp-section-row][data-lp-row-config="1"]{display:grid;grid-template-columns:var(--lp-row-cols-desktop);column-gap:var(--lp-row-gap-x-desktop,24px);row-gap:var(--lp-row-gap-y-desktop,16px);padding:var(--lp-row-pad-desktop,0px);background:var(--lp-row-bg-desktop,transparent);width:100%;max-width:var(--lp-row-max-w-desktop,var(--lp-safe-frame-w,100%));align-items:var(--lp-row-align-desktop,start);margin-left:auto;margin-right:auto;box-sizing:border-box;position:relative}[data-lp-section-row][data-lp-row-config="1"][data-lp-row-nested="1"]{column-gap:min(var(--lp-row-gap-x-desktop,24px),4cqi)}[data-lp-row-column][data-lp-col-config="1"]{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;grid-column:var(--lp-col-span-desktop,auto);padding:var(--lp-col-pad-desktop,0px);background:var(--lp-col-bg,transparent);border-radius:var(--lp-col-radius,0px);text-align:var(--lp-col-align-desktop,inherit);align-self:var(--lp-col-valign,stretch);order:var(--lp-col-order-desktop,0);position:relative;display:flex;flex-direction:column;container-type:inline-size}[data-lp-row-column][data-lp-col-has-nested="1"]{row-gap:8px}[data-lp-section-row][data-lp-row-nested="1"][data-lp-row-editor="1"]{margin-top:16px}[data-lp-row-col-style="dashed"]>[data-lp-col-config="1"]{border:1px dashed rgba(148,163,184,.65);border-radius:var(--lp-col-radius,8px)}[data-lp-row-col-style="shadow"]>[data-lp-col-config="1"]{box-shadow:0 8px 24px -6px rgba(15,23,42,.14);border-radius:var(--lp-col-radius,12px)}[data-lp-row-col-style="divided"]>[data-lp-col-config="1"]:not(:last-child){border-right:1px solid rgba(148,163,184,.35)}[data-lp-row-width-mode="full"]{max-width:100%!important}[data-lp-row-column][data-lp-col-config="1"] :is(img,video,svg,iframe,input,textarea,select,form,table){max-width:100%!important;box-sizing:border-box}[data-lp-row-column][data-lp-col-config="1"] :is(h1,h2,h3,h4,p,a,span,div,label,button){max-width:100%;overflow-wrap:anywhere;word-break:break-word}[data-lp-row-column]>[data-lp-section-element]{width:100%;max-width:100%!important;margin:0!important;box-sizing:border-box}[data-lp-section-element] [data-lp-container-inner]{padding-inline:0!important;max-width:100%!important}[data-lp-section-element]>section{padding-inline:0!important}[data-lp-section-element] [data-lp-card-item][data-lp-column-card="1"]{padding:clamp(6px,4cqi,16px)!important}[data-lp-section-element] [data-lp-element-kind="image"]{display:block;width:100%;max-width:100%!important}[data-lp-section-element] img[data-lp-responsive-img="1"]{display:block;width:100%!important;height:auto!important;max-width:100%!important}[data-lp-section-element] [data-lp-element-kind="image"][style*="height:"]>img[data-lp-responsive-img="1"]{height:100%!important}[data-lp-row-column] [data-lp-inline-wrap],[data-lp-row-column] img{max-width:100%!important}[data-lp-row-guide]>[data-lp-row-column]{outline:1px dashed rgba(2,132,199,.22);outline-offset:1px}[data-lp-row-guide]:hover>[data-lp-row-column],body:has([data-lp-sidebar-drop-indicator]) [data-lp-row-guide]>[data-lp-row-column]{outline-color:rgba(2,132,199,.55)}[data-lp-row-chrome="1"]{opacity:0;transition:opacity 140ms ease}[data-lp-row-chrome="1"][data-lp-row-chrome-selected="1"],[data-lp-section-row]:hover>[data-lp-row-chrome="1"],[data-lp-row-chrome="1"]:focus-within{opacity:1}[data-lp-empty-col-trigger="1"]{opacity:0;transform:scale(.96);transition:opacity 140ms ease,transform 140ms ease}[data-lp-row-column]:hover>[data-lp-col-placeholder]>[data-lp-empty-col-trigger="1"],[data-lp-col-placeholder]:hover>[data-lp-empty-col-trigger="1"],[data-lp-empty-col-trigger="1"]:focus-visible{opacity:1;transform:scale(1)}[data-lp-row-column]:hover>[data-lp-col-placeholder]{border-color:#0284c7!important;background:rgba(224,242,254,.45)!important}@media (hover:none){[data-lp-col-placeholder][data-lp-col-placeholder-selected="1"]>[data-lp-empty-col-trigger="1"]{opacity:1;transform:scale(1)}}[data-lp-section-row][data-lp-row-selected="1"]{outline:1.5px solid #0284c7;outline-offset:2px}[data-lp-row-column][data-lp-col-selected="1"]{outline:1.5px solid #0284c7!important;outline-offset:1px}[data-lp-row-moving="1"][data-lp-section-element]{opacity:.45}[data-lp-viewport="desktop"] [data-lp-row-config="1"][data-lp-hide-desktop="1"]:not([data-lp-row-editor="1"]),[data-lp-viewport="desktop"] [data-lp-col-config="1"][data-lp-hide-desktop="1"]:not([data-lp-row-editor="1"] *){display:none!important}[data-lp-row-editor="1"][data-lp-hide-desktop="1"],[data-lp-row-editor="1"] [data-lp-col-config="1"][data-lp-hide-desktop="1"]{opacity:.45}[data-lp-viewport="tablet"] [data-lp-row-config="1"]{grid-template-columns:var(--lp-row-cols-tablet);column-gap:var(--lp-row-gap-x-tablet,24px);row-gap:var(--lp-row-gap-y-tablet,16px);padding:var(--lp-row-pad-tablet,0px);background:var(--lp-row-bg-tablet,transparent);max-width:var(--lp-row-max-w-tablet,var(--lp-safe-frame-w,100%));align-items:var(--lp-row-align-tablet,start)}[data-lp-viewport="tablet"] [data-lp-row-config="1"][data-lp-row-nested="1"]{column-gap:min(var(--lp-row-gap-x-tablet,24px),4cqi)}[data-lp-viewport="tablet"] [data-lp-col-config="1"]{grid-column:var(--lp-col-span-tablet,auto);padding:var(--lp-col-pad-tablet,0px);text-align:var(--lp-col-align-tablet,inherit);order:var(--lp-col-order-tablet,0)}[data-lp-viewport="tablet"] [data-lp-row-config="1"][data-lp-hide-tablet="1"]:not([data-lp-row-editor="1"]),[data-lp-viewport="tablet"] [data-lp-col-config="1"][data-lp-hide-tablet="1"]:not([data-lp-row-editor="1"] *){display:none!important}[data-lp-viewport="tablet"] [data-lp-row-editor="1"][data-lp-hide-tablet="1"],[data-lp-viewport="tablet"] [data-lp-row-editor="1"] [data-lp-col-config="1"][data-lp-hide-tablet="1"]{opacity:.45}[data-lp-viewport="mobile"] [data-lp-row-config="1"]{grid-template-columns:var(--lp-row-cols-mobile);column-gap:var(--lp-row-gap-x-mobile,24px);row-gap:var(--lp-row-gap-y-mobile,16px);padding:var(--lp-row-pad-mobile,0px);background:var(--lp-row-bg-mobile,transparent);max-width:var(--lp-row-max-w-mobile,var(--lp-safe-frame-w,100%));align-items:var(--lp-row-align-mobile,start)}[data-lp-viewport="mobile"] [data-lp-row-config="1"][data-lp-row-nested="1"]{column-gap:min(var(--lp-row-gap-x-mobile,24px),4cqi)}[data-lp-viewport="mobile"] [data-lp-col-config="1"]{grid-column:var(--lp-col-span-mobile,auto);padding:var(--lp-col-pad-mobile,0px);text-align:var(--lp-col-align-mobile,inherit);order:var(--lp-col-order-mobile,0)}[data-lp-viewport="mobile"] [data-lp-row-config="1"][data-lp-hide-mobile="1"]:not([data-lp-row-editor="1"]),[data-lp-viewport="mobile"] [data-lp-col-config="1"][data-lp-hide-mobile="1"]:not([data-lp-row-editor="1"] *){display:none!important}[data-lp-viewport="mobile"] [data-lp-row-editor="1"][data-lp-hide-mobile="1"],[data-lp-viewport="mobile"] [data-lp-row-editor="1"] [data-lp-col-config="1"][data-lp-hide-mobile="1"]{opacity:.45}@media (min-width:768px) and (max-width:1023px){[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"]{grid-template-columns:var(--lp-row-cols-tablet);column-gap:var(--lp-row-gap-x-tablet,24px);row-gap:var(--lp-row-gap-y-tablet,16px);padding:var(--lp-row-pad-tablet,0px);background:var(--lp-row-bg-tablet,transparent);max-width:var(--lp-row-max-w-tablet,var(--lp-safe-frame-w,100%));align-items:var(--lp-row-align-tablet,start)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"][data-lp-row-nested="1"]{column-gap:min(var(--lp-row-gap-x-tablet,24px),4cqi)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-col-config="1"]{grid-column:var(--lp-col-span-tablet,auto);padding:var(--lp-col-pad-tablet,0px);text-align:var(--lp-col-align-tablet,inherit);order:var(--lp-col-order-tablet,0)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"][data-lp-hide-tablet="1"],[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-col-config="1"][data-lp-hide-tablet="1"]{display:none!important}}@media (max-width:767px){[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"]{grid-template-columns:var(--lp-row-cols-mobile);column-gap:var(--lp-row-gap-x-mobile,24px);row-gap:var(--lp-row-gap-y-mobile,16px);padding:var(--lp-row-pad-mobile,0px);background:var(--lp-row-bg-mobile,transparent);max-width:var(--lp-row-max-w-mobile,var(--lp-safe-frame-w,100%));align-items:var(--lp-row-align-mobile,start)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"][data-lp-row-nested="1"]{column-gap:min(var(--lp-row-gap-x-mobile,24px),4cqi)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-col-config="1"]{grid-column:var(--lp-col-span-mobile,auto);padding:var(--lp-col-pad-mobile,0px);text-align:var(--lp-col-align-mobile,inherit);order:var(--lp-col-order-mobile,0)}[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"][data-lp-hide-mobile="1"],[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-col-config="1"][data-lp-hide-mobile="1"]{display:none!important}}@media (min-width:1024px){[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-row-config="1"][data-lp-hide-desktop="1"],[data-lp-canvas-root]:not([data-lp-viewport]) [data-lp-col-config="1"][data-lp-hide-desktop="1"]{display:none!important}}@container(max-width:767px){[data-lp-section-row]:not([data-lp-row-config="1"]){grid-template-columns:minmax(0,1fr)!important;row-gap:12px}}`}</style>
      <span hidden ref={marker} data-lp-section-element-mount />
      <style>{`
        [data-lp-row-column][data-lp-col-config="1"],
        [data-lp-section-row]:not([data-lp-row-config="1"]) > [data-lp-row-column] {
          row-gap: 16px;
        }
        [data-lp-section-row] + [data-lp-section-row] {
          margin-top: 24px;
        }
        [data-lp-section-row]:not([data-lp-row-config="1"]) {
          row-gap: 16px;
        }
      `}</style>
      {slots.map((slot) =>
        createPortal(renderSlot(slot.key, slot.hostId, slot.blocks), slot.node, slot.key),
      )}
    </>
  );
}
