'use client';

import { useEffect, useRef, useState } from 'react';
import {
  parseLpCustomSpans,
  previewCustomLpRowLayout,
  type LandingPageBlock,
  type LpRowConfig,
  type LpRowLayoutDefinition,
  type LpRowMode,
  type LpRowColStyle,
  type LpRowWidthMode,
} from '@marketingspa/shared';

const balanced = (n: number) =>
  Array.from({ length: n }, (_, i) => Math.floor(12 / n) + (i < 12 % n ? 1 : 0));

export function LandingPageCustomRowBuilder({
  row,
  blocks,
  sectionId,
  editRowId,
  disabled,
  onApply,
}: {
  row?: LpRowConfig;
  blocks: LandingPageBlock[];
  sectionId: string | null;
  editRowId?: string | null;
  disabled: boolean;
  onApply: (layout: LpRowLayoutDefinition, confirmReduce: boolean) => void;
}) {
  const [mode, setMode] = useState<LpRowMode>(row?.mode || 'grid12');
  const [count, setCount] = useState(String(row?.columns.length || 2));
  const [ratios, setRatios] = useState(row?.columns.map((c) => c.spanDesktop).join('-') || '6-6');
  const [colStyle, setColStyle] = useState<LpRowColStyle>(row?.colStyle || 'normal');
  const [widthMode, setWidthMode] = useState<LpRowWidthMode>(row?.widthMode || 'container');
  const [pending, setPending] = useState<{ layout: LpRowLayoutDefinition; summary: string } | null>(
    null,
  );
  const [error, setError] = useState('');
  const bar = useRef<HTMLDivElement>(null),
    cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);
  const parsed = parseLpCustomSpans(ratios),
    number = Number(count);
  const countValid = /^\d+$/.test(count) && Number.isInteger(number) && number >= 1 && number <= 12;
  const valid = mode === 'grid12' ? parsed.ok : countValid;
  const spans = mode === 'equal' && countValid ? (Array(number).fill(1) as number[]) : parsed.spans;
  const locked = disabled || Boolean(row?.locked || row?.columns.some((c) => c.locked));
  function changeCount(raw: string) {
    setCount(raw);
    setPending(null);
    setError('');
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 1 && n <= 12) setRatios(balanced(n).join('-'));
  }
  function submit(confirm = false, previous?: LpRowLayoutDefinition) {
    if (locked || !sectionId || (!previous && !valid)) return;
    const layout = previous || { mode, spans, colStyle, widthMode };
    try {
      if (editRowId && !confirm) {
        const preview = previewCustomLpRowLayout(blocks, sectionId, editRowId, layout.spans, {
          mode: layout.mode,
        });
        if (preview.requiresConfirm) {
          setPending({ layout, summary: preview.summary });
          return;
        }
      }
      onApply(layout, confirm);
      setPending(null);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa đổi được bố cục.');
    }
  }
  function adjustPair(index: number, delta: number, origin = parsed.spans) {
    if (locked || mode !== 'grid12' || !parsed.ok || !origin[index] || !origin[index + 1]) return;
    const next = [...origin],
      total = next[index]! + next[index + 1]!;
    next[index] = Math.max(1, Math.min(total - 1, next[index]! + delta));
    next[index + 1] = total - next[index]!;
    setRatios(next.join('-'));
    setPending(null);
  }
  return (
    <div
      data-lp-row-custom="1"
      className="space-y-3 rounded-lg border border-sky-300 bg-white p-3 text-xs text-slate-900"
    >
      <div className="font-semibold">Chia cột tùy ý</div>
      <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
        {(['grid12', 'equal'] as const).map((value) => (
          <button
            key={value}
            type="button"
            data-lp-custom-mode={value}
            aria-pressed={mode === value}
            disabled={locked}
            onClick={() => {
              setMode(value);
              setPending(null);
              if (value === 'grid12' && countValid) setRatios(balanced(number).join('-'));
            }}
            className={`rounded px-2 py-1.5 font-medium disabled:opacity-40 ${mode === value ? 'bg-sky-700 text-white' : 'text-slate-700'}`}
          >
            {value === 'grid12' ? 'Tỷ lệ 12 phần' : 'Chia đều'}
          </button>
        ))}
      </div>
      <label className="flex items-center justify-between gap-2">
        Số cột
        <input
          data-lp-custom-count
          type="number"
          min={1}
          max={12}
          step={1}
          value={count}
          disabled={locked}
          onChange={(e) => changeCount(e.target.value)}
          className="w-20 rounded border border-slate-300 bg-white p-1.5 text-slate-900"
        />
      </label>
      <div className="grid grid-cols-6 gap-1">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            disabled={locked}
            onClick={() => changeCount(String(n))}
            className={`rounded border py-1 ${number === n ? 'border-sky-500 bg-sky-50' : 'border-slate-200'}`}
          >
            {n}
          </button>
        ))}
      </div>
      {mode === 'grid12' ? (
        <label className="block space-y-1">
          <span>Tỷ lệ các cột</span>
          <input
            data-lp-custom-ratios
            value={ratios}
            placeholder="Ví dụ: 3-6-3 hoặc 5/7"
            disabled={locked}
            onChange={(e) => {
              setRatios(e.target.value);
              setPending(null);
              const p = parseLpCustomSpans(e.target.value);
              if (p.ok) setCount(String(p.spans.length));
            }}
            className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-slate-900"
          />
        </label>
      ) : (
        <p className="text-[11px] text-slate-600">
          {countValid ? `${number} cột có chiều rộng bằng nhau.` : 'Chọn từ 1 đến 12 cột.'}
        </p>
      )}
      <div
        ref={bar}
        data-lp-custom-bar
        className="relative flex h-12 gap-0.5 rounded bg-slate-100 p-1"
        aria-label="Xem trước tỷ lệ cột"
      >
        {(spans.length ? spans : [12]).map((span, i) => (
          <div
            key={i}
            className="relative flex min-w-0 items-center justify-center rounded border border-sky-400 bg-sky-50 text-[10px] text-sky-900"
            style={{ flexGrow: span, flexBasis: 0 }}
          >
            {mode === 'equal' ? `1/${spans.length}` : `${span}/12`}
            {mode === 'grid12' && i < spans.length - 1 ? (
              <span
                role="separator"
                tabIndex={locked ? -1 : 0}
                aria-label={`Kéo tỷ lệ cột ${i + 1} và ${i + 2}`}
                aria-orientation="vertical"
                data-lp-custom-splitter={i}
                className="absolute -right-1 z-10 h-full w-2 cursor-col-resize rounded bg-sky-500/50 focus:bg-sky-600"
                style={{ touchAction: 'none' }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    adjustPair(i, e.key === 'ArrowRight' ? 1 : -1);
                  }
                }}
                onPointerDown={(e) => {
                  if (locked || !valid || !bar.current) return;
                  e.preventDefault();
                  cleanup.current?.();
                  const start = e.clientX,
                    base = [...parsed.spans],
                    width = bar.current.getBoundingClientRect().width;
                  const move = (ev: PointerEvent) =>
                    adjustPair(i, Math.round((ev.clientX - start) / Math.max(1, width / 12)), base);
                  const end = () => {
                    window.removeEventListener('pointermove', move);
                    window.removeEventListener('pointerup', end);
                    window.removeEventListener('pointercancel', cancel);
                    window.removeEventListener('keydown', key, true);
                    cleanup.current = null;
                  };
                  const cancel = () => {
                    setRatios(base.join('-'));
                    end();
                  };
                  const key = (ev: KeyboardEvent) => {
                    if (ev.key === 'Escape') cancel();
                  };
                  window.addEventListener('pointermove', move);
                  window.addEventListener('pointerup', end);
                  window.addEventListener('pointercancel', cancel);
                  window.addEventListener('keydown', key, true);
                  cleanup.current = end;
                }}
              />
            ) : null}
          </div>
        ))}
      </div>
      {!valid ? (
        <p role="status" className="text-[11px] text-amber-700">
          {mode === 'grid12' ? parsed.error : 'Số cột phải từ 1 đến 12.'}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span>Kiểu cột</span>
          <select
            aria-label="Kiểu cột"
            value={colStyle}
            disabled={locked}
            onChange={(e) => setColStyle(e.target.value as LpRowColStyle)}
            className="w-full rounded border border-slate-300 bg-white p-1.5 text-slate-900"
          >
            <option value="normal">Mặc định</option>
            <option value="divided">Vách ngăn</option>
            <option value="dashed">Nét đứt</option>
            <option value="shadow">Đổ bóng</option>
          </select>
        </label>
        <label className="space-y-1">
          <span>Độ rộng Row</span>
          <select
            aria-label="Độ rộng Row"
            value={widthMode}
            disabled={locked}
            onChange={(e) => setWidthMode(e.target.value as LpRowWidthMode)}
            className="w-full rounded border border-slate-300 bg-white p-1.5 text-slate-900"
          >
            <option value="container">Khung chuẩn</option>
            <option value="full">Tràn viền</option>
            {row?.widthMode === 'custom' ? <option value="custom">Độ rộng đang dùng</option> : null}
          </select>
        </label>
      </div>
      <button
        type="button"
        data-lp-custom-apply
        disabled={locked || !valid || !sectionId}
        onClick={() => submit()}
        className="w-full rounded bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-40"
      >
        Áp dụng chia cột
      </button>
      {error ? (
        <p role="alert" className="text-[11px] text-amber-700">
          {error}
        </p>
      ) : null}
      {pending ? (
        <div
          data-lp-preset-reduce-preview="1"
          className="space-y-2 rounded border border-amber-300 bg-amber-50 p-2 text-[11px]"
        >
          <p>{pending.summary}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              data-lp-preset-reduce-cancel
              onClick={() => setPending(null)}
              className="rounded border px-2 py-1"
            >
              Hủy
            </button>
            <button
              type="button"
              data-lp-preset-reduce-confirm
              onClick={() => submit(true, pending.layout)}
              className="rounded bg-sky-700 px-2 py-1 text-white"
            >
              Xác nhận gộp an toàn
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
