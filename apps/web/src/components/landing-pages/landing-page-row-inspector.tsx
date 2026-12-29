'use client';

import { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ChevronDown,
  ChevronRight,
  Lock,
  Monitor,
  Smartphone,
  Tablet,
  Unlock,
} from 'lucide-react';
import {
  LP_ROW_MAX_COLUMNS,
  LP_ROW_PRESETS,
  isLpRowPathLocked,
  readSectionLpRows,
  resolveRowViewportLayout,
  sanitizeRowBgValue,
  sanitizeRowCssClassList,
  sanitizeRowCssId,
  type LandingPageBlock,
  type LpRowAlign,
  type LpRowBgType,
  type LpRowColStyle,
  type LpRowColumnAlign,
  type LpRowColumnConfig,
  type LpRowConfig,
  type LpRowPadding,
  type LpRowPresetId,
  type LpRowReducePreview,
  type LpRowWidthMode,
  type LpViewportMode,
} from '@marketingspa/shared';

export type LandingPageRowColInspectorProps = {
  hostBlock: LandingPageBlock;
  row: LpRowConfig;
  column?: LpRowColumnConfig | null;
  colIndex?: number;
  viewport: LpViewportMode;
  isRowLayoutDisabled?: boolean;
  onSelectSection: (sectionId: string) => void;
  onSelectRow: (sectionId: string, rowId: string) => void;
  onSelectColumn?: (sectionId: string, rowId: string, colId: string) => void;
  onSubdivideColumn?: (target: {
    sectionId: string;
    rowId: string;
    colId: string;
    colIndex: number;
  }) => void;
  onUpdateRow: (
    sectionId: string,
    rowId: string,
    updater: (row: LpRowConfig) => LpRowConfig,
  ) => void;
  onUpdateColumn: (
    sectionId: string,
    rowId: string,
    colId: string,
    updater: (col: LpRowColumnConfig) => LpRowColumnConfig,
  ) => void;
  onSetColumnSpan: (
    sectionId: string,
    rowId: string,
    colId: string,
    span: number | undefined,
    viewport: LpViewportMode,
  ) => void;
  onPreviewPreset: (
    sectionId: string,
    rowId: string,
    presetId: LpRowPresetId,
  ) => LpRowReducePreview | null;
  onApplyPreset: (
    sectionId: string,
    rowId: string,
    presetId: LpRowPresetId,
    confirmReduce?: boolean,
  ) => void;
  onAddColumn: (sectionId: string, rowId: string) => void;
  onCreateRowAfter: (sectionId: string, afterRowId: string, presetId: LpRowPresetId) => void;
  onDuplicateRow: (sectionId: string, rowId: string) => void;
  onDeleteRow: (sectionId: string, rowId: string) => void;
  onDeleteColumn: (sectionId: string, rowId: string, colId: string) => void;
  onRequestAddElement: (target: {
    sectionId: string;
    rowId: string;
    colId: string;
    colIndex: number;
  }) => void;
  blocksById?: Map<string, LandingPageBlock>;
};

const VP_LABEL: Record<LpViewportMode, string> = {
  desktop: 'Desktop (≥1024px)',
  tablet: 'Tablet (768–1023px)',
  mobile: 'Mobile (≤767px)',
};

export function LandingPageRowColInspector({
  hostBlock,
  row,
  column,
  colIndex = 0,
  viewport,
  isRowLayoutDisabled = false,
  onSelectSection,
  onSelectRow,
  onSelectColumn,
  onSubdivideColumn,
  onUpdateRow,
  onUpdateColumn,
  onSetColumnSpan,
  onPreviewPreset,
  onApplyPreset,
  onAddColumn,
  onCreateRowAfter,
  onDuplicateRow,
  onDeleteRow,
  onDeleteColumn,
  onRequestAddElement,
  blocksById,
}: LandingPageRowColInspectorProps) {
  const sectionLabel = hostBlock.layerName || hostBlock.type || 'Section';
  const rowLabel =
    row.label ||
    (row.parentColId ? `Row con (${row.columns.length} cột)` : `Row (${row.columns.length} cột)`);
  const colLabel = column ? column.label || `Cột ${colIndex + 1}` : null;
  const resolved = resolveRowViewportLayout(row, viewport);
  const resolvedCol = column ? resolved.columns[colIndex] : null;
  const allRows = readSectionLpRows(hostBlock);
  const parentRow = row.parentColId
    ? allRows.find((r) => r.columns.some((c) => c.id === row.parentColId))
    : undefined;
  const isSectionLocked = hostBlock.locked === true;
  const isAncestorLocked =
    isSectionLocked ||
    Boolean(parentRow && isLpRowPathLocked(hostBlock, parentRow.id, row.parentColId));
  const isRowLocked = isAncestorLocked || row.locked === true;
  const isColLocked = isRowLocked || column?.locked === true;
  const canEditStructure = !isRowLocked && !isRowLayoutDisabled;

  const ancestorBreadcrumb: Array<
    | { kind: 'row'; rowId: string; label: string }
    | { kind: 'col'; rowId: string; colId: string; label: string }
  > = [];
  if (row.parentColId) {
    const seen = new Set<string>([row.id]);
    let curParentColId: string | undefined = row.parentColId;
    while (curParentColId) {
      const owner = allRows.find((r) => r.columns.some((c) => c.id === curParentColId));
      if (!owner || seen.has(owner.id)) break;
      seen.add(owner.id);
      const pColIdx = owner.columns.findIndex((c) => c.id === curParentColId);
      const pCol = owner.columns[pColIdx];
      if (pCol) {
        ancestorBreadcrumb.unshift({
          kind: 'col',
          rowId: owner.id,
          colId: pCol.id,
          label: pCol.label || `Cột ${pColIdx + 1}`,
        });
      }
      ancestorBreadcrumb.unshift({
        kind: 'row',
        rowId: owner.id,
        label: owner.label || (owner.parentColId ? 'Row con' : 'Row'),
      });
      curParentColId = owner.parentColId;
    }
  }

  const [spanInput, setSpanInput] = useState<string>('');
  const [spanError, setSpanError] = useState<string | null>(null);
  const [pendingReduce, setPendingReduce] = useState<{
    presetId: LpRowPresetId;
    preview: LpRowReducePreview;
  } | null>(null);
  const [colLimitReached, setColLimitReached] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [hoverSpan, setHoverSpan] = useState<number | null>(null);

  useEffect(() => {
    setSpanError(null);
    if (resolvedCol) {
      setSpanInput(String(resolvedCol.span));
    }
  }, [column?.id, resolvedCol?.span, viewport]);

  useEffect(() => {
    setPendingReduce(null);
    setColLimitReached(false);
  }, [row.id, column?.id]);

  const commitSpanValue = (raw: string) => {
    if (!column || !canEditStructure || isColLocked) return;
    const trimmed = raw.trim();
    if (!trimmed) {
      setSpanError('Vui lòng nhập số nguyên từ 1 đến 12.');
      return;
    }
    const parsed = Number(trimmed);
    if (
      !/^-?\d+$/.test(trimmed) ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > LP_ROW_MAX_COLUMNS
    ) {
      setSpanError('Span không hợp lệ: chỉ nhận số nguyên từ 1 đến 12.');
      return;
    }
    setSpanError(null);
    onSetColumnSpan(hostBlock.id, row.id, column.id, parsed, viewport);
  };

  const handlePresetClick = (presetId: LpRowPresetId) => {
    if (!canEditStructure) return;
    const preview = onPreviewPreset(hostBlock.id, row.id, presetId);
    if (preview?.requiresConfirm) {
      setPendingReduce({ presetId, preview });
      return;
    }
    setPendingReduce(null);
    onApplyPreset(hostBlock.id, row.id, presetId, false);
  };

  const updatePaddingSide = (
    current: LpRowPadding | undefined,
    side: keyof LpRowPadding,
    raw: string,
  ): LpRowPadding | undefined => {
    if (raw.trim() === '') {
      const next: LpRowPadding = { ...(current || {}) };
      delete next[side];
      return Object.keys(next).length ? next : undefined;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 400) return current;
    return { ...(current || {}), [side]: Math.round(n) };
  };

  return (
    <div
      className="min-w-0 space-y-3 text-xs"
      data-lp-row-col-inspector={column ? 'column' : 'row'}
      data-lp-inspector-viewport={viewport}
    >
      {/* Breadcrumb Section > Row > Column */}
      <nav
        aria-label="Đường dẫn cấp bậc bố cục"
        className="flex flex-wrap items-center gap-1 rounded border border-white/10 bg-white/5 px-2 py-1.5 text-[11px]"
        data-lp-inspector-breadcrumb="1"
      >
        <button
          type="button"
          onClick={() => onSelectSection(hostBlock.id)}
          className="max-w-[90px] truncate rounded px-1 py-0.5 font-medium text-emerald-200 hover:bg-white/10 hover:text-white"
          title={`Chọn ${sectionLabel}`}
        >
          {sectionLabel}
        </button>
        {ancestorBreadcrumb.map((crumb) => (
          <span
            key={`${crumb.kind}:${crumb.rowId}:${crumb.kind === 'col' ? crumb.colId : ''}`}
            className="inline-flex items-center gap-1"
          >
            <span className="opacity-40">›</span>
            <button
              type="button"
              onClick={() =>
                crumb.kind === 'col'
                  ? onSelectColumn?.(hostBlock.id, crumb.rowId, crumb.colId)
                  : onSelectRow(hostBlock.id, crumb.rowId)
              }
              className="max-w-[90px] truncate rounded px-1 py-0.5 font-medium text-sky-200/85 hover:bg-white/10 hover:text-white"
            >
              {crumb.label}
            </button>
          </span>
        ))}
        <span className="opacity-40">›</span>
        <button
          type="button"
          onClick={() => onSelectRow(hostBlock.id, row.id)}
          className={`max-w-[95px] truncate rounded px-1 py-0.5 font-medium ${
            !column
              ? 'bg-sky-500/30 text-sky-100'
              : 'text-sky-200 hover:bg-white/10 hover:text-white'
          }`}
        >
          {rowLabel}
        </button>
        {column ? (
          <>
            <span className="opacity-40">›</span>
            <span className="max-w-[95px] truncate rounded bg-sky-500/30 px-1 py-0.5 font-semibold text-white">
              {colLabel}
            </span>
          </>
        ) : null}
      </nav>

      {/* Active Viewport Banner */}
      <div className="flex items-center justify-between gap-2 rounded border border-white/10 bg-white/5 px-2 py-1 text-[11px]">
        <span className="opacity-70">Thiết bị đang chỉnh:</span>
        <span className="font-semibold text-amber-200" data-lp-inspector-active-vp={viewport}>
          {VP_LABEL[viewport]}
        </span>
      </div>

      {isRowLayoutDisabled ? (
        <div
          className="rounded border border-amber-400/40 bg-amber-500/10 p-2 text-[11px] text-amber-100"
          data-lp-row-disabled-notice="1"
        >
          Row/Column đang ở chế độ chỉ xem. Khoảng cách, thiết kế và cấu trúc hiện tại được giữ
          nguyên.
        </div>
      ) : null}

      {isColLocked ? (
        <div
          className="flex items-center gap-1.5 rounded border border-rose-400/40 bg-rose-500/10 px-2 py-1.5 text-[11px] text-rose-100"
          data-lp-locked-notice="1"
        >
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            {column ? 'Cột này' : 'Hàng này'} đang bị khóa. Mở khóa để chỉnh sửa cấu trúc hoặc nội
            dung.
          </span>
        </div>
      ) : null}

      {/* ===================== COLUMN INSPECTOR ===================== */}
      <fieldset disabled={isRowLayoutDisabled} className="contents" data-lp-row-edit-fields>
        {column && resolvedCol ? (
          <div className="space-y-3" data-lp-column-inspector={column.id}>
            {/* Visual 12-box Span Bar (Flatsome style) + exact numeric validation input */}
            <div className="space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="lp-col-span-input" className="font-semibold text-white/95">
                  Độ rộng cột{' '}
                  <span className="font-normal text-sky-300">
                    {hoverSpan ?? resolvedCol.span}/12 (
                    {Math.round(((hoverSpan ?? resolvedCol.span) / 12) * 100)}%)
                  </span>
                </label>
                {viewport !== 'desktop' && resolvedCol.isSpanOverridden ? (
                  <button
                    type="button"
                    data-lp-col-reset-span={viewport}
                    onClick={() =>
                      onSetColumnSpan(hostBlock.id, row.id, column.id, undefined, viewport)
                    }
                    disabled={isColLocked || isRowLayoutDisabled}
                    className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-sky-200 hover:bg-white/20 disabled:opacity-40"
                  >
                    Đặt lại
                  </button>
                ) : viewport !== 'desktop' ? (
                  <span className="text-[10px] opacity-55">Mặc định</span>
                ) : null}
              </div>

              {/* 12-segment visual selector bar */}
              <div
                className="grid grid-cols-12 gap-0.5 rounded-md border border-white/15 bg-black/30 p-0.5"
                data-lp-col-span-bar="1"
                onMouseLeave={() => setHoverSpan(null)}
              >
                {Array.from({ length: LP_ROW_MAX_COLUMNS }, (_, idx) => {
                  const n = idx + 1;
                  const displayLimit = hoverSpan ?? resolvedCol.span;
                  const filled = n <= displayLimit;
                  const isExact = n === resolvedCol.span;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={isColLocked || isRowLayoutDisabled}
                      data-lp-col-span-cell={n}
                      onMouseEnter={() => setHoverSpan(n)}
                      onClick={() => {
                        setSpanInput(String(n));
                        setSpanError(null);
                        onSetColumnSpan(hostBlock.id, row.id, column.id, n, viewport);
                      }}
                      className={`h-7 rounded-[3px] text-[10px] font-semibold transition disabled:opacity-40 ${
                        filled
                          ? isExact && hoverSpan === null
                            ? 'bg-sky-500 text-white shadow-xs'
                            : 'bg-sky-500/75 text-white'
                          : 'bg-white/[0.04] text-white/55 hover:bg-white/10 hover:text-white'
                      }`}
                      title={`${n}/12 (${Math.round((n / 12) * 100)}%)`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[10px] text-white/60">Hoặc nhập số (1–12):</span>
                <div className="flex items-center gap-1.5">
                  <input
                    id="lp-col-span-input"
                    data-lp-col-span-input="1"
                    type="text"
                    inputMode="numeric"
                    disabled={isColLocked || isRowLayoutDisabled}
                    value={spanInput}
                    onChange={(e) => {
                      setSpanInput(e.target.value);
                      if (spanError) setSpanError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitSpanValue(spanInput);
                      }
                    }}
                    onBlur={() => commitSpanValue(spanInput)}
                    className="w-12 rounded border border-white/20 bg-black/30 px-1.5 py-0.5 text-center text-[11px] font-semibold text-white focus:border-sky-400 focus:outline-none disabled:opacity-50"
                  />
                  <button
                    type="button"
                    data-lp-col-span-commit="1"
                    disabled={isColLocked || isRowLayoutDisabled}
                    onClick={() => commitSpanValue(spanInput)}
                    className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-sky-500 disabled:opacity-40"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>

              {spanError ? (
                <p className="text-[11px] text-rose-300" role="alert" data-lp-col-span-error="1">
                  {spanError}
                </p>
              ) : null}

              {/* Force First Position (Flatsome style beginner helper) */}
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <span className="text-[10px] text-white/75">Đưa cột lên đầu</span>
                <select
                  disabled={isColLocked}
                  data-lp-col-force-first="1"
                  value={
                    column.orderTablet === -1 && column.orderMobile === -1
                      ? 'tablet-mobile'
                      : column.orderMobile === -1
                        ? 'mobile'
                        : 'none'
                  }
                  onChange={(e) => {
                    const mode = e.target.value;
                    onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => {
                      const next = { ...prev };
                      if (mode === 'mobile') {
                        next.orderMobile = -1;
                        if (next.orderTablet === -1) delete next.orderTablet;
                      } else if (mode === 'tablet-mobile') {
                        next.orderMobile = -1;
                        next.orderTablet = -1;
                      } else {
                        if (next.orderMobile === -1) delete next.orderMobile;
                        if (next.orderTablet === -1) delete next.orderTablet;
                      }
                      return next;
                    });
                  }}
                  className="rounded border border-white/15 bg-black/30 px-2 py-1 text-[11px] text-white"
                >
                  <option value="none">Không (mặc định)</option>
                  <option value="mobile">Trên di động (Mobile)</option>
                  <option value="tablet-mobile">Trên Tablet &amp; Mobile</option>
                </select>
              </div>
            </div>

            {/* Padding 4 sides */}
            <div className="space-y-1.5 rounded border border-white/10 bg-white/[0.03] p-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white/90">Đệm trong (Padding px)</span>
                {(viewport === 'mobile' && column.paddingMobile !== undefined) ||
                (viewport === 'tablet' && column.paddingTablet !== undefined) ||
                (viewport === 'desktop' && column.padding !== undefined) ? (
                  <button
                    type="button"
                    data-lp-col-reset-padding="1"
                    disabled={isColLocked}
                    onClick={() =>
                      onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => {
                        const next = { ...prev };
                        if (viewport === 'mobile') delete next.paddingMobile;
                        else if (viewport === 'tablet') delete next.paddingTablet;
                        else delete next.padding;
                        return next;
                      })
                    }
                    className="text-[10px] text-sky-200 hover:underline"
                  >
                    Đặt lại
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => {
                  const padObj = resolvedCol.padding;
                  const val = padObj?.[side];
                  return (
                    <label key={side} className="flex flex-col gap-0.5 text-[10px]">
                      <span className="opacity-65">
                        {side === 'top'
                          ? 'Trên'
                          : side === 'right'
                            ? 'Phải'
                            : side === 'bottom'
                              ? 'Dưới'
                              : 'Trái'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={400}
                        disabled={isColLocked}
                        data-lp-col-padding={side}
                        value={val !== undefined ? val : ''}
                        placeholder="0"
                        onChange={(e) => {
                          const raw = e.target.value;
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => {
                            const base =
                              viewport === 'mobile'
                                ? prev.paddingMobile
                                : viewport === 'tablet'
                                  ? prev.paddingTablet
                                  : prev.padding;
                            const updated = updatePaddingSide(base, side, raw);
                            const next = { ...prev };
                            if (viewport === 'mobile') {
                              if (updated) next.paddingMobile = updated;
                              else delete next.paddingMobile;
                            } else if (viewport === 'tablet') {
                              if (updated) next.paddingTablet = updated;
                              else delete next.paddingTablet;
                            } else {
                              if (updated) next.padding = updated;
                              else delete next.padding;
                            }
                            return next;
                          });
                        }}
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white focus:border-sky-400 focus:outline-none"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Align, Background & Border Radius */}
            <div className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              {/* Text align icon buttons */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] opacity-75">Căn chữ</span>
                <div className="inline-flex rounded border border-white/15 bg-black/30 p-0.5">
                  {(
                    [
                      { id: 'left', icon: AlignLeft, title: 'Căn trái' },
                      { id: 'center', icon: AlignCenter, title: 'Căn giữa' },
                      { id: 'right', icon: AlignRight, title: 'Căn phải' },
                      { id: 'justify', icon: AlignJustify, title: 'Căn đều' },
                    ] as Array<{ id: LpRowColumnAlign; icon: typeof AlignLeft; title: string }>
                  ).map(({ id, icon: Icon, title }) => {
                    const active = resolvedCol.align === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={isColLocked}
                        data-lp-col-align-btn={id}
                        title={title}
                        onClick={() => {
                          const nextVal = active ? undefined : id;
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => {
                            const next = { ...prev };
                            if (viewport === 'mobile') {
                              if (nextVal) next.alignMobile = nextVal;
                              else delete next.alignMobile;
                            } else if (viewport === 'tablet') {
                              if (nextVal) next.alignTablet = nextVal;
                              else delete next.alignTablet;
                            } else {
                              if (nextVal) next.align = nextVal;
                              else delete next.align;
                            }
                            return next;
                          });
                        }}
                        className={`inline-flex h-6 w-7 items-center justify-center rounded transition ${
                          active
                            ? 'bg-sky-500 text-white'
                            : 'text-white/65 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Border radius slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="opacity-75">Bo góc cột</span>
                  <span className="text-white/80">{column.borderRadius ?? 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={2}
                  disabled={isColLocked}
                  data-lp-col-radius="1"
                  value={column.borderRadius ?? 0}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                      ...prev,
                      borderRadius: n > 0 ? n : undefined,
                    }));
                  }}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10px] opacity-70">Căn dọc</span>
                  <select
                    disabled={isColLocked}
                    data-lp-col-valign="1"
                    value={column.vAlign || 'stretch'}
                    onChange={(e) =>
                      onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                        ...prev,
                        vAlign: e.target.value as LpRowAlign,
                      }))
                    }
                    className="w-full rounded border border-white/15 bg-black/30 px-1.5 py-1 text-[11px] text-white"
                  >
                    <option value="stretch">Cao đều</option>
                    <option value="start">Trên</option>
                    <option value="center">Giữa</option>
                    <option value="end">Dưới</option>
                  </select>
                </label>

                <label className="space-y-0.5">
                  <span className="text-[10px] opacity-70">Nền cột</span>
                  <select
                    disabled={isColLocked}
                    data-lp-col-bg-type="1"
                    value={column.bgType || 'transparent'}
                    onChange={(e) => {
                      const bgType = e.target.value as LpRowBgType;
                      onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                        ...prev,
                        bgType,
                        bgValue:
                          bgType === 'transparent'
                            ? 'transparent'
                            : prev.bgValue && prev.bgValue !== 'transparent'
                              ? prev.bgValue
                              : bgType === 'gradient'
                                ? 'linear-gradient(135deg,#0A3D30,#0f766e)'
                                : '#f8fafc',
                      }));
                    }}
                    className="w-full rounded border border-white/15 bg-black/30 px-1.5 py-1 text-[11px] text-white"
                  >
                    <option value="transparent">Trong suốt</option>
                    <option value="color">Màu đơn</option>
                    <option value="gradient">Gradient</option>
                  </select>
                </label>
              </div>

              {column.bgType && column.bgType !== 'transparent' ? (
                <div className="flex items-center gap-1.5">
                  {column.bgType === 'color' ? (
                    <input
                      type="color"
                      disabled={isColLocked}
                      value={
                        /^#[0-9a-f]{6}$/i.test(column.bgValue || '') ? column.bgValue : '#f8fafc'
                      }
                      onChange={(e) =>
                        onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                          ...prev,
                          bgType: 'color',
                          bgValue: e.target.value,
                        }))
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                  ) : null}
                  <input
                    type="text"
                    disabled={isColLocked}
                    data-lp-col-bg-value="1"
                    value={column.bgValue || ''}
                    placeholder="#ffffff hoặc linear-gradient(...)"
                    onChange={(e) => {
                      const safe = sanitizeRowBgValue(e.target.value);
                      if (safe !== undefined || e.target.value === '') {
                        onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                          ...prev,
                          bgValue: safe,
                        }));
                      }
                    }}
                    className="min-w-0 flex-1 rounded border border-white/15 bg-black/25 px-2 py-1 text-[11px] text-white"
                  />
                </div>
              ) : null}
            </div>

            {/* Visibility by device & Lock */}
            <div className="space-y-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              <div className="font-semibold text-white/90">Hiển thị theo thiết bị &amp; Khóa</div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  {
                    vp: 'desktop' as const,
                    label: 'Desktop',
                    icon: Monitor,
                    hidden: column.hiddenDesktop ?? column.hidden === true,
                  },
                  {
                    vp: 'tablet' as const,
                    label: 'Tablet',
                    icon: Tablet,
                    hidden: column.hiddenTablet ?? column.hidden === true,
                  },
                  {
                    vp: 'mobile' as const,
                    label: 'Di động',
                    icon: Smartphone,
                    hidden: column.hiddenMobile ?? column.hiddenTablet ?? column.hidden === true,
                  },
                ].map(({ vp, label, icon: Icon, hidden }) => (
                  <button
                    key={vp}
                    type="button"
                    data-lp-col-toggle-hidden={vp}
                    onClick={() =>
                      onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => {
                        if (vp === 'mobile') {
                          return {
                            ...prev,
                            hiddenMobile: !(
                              prev.hiddenMobile ??
                              prev.hiddenTablet ??
                              prev.hidden === true
                            ),
                          };
                        }
                        if (vp === 'tablet') {
                          return {
                            ...prev,
                            hiddenTablet: !(prev.hiddenTablet ?? prev.hidden === true),
                          };
                        }
                        return {
                          ...prev,
                          hiddenDesktop: !(prev.hiddenDesktop ?? prev.hidden === true),
                        };
                      })
                    }
                    className={`inline-flex items-center justify-center gap-1 rounded border px-1.5 py-1 text-[10px] font-medium transition ${
                      hidden
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
                    }`}
                    title={
                      hidden ? `Đang ẩn trên ${label} — bấm để hiện lại` : `Bấm để ẩn trên ${label}`
                    }
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{hidden ? `Ẩn ${label}` : label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-lp-col-toggle-lock="1"
                disabled={isRowLocked}
                onClick={() =>
                  onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                    ...prev,
                    locked: !(prev.locked === true),
                  }))
                }
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium ${
                  column.locked
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
                } disabled:opacity-40`}
              >
                {column.locked ? (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>Đang khóa cột — Bấm mở khóa</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-3 w-3" />
                    <span>Khóa chỉnh sửa cột</span>
                  </>
                )}
              </button>
            </div>

            {/* Collapsible Advanced */}
            <div className="rounded-lg border border-white/10 bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                className="flex w-full items-center justify-between px-2.5 py-1.5 text-[11px] font-medium text-white/80 hover:bg-white/5"
              >
                <span>Nâng cao (Nhãn, Order, Class, ID)</span>
                {advancedOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              {advancedOpen ? (
                <div className="space-y-1.5 border-t border-white/10 p-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="block space-y-0.5">
                      <span className="text-[10px] opacity-65">Nhãn trong cây</span>
                      <input
                        type="text"
                        disabled={isColLocked}
                        value={column.label || ''}
                        placeholder={`Cột ${colIndex + 1}`}
                        onChange={(e) =>
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                            ...prev,
                            label: e.target.value.replace(/[<>]/g, '').slice(0, 60) || undefined,
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/25 px-2 py-1 text-[11px] text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] opacity-65">Thứ tự (Order)</span>
                      <input
                        type="number"
                        min={-12}
                        max={24}
                        disabled={isColLocked}
                        data-lp-col-order="1"
                        value={resolvedCol.order ?? 0}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (!Number.isFinite(n)) return;
                          const rounded = Math.max(-12, Math.min(24, Math.round(n)));
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                            ...prev,
                            ...(viewport === 'mobile'
                              ? { orderMobile: rounded }
                              : viewport === 'tablet'
                                ? { orderTablet: rounded }
                                : { orderDesktop: rounded }),
                          }));
                        }}
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] opacity-65">CSS Class</span>
                      <input
                        type="text"
                        disabled={isColLocked}
                        value={column.cssClass || ''}
                        onChange={(e) =>
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                            ...prev,
                            cssClass: sanitizeRowCssClassList(e.target.value),
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] opacity-65">DOM ID</span>
                      <input
                        type="text"
                        disabled={isColLocked}
                        value={column.cssId || ''}
                        onChange={(e) =>
                          onUpdateColumn(hostBlock.id, row.id, column.id, (prev) => ({
                            ...prev,
                            cssId: sanitizeRowCssId(e.target.value),
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                      />
                    </label>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isColLocked}
                  data-lp-inspector-col-add-el="1"
                  onClick={() =>
                    onRequestAddElement({
                      sectionId: hostBlock.id,
                      rowId: row.id,
                      colId: column.id,
                      colIndex,
                    })
                  }
                  className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  + Thêm phần tử
                </button>
                {onSubdivideColumn ? (
                  <button
                    type="button"
                    disabled={isColLocked || isRowLayoutDisabled}
                    data-lp-inspector-col-subdivide="1"
                    onClick={() =>
                      onSubdivideColumn({
                        sectionId: hostBlock.id,
                        rowId: row.id,
                        colId: column.id,
                        colIndex,
                      })
                    }
                    className="rounded bg-sky-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-sky-500 disabled:opacity-40"
                  >
                    + Chia cột con
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectRow(hostBlock.id, row.id)}
                  className="rounded border border-white/15 px-2 py-1 text-[11px] text-white/80 hover:bg-white/10"
                >
                  Cài đặt Row
                </button>
                <button
                  type="button"
                  disabled={isColLocked || row.columns.length <= 1}
                  data-lp-inspector-col-delete="1"
                  onClick={() => onDeleteColumn(hostBlock.id, row.id, column.id)}
                  className="rounded border border-rose-400/40 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
                >
                  Xóa cột
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ===================== ROW INSPECTOR ===================== */
          <div className="space-y-3" data-lp-row-inspector={row.id}>
            {/* Preset Picker */}
            <div className="space-y-1.5 rounded border border-white/10 bg-white/[0.03] p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white/90">Chia cột (Preset 12 track)</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-sky-200">
                  {row.mode === 'equal' ? 'Chia đều' : 'Lưới 12 phần'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {LP_ROW_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!canEditStructure}
                    data-lp-row-preset-btn={preset.id}
                    onClick={() => handlePresetClick(preset.id)}
                    className="rounded border border-white/15 bg-white/5 px-1.5 py-1 text-center text-[10px] text-white/90 hover:border-sky-400 hover:bg-sky-500/20 disabled:opacity-40"
                    title={preset.description}
                  >
                    {preset.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                <button
                  type="button"
                  disabled={!canEditStructure}
                  data-lp-row-add-col="1"
                  onClick={() => {
                    if (row.columns.length >= LP_ROW_MAX_COLUMNS) {
                      setColLimitReached(true);
                      return;
                    }
                    setColLimitReached(false);
                    onAddColumn(hostBlock.id, row.id);
                  }}
                  className="rounded bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500 disabled:opacity-40"
                >
                  + Thêm cột ({row.columns.length}/12)
                </button>
                <button
                  type="button"
                  disabled={!canEditStructure}
                  onClick={() => handlePresetClick('equal-2')}
                  className="rounded border border-white/15 px-2 py-1 text-[10px] text-white/80 hover:bg-white/10 disabled:opacity-40"
                >
                  Chuyển Chia đều
                </button>
              </div>

              {colLimitReached ? (
                <div
                  className="space-y-1 rounded border border-amber-400/50 bg-amber-500/15 p-2 text-[11px] text-amber-100"
                  data-lp-row-limit-warning="1"
                >
                  <div>Hàng này đã đạt tối đa 12 cột.</div>
                  <button
                    type="button"
                    data-lp-row-create-new-from-limit="1"
                    onClick={() => {
                      setColLimitReached(false);
                      onCreateRowAfter(hostBlock.id, row.id, 'two-col');
                    }}
                    className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    + Tạo Row mới phía dưới
                  </button>
                </div>
              ) : null}

              {pendingReduce ? (
                <div
                  className="space-y-1.5 rounded border border-sky-400/60 bg-sky-950/80 p-2 text-[11px] text-sky-50"
                  data-lp-preset-reduce-preview="1"
                >
                  <div className="font-semibold text-sky-200">Xác nhận gộp nội dung cột dư</div>
                  <p className="text-[10px] text-white/85">{pendingReduce.preview.summary}</p>
                  {(blocksById && pendingReduce.preview.movedBlockIds.length > 0) ||
                  (pendingReduce.preview.movedRowIds &&
                    pendingReduce.preview.movedRowIds.length > 0) ? (
                    <ul className="list-disc space-y-0.5 pl-4 text-[10px] text-white/80">
                      {blocksById
                        ? pendingReduce.preview.movedBlockIds.map((id) => {
                            const b = blocksById.get(id);
                            return (
                              <li key={id}>
                                {b?.layerName || b?.type || id} → cuối Cột{' '}
                                {pendingReduce.preview.targetColIndex + 1}
                              </li>
                            );
                          })
                        : null}
                      {(pendingReduce.preview.movedRowIds || []).map((rId) => {
                        const movedRow = allRows.find((r) => r.id === rId);
                        return (
                          <li key={`row:${rId}`}>
                            {movedRow?.label || 'Row con'} → cuối Cột{' '}
                            {pendingReduce.preview.targetColIndex + 1}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      data-lp-preset-reduce-cancel="1"
                      onClick={() => setPendingReduce(null)}
                      className="rounded border border-white/20 px-2 py-0.5 text-[10px] text-white hover:bg-white/10"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      data-lp-preset-reduce-confirm="1"
                      onClick={() => {
                        const id = pendingReduce.presetId;
                        setPendingReduce(null);
                        onApplyPreset(hostBlock.id, row.id, id, true);
                      }}
                      className="rounded bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-sky-400"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Quick 1-click Flatsome Controls: Spacing, Column Style, Width, Vertical Align */}
            <div className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              {/* Quick Column Spacing (GapX presets) */}
              <div className="space-y-1">
                <span className="text-[10px] font-medium text-white/75">Khoảng cách cột nhanh</span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { label: 'Sát', value: 0 },
                      { label: 'Nhỏ', value: 12 },
                      { label: 'Vừa', value: 24 },
                      { label: 'Lớn', value: 40 },
                    ] as const
                  ).map((opt) => {
                    const active = resolved.gapX === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isRowLocked}
                        data-lp-row-gap-preset={opt.value}
                        onClick={() =>
                          onUpdateRow(hostBlock.id, row.id, (prev) => {
                            if (viewport === 'desktop') return { ...prev, gapX: opt.value };
                            return {
                              ...prev,
                              responsive: {
                                ...(prev.responsive || {}),
                                [viewport]: {
                                  ...(prev.responsive?.[viewport] || {}),
                                  gapX: opt.value,
                                },
                              },
                            };
                          })
                        }
                        className={`rounded border px-1 py-1 text-[10px] font-medium transition disabled:opacity-40 ${
                          active
                            ? 'border-sky-400 bg-sky-500/30 text-white'
                            : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Column Style */}
              <div className="space-y-1">
                <span className="text-[10px] font-medium text-white/75">Kiểu hiển thị cột</span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'normal', label: 'Thường' },
                      { id: 'divided', label: 'Kẻ ngăn' },
                      { id: 'dashed', label: 'Nét đứt' },
                      { id: 'shadow', label: 'Đổ bóng' },
                    ] as Array<{ id: LpRowColStyle; label: string }>
                  ).map((st) => {
                    const active = (row.colStyle || 'normal') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        disabled={isRowLocked}
                        data-lp-row-col-style-btn={st.id}
                        onClick={() =>
                          onUpdateRow(hostBlock.id, row.id, (prev) => ({
                            ...prev,
                            colStyle: st.id === 'normal' ? undefined : st.id,
                          }))
                        }
                        className={`rounded border px-1 py-1 text-[10px] font-medium transition disabled:opacity-40 ${
                          active
                            ? 'border-sky-400 bg-sky-500/30 text-white'
                            : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Row Width Mode */}
              <div className="space-y-1">
                <span className="text-[10px] font-medium text-white/75">Chiều rộng hàng</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'container', label: 'Khung chuẩn' },
                      { id: 'full', label: 'Tràn viền' },
                      { id: 'custom', label: 'Tùy chỉnh' },
                    ] as Array<{ id: LpRowWidthMode; label: string }>
                  ).map((wm) => {
                    const active = (row.widthMode || 'container') === wm.id;
                    return (
                      <button
                        key={wm.id}
                        type="button"
                        disabled={isRowLocked}
                        data-lp-row-width-mode-btn={wm.id}
                        onClick={() =>
                          onUpdateRow(hostBlock.id, row.id, (prev) => ({
                            ...prev,
                            widthMode: wm.id === 'container' ? undefined : wm.id,
                            ...(wm.id === 'full' ? { maxWidth: undefined } : {}),
                          }))
                        }
                        className={`rounded border px-1.5 py-1 text-[10px] font-medium transition disabled:opacity-40 ${
                          active
                            ? 'border-sky-400 bg-sky-500/30 text-white'
                            : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {wm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Vertical Align */}
              <div className="space-y-1">
                <span className="text-[10px] font-medium text-white/75">Căn dọc cột</span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'start', label: 'Trên' },
                      { id: 'stretch', label: 'Cao đều' },
                      { id: 'center', label: 'Giữa' },
                      { id: 'end', label: 'Dưới' },
                    ] as Array<{ id: LpRowAlign; label: string }>
                  ).map((al) => {
                    const active = (resolved.align || 'start') === al.id;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        disabled={isRowLocked}
                        data-lp-row-align-btn={al.id}
                        onClick={() =>
                          onUpdateRow(hostBlock.id, row.id, (prev) => ({
                            ...prev,
                            align: al.id,
                          }))
                        }
                        className={`rounded border px-1 py-1 text-[10px] font-medium transition disabled:opacity-40 ${
                          active
                            ? 'border-sky-400 bg-sky-500/30 text-white'
                            : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {al.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2">
                {(['gapX', 'gapY'] as const).map((field) => {
                  const isX = field === 'gapX';
                  const hasOv =
                    viewport === 'tablet'
                      ? row.responsive?.tablet?.[field] !== undefined
                      : viewport === 'mobile'
                        ? row.responsive?.mobile?.[field] !== undefined
                        : false;
                  const val = resolved[field];
                  return (
                    <label key={field} className="space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] opacity-75">
                          {isX ? 'Khoảng cách ngang' : 'Khoảng cách dọc'} (px)
                        </span>
                        {viewport !== 'desktop' && hasOv ? (
                          <button
                            type="button"
                            data-lp-row-reset-gap={field}
                            disabled={isRowLocked}
                            onClick={() =>
                              onUpdateRow(hostBlock.id, row.id, (prev) => {
                                const nextResp = { ...(prev.responsive || {}) };
                                const vpBag = { ...(nextResp[viewport] || {}) };
                                delete vpBag[field];
                                if (Object.keys(vpBag).length) nextResp[viewport] = vpBag;
                                else delete nextResp[viewport];
                                return {
                                  ...prev,
                                  ...(Object.keys(nextResp).length
                                    ? { responsive: nextResp }
                                    : { responsive: undefined }),
                                };
                              })
                            }
                            className="text-[9px] text-sky-300 hover:underline"
                          >
                            Đặt lại
                          </button>
                        ) : null}
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={160}
                        disabled={isRowLocked}
                        data-lp-row-gap={field}
                        value={val}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') return;
                          const n = Number(raw);
                          if (!Number.isFinite(n) || n < 0 || n > 160) return;
                          const rounded = Math.round(n);
                          onUpdateRow(hostBlock.id, row.id, (prev) => {
                            if (viewport === 'desktop') {
                              return { ...prev, [field]: rounded };
                            }
                            return {
                              ...prev,
                              responsive: {
                                ...(prev.responsive || {}),
                                [viewport]: {
                                  ...(prev.responsive?.[viewport] || {}),
                                  [field]: rounded,
                                },
                              },
                            };
                          });
                        }}
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10px] opacity-75">Độ rộng tối đa (px)</span>
                  <input
                    type="number"
                    min={240}
                    max={2400}
                    disabled={isRowLocked}
                    data-lp-row-max-width="1"
                    value={resolved.maxWidth ?? ''}
                    placeholder="100% khung"
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      onUpdateRow(hostBlock.id, row.id, (prev) => ({
                        ...prev,
                        maxWidth: raw
                          ? Math.max(240, Math.min(2400, Math.round(Number(raw) || 1200)))
                          : undefined,
                      }));
                    }}
                    className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                  />
                </label>

                <label className="space-y-0.5">
                  <span className="text-[10px] opacity-75">Căn dọc hàng</span>
                  <select
                    disabled={isRowLocked}
                    data-lp-row-align="1"
                    value={resolved.align || 'start'}
                    onChange={(e) =>
                      onUpdateRow(hostBlock.id, row.id, (prev) => ({
                        ...prev,
                        align: e.target.value as LpRowAlign,
                      }))
                    }
                    className="w-full rounded border border-white/15 bg-black/30 px-1.5 py-1 text-[11px] text-white"
                  >
                    <option value="start">Trên (start)</option>
                    <option value="center">Giữa (center)</option>
                    <option value="end">Dưới (end)</option>
                    <option value="stretch">Bằng chiều cao (stretch)</option>
                  </select>
                </label>
              </div>

              {/* Row Padding 4 sides */}
              <div className="space-y-1 pt-0.5">
                <span className="text-[10px] opacity-75">Đệm trong Row (Padding px)</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                    <label key={side} className="flex flex-col gap-0.5 text-[10px]">
                      <span className="opacity-60">
                        {side === 'top'
                          ? 'Trên'
                          : side === 'right'
                            ? 'Phải'
                            : side === 'bottom'
                              ? 'Dưới'
                              : 'Trái'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={400}
                        disabled={isRowLocked}
                        data-lp-row-padding={side}
                        value={resolved.padding?.[side] !== undefined ? resolved.padding[side] : ''}
                        placeholder="0"
                        onChange={(e) => {
                          const raw = e.target.value;
                          onUpdateRow(hostBlock.id, row.id, (prev) => {
                            if (viewport === 'desktop')
                              return {
                                ...prev,
                                padding: updatePaddingSide(prev.padding, side, raw),
                              };
                            const responsive = { ...(prev.responsive || {}) };
                            const override = { ...(responsive[viewport] || {}) };
                            const padding = updatePaddingSide(override.padding, side, raw);
                            if (padding) override.padding = padding;
                            else delete override.padding;
                            if (Object.keys(override).length) responsive[viewport] = override;
                            else delete responsive[viewport];
                            return {
                              ...prev,
                              responsive: Object.keys(responsive).length ? responsive : undefined,
                            };
                          });
                        }}
                        className="w-full rounded border border-white/15 bg-black/25 px-1.5 py-1 text-[11px] text-white"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Row Background */}
              <div className="space-y-1 pt-0.5">
                <span className="text-[10px] opacity-75">Nền Row</span>
                <select
                  disabled={isRowLocked}
                  data-lp-row-bg-type="1"
                  value={row.bgType || 'transparent'}
                  onChange={(e) => {
                    const bgType = e.target.value as LpRowBgType;
                    onUpdateRow(hostBlock.id, row.id, (prev) => ({
                      ...prev,
                      bgType,
                      bgValue:
                        bgType === 'transparent'
                          ? 'transparent'
                          : prev.bgValue && prev.bgValue !== 'transparent'
                            ? prev.bgValue
                            : bgType === 'gradient'
                              ? 'linear-gradient(135deg,#0A3D30,#0f766e)'
                              : '#f8fafc',
                    }));
                  }}
                  className="w-full rounded border border-white/15 bg-black/30 px-1.5 py-1 text-[11px] text-white"
                >
                  <option value="transparent">Trong suốt (transparent)</option>
                  <option value="color">Màu đơn</option>
                  <option value="gradient">Gradient</option>
                </select>
                {row.bgType && row.bgType !== 'transparent' ? (
                  <input
                    type="text"
                    disabled={isRowLocked}
                    value={row.bgValue || ''}
                    onChange={(e) => {
                      const safe = sanitizeRowBgValue(e.target.value);
                      if (safe !== undefined || e.target.value === '') {
                        onUpdateRow(hostBlock.id, row.id, (prev) => ({ ...prev, bgValue: safe }));
                      }
                    }}
                    className="w-full rounded border border-white/15 bg-black/25 px-2 py-1 text-[11px] text-white"
                  />
                ) : null}
              </div>
            </div>

            {/* Row Visibility by Device & Lock */}
            <div className="space-y-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              <div className="font-semibold text-white/90">Hiển thị theo thiết bị &amp; Khóa</div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  {
                    vp: 'desktop' as const,
                    label: 'Desktop',
                    icon: Monitor,
                    hidden: row.hiddenDesktop ?? row.hidden === true,
                  },
                  {
                    vp: 'tablet' as const,
                    label: 'Tablet',
                    icon: Tablet,
                    hidden: row.responsive?.tablet?.hidden ?? row.hidden === true,
                  },
                  {
                    vp: 'mobile' as const,
                    label: 'Di động',
                    icon: Smartphone,
                    hidden: resolveRowViewportLayout(row, 'mobile').hidden,
                  },
                ].map(({ vp, label, icon: Icon, hidden }) => (
                  <button
                    key={vp}
                    type="button"
                    data-lp-row-toggle-hidden={vp}
                    onClick={() =>
                      onUpdateRow(hostBlock.id, row.id, (prev) => {
                        if (vp === 'desktop') {
                          return {
                            ...prev,
                            hiddenDesktop: !(prev.hiddenDesktop ?? prev.hidden === true),
                          };
                        }
                        const curHidden = resolveRowViewportLayout(prev, vp).hidden;
                        return {
                          ...prev,
                          responsive: {
                            ...(prev.responsive || {}),
                            [vp]: {
                              ...(prev.responsive?.[vp] || {}),
                              hidden: !curHidden,
                            },
                          },
                        };
                      })
                    }
                    className={`inline-flex items-center justify-center gap-1 rounded border px-1.5 py-1 text-[10px] font-medium transition ${
                      hidden
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
                    }`}
                    title={
                      hidden ? `Đang ẩn trên ${label} — bấm để hiện lại` : `Bấm để ẩn trên ${label}`
                    }
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{hidden ? `Ẩn ${label}` : label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-lp-row-toggle-lock="1"
                disabled={isAncestorLocked}
                onClick={() =>
                  onUpdateRow(hostBlock.id, row.id, (prev) => ({
                    ...prev,
                    locked: !(prev.locked === true),
                  }))
                }
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium ${
                  row.locked
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
                } disabled:opacity-40`}
              >
                {row.locked ? (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>Đang khóa Row — Bấm mở khóa</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-3 w-3" />
                    <span>Khóa chỉnh sửa Row</span>
                  </>
                )}
              </button>
            </div>

            {/* Row Actions */}
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
              <button
                type="button"
                disabled={isAncestorLocked}
                data-lp-inspector-row-duplicate="1"
                onClick={() => onDuplicateRow(hostBlock.id, row.id)}
                className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-white/90 hover:bg-white/10 disabled:opacity-40"
              >
                Nhân bản Row
              </button>
              <button
                type="button"
                disabled={isRowLocked}
                data-lp-inspector-row-delete="1"
                onClick={() => onDeleteRow(hostBlock.id, row.id)}
                className="rounded border border-rose-400/40 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
              >
                Xóa Row
              </button>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
