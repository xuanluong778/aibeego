'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { LpElementDirection } from '@marketingspa/shared';
import { resolveHit } from './landing-page-element-vertical-toolbar';
import { isSectionLevelElement, type LpSelectionTarget } from './landing-page-canvas-selection';

export const LP_DIRECTIONAL_ELEMENTS = [
  { id: 'row', label: 'Row — Chia cột tùy ý', icon: '▥' },
  { id: 'heading', label: 'Tiêu đề', icon: 'H' },
  { id: 'paragraph', label: 'Text / Đoạn văn', icon: 'T' },
  { id: 'image', label: 'Hình ảnh', icon: '▧' },
  { id: 'button', label: 'Nút bấm', icon: '▣' },
  { id: 'form', label: 'Biểu mẫu', icon: '☷' },
  { id: 'video', label: 'Video', icon: '▷' },
  { id: 'countdown', label: 'Đếm ngược', icon: '◷' },
  { id: 'list', label: 'Danh sách', icon: '≡' },
  { id: 'gallery', label: 'Thư viện ảnh', icon: '▦' },
] as const;
export type LpDirectionalElementKind = (typeof LP_DIRECTIONAL_ELEMENTS)[number]['id'];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
const gesture =
  '[data-lp-free-dragging="1"],[data-lp-free-resizing="1"],[data-lp-free-rotating="1"],[data-lp-group-dragging="1"],[data-lp-inline-editing="1"]';
type Hit = NonNullable<ReturnType<typeof resolveHit>>;
export function LandingPageElementAddOverlay({
  enabled,
  canvasRootRef,
  isLocked,
  onSelect,
  onSettings,
  onOpen,
  onPick,
}: {
  enabled: boolean;
  canvasRootRef: RefObject<HTMLElement | null>;
  isLocked: (t: LpSelectionTarget) => boolean;
  onSelect: (t: LpSelectionTarget) => void;
  onSettings: (t: LpSelectionTarget) => void;
  onOpen: (t: LpSelectionTarget, d: LpElementDirection) => void;
  onPick: (t: LpSelectionTarget, d: LpElementDirection, kind: LpDirectionalElementKind) => void;
}) {
  const [hit, setHit] = useState<Hit | null>(null),
    [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(
      null,
    );
  const [popup, setPopup] = useState<{
      target: LpSelectionTarget;
      direction: LpElementDirection;
      x: number;
      y: number;
    } | null>(null),
    [query, setQuery] = useState('');
  const current = useRef({ hit, popup, isLocked, onSelect, onSettings, onOpen, onPick });
  current.current = { hit, popup, isLocked, onSelect, onSettings, onOpen, onPick };
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    trigger = useRef<HTMLButtonElement | null>(null),
    composing = useRef(false);
  useEffect(() => {
    if (!enabled) {
      setHit(null);
      setPopup(null);
      return;
    }
    const clear = () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
    };
    const close = () => {
      setPopup(null);
      setHit(null);
    };
    const move = (e: PointerEvent) => {
      const from = e.target instanceof HTMLElement ? e.target : null;
      if (from?.closest('[data-lp-element-add-overlay],[data-lp-element-add-popover]')) {
        clear();
        return;
      }
      if (current.current.popup) return;
      if (composing.current || document.querySelector(gesture)) {
        close();
        return;
      }
      const next = from && canvasRootRef.current?.contains(from) ? resolveHit(from) : null;
      if (
        next &&
        (!isSectionLevelElement(next.target.element) || Boolean(next.target.field)) &&
        !current.current.isLocked(next.target)
      ) {
        clear();
        setHit((old) => (old?.anchor === next.anchor ? old : next));
      } else if (!closeTimer.current)
        closeTimer.current = setTimeout(() => {
          setHit(null);
          closeTimer.current = null;
        }, 180);
    };
    const down = (e: PointerEvent) => {
      const from = e.target instanceof HTMLElement ? e.target : null;
      if (
        current.current.popup &&
        !from?.closest('[data-lp-element-add-popover],[data-lp-element-add-overlay]')
      )
        setPopup(null);
      if (
        e.pointerType === 'touch' &&
        from &&
        canvasRootRef.current?.contains(from) &&
        !composing.current &&
        !document.querySelector(gesture)
      ) {
        const next = resolveHit(from);
        if (
          next &&
          (!isSectionLevelElement(next.target.element) || next.target.field) &&
          !current.current.isLocked(next.target)
        )
          setHit(next);
      }
    };
    const focus = (e: FocusEvent) => {
      const from = e.target instanceof HTMLElement ? e.target : null;
      if (
        !from ||
        current.current.popup ||
        !canvasRootRef.current?.contains(from) ||
        composing.current ||
        document.querySelector(gesture)
      )
        return;
      const next = resolveHit(from);
      if (
        next &&
        (!isSectionLevelElement(next.target.element) || next.target.field) &&
        !current.current.isLocked(next.target)
      ) {
        clear();
        setHit(next);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clear();
        close();
        trigger.current?.focus();
      }
    };
    const compositionStart = () => {
        composing.current = true;
        close();
      },
      compositionEnd = () => {
        composing.current = false;
      };
    const blur = () => {
      clear();
      close();
    };
    document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('focusin', focus, true);
    document.addEventListener('keydown', key, true);
    document.addEventListener('compositionstart', compositionStart, true);
    document.addEventListener('compositionend', compositionEnd, true);
    window.addEventListener('blur', blur);
    return () => {
      clear();
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('focusin', focus, true);
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('compositionstart', compositionStart, true);
      document.removeEventListener('compositionend', compositionEnd, true);
      window.removeEventListener('blur', blur);
    };
  }, [enabled, canvasRootRef]);
  useLayoutEffect(() => {
    if (!enabled || !hit) {
      setRect(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      if (
        !hit.anchor.isConnected ||
        current.current.isLocked(hit.target) ||
        composing.current ||
        document.querySelector(gesture)
      ) {
        setRect(null);
        setPopup(null);
        setHit(null);
        return;
      }
      const r = hit.anchor.getBoundingClientRect(),
        bounds = canvasRootRef.current?.getBoundingClientRect();
      if (
        !bounds ||
        r.bottom < bounds.top ||
        r.top > bounds.bottom ||
        r.right < bounds.left ||
        r.left > bounds.right
      ) {
        setRect(null);
      } else {
        const next = { left: r.left, top: r.top, width: r.width, height: r.height };
        setRect((old) =>
          old &&
          Object.keys(next).every(
            (k) => Math.abs(old[k as keyof typeof old] - next[k as keyof typeof next]) < 0.25,
          )
            ? old
            : next,
        );
      }
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [enabled, hit, canvasRootRef]);
  if (!enabled || !hit || !rect || typeof document === 'undefined') return null;
  const limits = canvasRootRef.current?.getBoundingClientRect(),
    clampX = (n: number) =>
      Math.max(
        (limits?.left || 0) + 13,
        Math.min(window.innerWidth - 13, (limits?.right || window.innerWidth) - 13, n),
      ),
    clampY = (n: number) =>
      Math.max(
        (limits?.top || 0) + 13,
        Math.min(window.innerHeight - 13, (limits?.bottom || window.innerHeight) - 13, n),
      );
  const choices = LP_DIRECTIONAL_ELEMENTS.filter(
    (c) => !query || normalize(c.label + ' ' + c.id).includes(normalize(query)),
  );
  const width = Math.min(300, window.innerWidth - 24),
    popupLeft = popup ? Math.max(12, Math.min(window.innerWidth - width - 12, popup.x + 14)) : 0;
  const popupTop = popup ? Math.max(12, Math.min(window.innerHeight - 330, popup.y + 18)) : 0;
  return createPortal(
    <>
      <div
        data-lp-element-add-overlay="1"
        style={{
          position: 'fixed',
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          border: '2px solid #0284C7',
          pointerEvents: 'none',
          zIndex: 9050,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'fixed',
            left: clampX(rect.left + 55),
            top: clampY(rect.top - 13),
            display: 'flex',
            gap: 2,
            pointerEvents: 'auto',
            background: '#0284C7',
            color: 'white',
            borderRadius: 16,
            padding: '2px 7px',
            fontSize: 11,
          }}
        >
          <button type="button" aria-label="Chọn Column cha" onClick={() => onSelect(hit.target)}>
            ⌃
          </button>
          <span>Element</span>
          <button type="button" aria-label="Cài đặt Element" onClick={() => onSettings(hit.target)}>
            ⚙
          </button>
        </div>
        {(['top', 'bottom', 'left', 'right'] as const).map((direction) => {
          const x =
            direction === 'left'
              ? rect.left
              : direction === 'right'
                ? rect.left + rect.width
                : rect.left + rect.width / 2;
          const y =
            direction === 'top'
              ? rect.top
              : direction === 'bottom'
                ? rect.top + rect.height
                : rect.top + rect.height / 2;
          return (
            <button
              key={direction}
              type="button"
              data-lp-element-add-direction={direction}
              aria-label={`Thêm phần tử ${{ top: 'phía trên', bottom: 'phía dưới', left: 'bên trái', right: 'bên phải' }[direction]}`}
              style={{
                position: 'fixed',
                left: clampX(x),
                top: clampY(y),
                transform: 'translate(-50%,-50%)',
                width: 25,
                height: 25,
                borderRadius: '50%',
                background: '#0284C7',
                color: 'white',
                border: '2px solid white',
                pointerEvents: 'auto',
                fontSize: 20,
                fontWeight: 700,
                lineHeight: '18px',
                boxShadow: '0 1px 5px #0004',
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                trigger.current = e.currentTarget;
                setQuery('');
                setPopup({ target: hit.target, direction, x: clampX(x), y: clampY(y) });
                onOpen(hit.target, direction);
              }}
            >
              +
            </button>
          );
        })}
      </div>
      {popup ? (
        <div
          role="dialog"
          aria-label="Thêm Element"
          data-lp-element-add-popover="1"
          className="rounded-xl border border-sky-300 bg-white p-3 text-slate-900 shadow-2xl"
          style={{
            position: 'fixed',
            left: popupLeft,
            top: popupTop,
            width,
            maxHeight: Math.min(400, window.innerHeight - popupTop - 12),
            zIndex: 10050,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Thêm phần tử</span>
            <button
              type="button"
              aria-label="Đóng danh sách Element"
              onClick={() => {
                setPopup(null);
                trigger.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          <input
            autoFocus
            aria-label="Tìm Element"
            placeholder="Tìm phần tử…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.currentTarget.parentElement
                  ?.querySelector<HTMLButtonElement>('[data-lp-element-choice]')
                  ?.focus();
              }
            }}
          />
          <div className="min-h-0 overflow-y-auto">
            {choices.map((c) => (
              <button
                key={c.id}
                type="button"
                data-lp-element-choice={c.id}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-900 hover:bg-sky-50 focus:bg-sky-100"
                onClick={() => {
                  onPick(popup.target, popup.direction, c.id);
                  setPopup(null);
                  setHit(null);
                }}
              >
                <span className="w-5 text-center text-sky-700">{c.icon}</span>
                {c.label}
              </button>
            ))}
            {!choices.length ? (
              <p className="p-3 text-sm text-slate-500">Không tìm thấy phần tử.</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  );
}
