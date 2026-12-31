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
  '[data-lp-free-dragging="1"],[data-lp-free-resizing="1"],[data-lp-heading-resizing="1"],[data-lp-free-rotating="1"],[data-lp-group-dragging="1"],[data-lp-inline-editing="1"]';

type Hit = NonNullable<ReturnType<typeof resolveHit>>;
type BoxRect = { left: number; top: number; width: number; height: number };

/**
 * Determine which single edge (`top` | `bottom` | `left` | `right`) the pointer is hovering near.
 * Returns `null` when the pointer is in the interior center of the box so `+` buttons only appear
 * on the specific edge the user hovers.
 */
export function detectElementHoveredEdge(
  r: BoxRect,
  x: number,
  y: number,
): LpElementDirection | null {
  if (r.width <= 0 || r.height <= 0) return null;
  if (x < r.left - 18 || x > r.left + r.width + 18 || y < r.top - 18 || y > r.top + r.height + 18) {
    return null;
  }
  const dTop = Math.abs(y - r.top);
  const dBottom = Math.abs(y - (r.top + r.height));
  const dLeft = Math.abs(x - r.left);
  const dRight = Math.abs(x - (r.left + r.width));
  const threshY = Math.min(28, Math.max(8, r.height * 0.3));
  const threshX = Math.min(32, Math.max(10, r.width * 0.2));
  const candidates: Array<{ dir: LpElementDirection; ratio: number }> = [];
  if (dTop <= threshY) candidates.push({ dir: 'top', ratio: dTop / threshY });
  if (dBottom <= threshY) candidates.push({ dir: 'bottom', ratio: dBottom / threshY });
  if (dLeft <= threshX) candidates.push({ dir: 'left', ratio: dLeft / threshX });
  if (dRight <= threshX) candidates.push({ dir: 'right', ratio: dRight / threshX });
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.ratio - b.ratio);
  return candidates[0]!.dir;
}

function computeEdgeButtonPos(
  anchor: HTMLElement | null,
  r: BoxRect,
  edge: LpElementDirection,
): { x: number; y: number } {
  let x = edge === 'left' ? r.left : edge === 'right' ? r.left + r.width : r.left + r.width / 2;
  let y = edge === 'top' ? r.top : edge === 'bottom' ? r.top + r.height : r.top + r.height / 2;
  // Corner handles leave the edge centre free for +. Retain separation only
  // for specialised controls that still have an actual middle-edge handle.
  const middleHandle = { left: 'w', right: 'e', top: 'n', bottom: 's' }[edge];
  const cornerHandles = Array.from(anchor?.querySelectorAll('[data-lp-resize-handle]') || []);
  const vertical = edge === 'left' || edge === 'right';
  const handleSize = Math.max(
    0,
    ...cornerHandles.map((handle) => {
      const box = handle.getBoundingClientRect();
      return vertical ? box.height : box.width;
    }),
  );
  // 26px add button + both half-corners + 4px clearance, in screen pixels.
  const shortEdge = cornerHandles.length > 0 && (vertical ? r.height : r.width) < 30 + handleSize;
  if (shortEdge || anchor?.querySelector(`[data-lp-resize-handle="${middleHandle}"]`)) {
    if (edge === 'left') x -= 24;
    if (edge === 'right') x += 24;
    if (edge === 'top') y -= 24;
    if (edge === 'bottom') y += 24;
  }
  if ((edge === 'top' || edge === 'bottom') && anchor) {
    const hostSec = anchor.closest('[data-lp-section-chrome="1"]');
    if (hostSec instanceof HTMLElement) {
      const sr = hostSec.getBoundingClientRect();
      const secCenterX = sr.left + sr.width / 2;
      const secBtnY = edge === 'top' ? sr.top + 18 : sr.bottom - 18;
      if (Math.abs(x - secCenterX) < 34 && Math.abs(y - secBtnY) < 30) {
        x += 44;
      }
    }
  }
  return { x, y };
}

function isWithinEdgeButtonHalo(
  anchor: HTMLElement | null,
  r: BoxRect,
  edge: LpElementDirection | null,
  x: number,
  y: number,
): boolean {
  if (!edge) return false;
  const pos = computeEdgeButtonPos(anchor, r, edge);
  return Math.hypot(x - pos.x, y - pos.y) <= 28;
}

function resolveOverlayBadgeLabel(target: LpSelectionTarget): string {
  const el = String(target.element || '');
  const f = String(target.field || '');
  if (el === 'image' || f.startsWith('itemImage:')) return 'Image';
  if (el === 'cta' || f === 'ctaLabel' || f.startsWith('planCta:')) return 'Button';
  if (el === 'form' || f === 'submitLabel') return 'Form';
  if (el === 'video') return 'Video';
  if (el === 'countdown') return 'Countdown';
  if (
    el === 'headline' ||
    el === 'subheadline' ||
    el === 'body' ||
    f === 'headline' ||
    f === 'subheadline' ||
    f === 'body' ||
    f.startsWith('itemTitle:') ||
    f.startsWith('itemDesc:') ||
    f.startsWith('itemQuestion:') ||
    f.startsWith('itemAnswer:') ||
    f.startsWith('itemQuote:') ||
    f.startsWith('planName:')
  ) {
    return 'Text';
  }
  return 'Element';
}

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
  const [hit, setHit] = useState<Hit | null>(null);
  const [rect, setRect] = useState<BoxRect | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<LpElementDirection | null>(null);
  const [popup, setPopup] = useState<{
    target: LpSelectionTarget;
    direction: LpElementDirection;
    x: number;
    y: number;
  } | null>(null);
  const [query, setQuery] = useState('');
  const current = useRef({
    hit,
    hoveredEdge,
    popup,
    isLocked,
    onSelect,
    onSettings,
    onOpen,
    onPick,
  });
  current.current = { hit, hoveredEdge, popup, isLocked, onSelect, onSettings, onOpen, onPick };
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const composing = useRef(false);

  useEffect(() => {
    if (!enabled) {
      setHit(null);
      setHoveredEdge(null);
      setPopup(null);
      return;
    }
    const clear = () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
    };
    const close = () => {
      setPopup(null);
      setHoveredEdge(null);
      setHit(null);
    };
    const move = (e: PointerEvent) => {
      const from = e.target instanceof HTMLElement ? e.target : null;
      // Viewport clamping can still put a portal above a handle. Inspect the
      // whole hit stack so resize wins even when the + is the topmost node.
      if (
        !current.current.popup &&
        from?.closest('[data-lp-element-add-overlay]') &&
        document
          .elementsFromPoint(e.clientX, e.clientY)
          .some(
            (node) =>
              canvasRootRef.current?.contains(node) &&
              node.matches('[data-lp-resize-handle],[data-lp-rotate-handle]'),
          )
      ) {
        clear();
        close();
        return;
      }
      if (from?.closest('[data-lp-element-add-overlay],[data-lp-element-add-popover]')) {
        clear();
        return;
      }
      if (
        from?.closest(
          '[data-lp-section-edge-wrap],[data-lp-section-edge-add],[data-lp-section-edge-popover]',
        )
      ) {
        clear();
        if (!current.current.popup) close();
        return;
      }
      if (current.current.popup) return;
      if (composing.current || document.querySelector(gesture)) {
        close();
        return;
      }
      // Hovering a handle still reveals the separately positioned add button;
      // the handle itself must retain pointerdown for resize.
      const hoverSource = from?.closest('[data-lp-resize-handle],[data-lp-rotate-handle]')
        ? (from.closest(
            '[data-lp-inline-wrap],[data-lp-element-id],[data-lp-section-element]',
          ) as HTMLElement | null)
        : from;
      const next =
        hoverSource && canvasRootRef.current?.contains(hoverSource)
          ? resolveHit(hoverSource)
          : null;
      if (
        next &&
        (!isSectionLevelElement(next.target.element) || Boolean(next.target.field)) &&
        !current.current.isLocked(next.target)
      ) {
        clear();
        const r = next.anchor.getBoundingClientRect();
        const edge = detectElementHoveredEdge(
          { left: r.left, top: r.top, width: r.width, height: r.height },
          e.clientX,
          e.clientY,
        );
        setHit((old) => (old?.anchor === next.anchor ? old : next));
        setHoveredEdge((old) => (old === edge ? old : edge));
        return;
      }
      const activeHit = current.current.hit;
      const activeEdge = current.current.hoveredEdge;
      if (activeHit?.anchor.isConnected && activeEdge) {
        const r = activeHit.anchor.getBoundingClientRect();
        if (
          isWithinEdgeButtonHalo(
            activeHit.anchor,
            { left: r.left, top: r.top, width: r.width, height: r.height },
            activeEdge,
            e.clientX,
            e.clientY,
          )
        ) {
          clear();
          return;
        }
      }
      if (!closeTimer.current) {
        closeTimer.current = setTimeout(() => {
          setHit(null);
          setHoveredEdge(null);
          closeTimer.current = null;
        }, 180);
      }
    };
    const down = (e: PointerEvent) => {
      const from = e.target instanceof HTMLElement ? e.target : null;
      if (
        current.current.popup &&
        !from?.closest('[data-lp-element-add-popover],[data-lp-element-add-overlay]')
      ) {
        setPopup(null);
      }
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
        ) {
          const r = next.anchor.getBoundingClientRect();
          const edge =
            detectElementHoveredEdge(
              { left: r.left, top: r.top, width: r.width, height: r.height },
              e.clientX,
              e.clientY,
            ) || 'bottom';
          setHit(next);
          setHoveredEdge(edge);
        }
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
    };
    const compositionEnd = () => {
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
        setHoveredEdge(null);
        setHit(null);
        return;
      }
      const r = hit.anchor.getBoundingClientRect();
      const bounds = canvasRootRef.current?.getBoundingClientRect();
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
  const limits = canvasRootRef.current?.getBoundingClientRect();
  const clampX = (n: number) =>
    Math.max(
      (limits?.left || 0) + 13,
      Math.min(window.innerWidth - 13, (limits?.right || window.innerWidth) - 13, n),
    );
  const clampY = (n: number) =>
    Math.max(
      (limits?.top || 0) + 13,
      Math.min(window.innerHeight - 13, (limits?.bottom || window.innerHeight) - 13, n),
    );
  const choices = LP_DIRECTIONAL_ELEMENTS.filter(
    (c) => !query || normalize(c.label + ' ' + c.id).includes(normalize(query)),
  );
  const width = Math.min(300, window.innerWidth - 24);
  const popupLeft = popup
    ? Math.max(12, Math.min(window.innerWidth - width - 12, popup.x + 14))
    : 0;
  const popupTop = popup ? Math.max(12, Math.min(window.innerHeight - 330, popup.y + 18)) : 0;
  const visibleEdge: LpElementDirection | null = popup ? popup.direction : hoveredEdge;
  const badgeLabel = resolveOverlayBadgeLabel(hit.target);

  return createPortal(
    <>
      <div
        data-lp-element-add-overlay="1"
        data-lp-active-edge={visibleEdge || undefined}
        style={{
          position: 'fixed',
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          borderStyle: 'solid',
          borderColor: '#0284C7',
          borderTopWidth: visibleEdge === 'top' ? 3 : 1.5,
          borderBottomWidth: visibleEdge === 'bottom' ? 3 : 1.5,
          borderLeftWidth: visibleEdge === 'left' ? 3 : 1.5,
          borderRightWidth: visibleEdge === 'right' ? 3 : 1.5,
          pointerEvents: 'none',
          zIndex: 9050,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'fixed',
            left: clampX(rect.left + 44),
            top: clampY(rect.top - 1),
            transform: 'translate(-50%, -50%)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            pointerEvents: 'auto',
            background: '#0284C7',
            color: 'white',
            borderRadius: 999,
            padding: '2px 9px',
            fontSize: 11,
            fontWeight: 600,
            boxShadow: '0 2px 6px rgba(2, 132, 199, 0.35)',
          }}
        >
          <button
            type="button"
            aria-label="Chọn Column cha"
            onClick={() => onSelect(hit.target)}
            style={{ lineHeight: 1 }}
          >
            ⌃
          </button>
          <span data-lp-element-overlay-label="1">{badgeLabel}</span>
          <button
            type="button"
            data-lp-element-overlay-settings="1"
            aria-label="Cài đặt Element"
            onClick={() => onSettings(hit.target)}
            style={{ lineHeight: 1 }}
          >
            ⚙
          </button>
        </div>
        {visibleEdge
          ? (() => {
              const direction = visibleEdge;
              const { x, y } = computeEdgeButtonPos(hit.anchor, rect, direction);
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
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: '#0284C7',
                    color: 'white',
                    border: '2px solid white',
                    pointerEvents: 'auto',
                    fontSize: 20,
                    fontWeight: 700,
                    lineHeight: '18px',
                    boxShadow: '0 2px 8px rgba(2, 132, 199, 0.45)',
                    cursor: 'pointer',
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
            })()
          : null}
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
                  setHoveredEdge(null);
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
