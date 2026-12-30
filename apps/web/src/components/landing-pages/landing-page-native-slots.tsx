'use client';

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  readSectionLpRows,
  readRemovedNativeSlots,
  type LandingPageBlock,
  type LandingPageSpec,
  type LpRowConfig,
} from '@marketingspa/shared';

/** Unedited templates retain their original renderer and DOM. Only an explicit
 * layout edit activates portals; React continues to own every native subtree. */
export function usesNativeRowFlow(block: LandingPageBlock | undefined): boolean {
  return Boolean(block && readSectionLpRows(block).some((row) => row.nativeFlow === 'custom'));
}
type Registry = {
  active: Set<string>;
  targets: Map<string, HTMLElement>;
  rows: Map<string, LpRowConfig[]>;
  removed: Map<string, string[]>;
  types: Map<string, LandingPageBlock['type']>;
  htmlBlocks: Set<string>;
  bind: (key: string, node: HTMLElement | null) => void;
};
const NativeSlots = createContext<Registry | null>(null);
const ParentSlot = createContext<string | null>(null);
const slotId = (blockId: string, slot: string) => `${blockId}\u001f${slot}`;
export function LandingPageNativeSlotsProvider({
  spec,
  children,
}: {
  spec: LandingPageSpec;
  children: ReactNode;
}) {
  const [targets, setTargets] = useState<Map<string, HTMLElement>>(() => new Map());
  const active = useMemo(
    () => new Set(spec.blocks.filter(usesNativeRowFlow).map((b) => b.id)),
    [spec.blocks],
  );
  const bind = useCallback(
    (key: string, node: HTMLElement | null) =>
      setTargets((previous) => {
        if (previous.get(key) === node || (!node && !previous.has(key))) return previous;
        const next = new Map(previous);
        if (node) next.set(key, node);
        else next.delete(key);
        return next;
      }),
    [],
  );
  const rows = useMemo(
    () => new Map(spec.blocks.map((b) => [b.id, readSectionLpRows(b)])),
    [spec.blocks],
  );
  const removed = useMemo(
    () => new Map(spec.blocks.map((b) => [b.id, readRemovedNativeSlots(b)])),
    [spec.blocks],
  );
  const types = useMemo(() => new Map(spec.blocks.map((b) => [b.id, b.type])), [spec.blocks]);
  const htmlBlocks = useMemo(
    () => new Set(spec.meta?.htmlSections?.map((s) => s.blockId) || []),
    [spec.meta?.htmlSections],
  );
  const value = useMemo(
    () => ({ active, targets, bind, rows, removed, types, htmlBlocks }),
    [active, targets, bind, rows, removed, types, htmlBlocks],
  );
  return <NativeSlots.Provider value={value}>{children}</NativeSlots.Provider>;
}
export function NativeSlotTarget({ blockId, slot }: { blockId: string; slot: string }) {
  const ctx = useContext(NativeSlots),
    key = slotId(blockId, slot);
  const bind = ctx?.bind;
  const ref = useCallback((node: HTMLElement | null) => bind?.(key, node), [bind, key]);
  const Tag = slot.startsWith('trustPoint:') ? 'ul' : 'div';
  return (
    <Tag
      ref={ref}
      data-lp-native-slot={slot}
      data-lp-hero-copy={ctx?.types.get(blockId) === 'Hero' && slot !== 'image' ? '1' : undefined}
      className={slot === 'form' ? 'flex min-w-0 justify-center' : 'min-w-0'}
    />
  );
}
function NativeInlineRowTarget({ blockId, rowId }: { blockId: string; rowId: string }) {
  return <NativeSlotTarget blockId={blockId} slot={'@row:' + rowId} />;
}
export function NativeInlineRow({
  blockId,
  rowId,
  children,
}: {
  blockId: string;
  rowId: string;
  children: ReactNode;
}) {
  const ctx = useContext(NativeSlots),
    target = ctx?.targets.get(slotId(blockId, '@row:' + rowId));
  return target ? createPortal(children, target, rowId) : null;
}
export function NativeSlotSource({
  blockId,
  slot,
  children,
}: {
  blockId: string;
  slot: string;
  children: ReactNode;
}) {
  const ctx = useContext(NativeSlots),
    parent = useContext(ParentSlot),
    key = slotId(blockId, slot);
  const target =
    ctx?.active.has(blockId) && parent !== key
      ? ctx.targets.get(key) ||
        (slot.startsWith('item:')
          ? ctx.targets.get(slotId(blockId, slot.replace(/^item:/, 'plan:')))
          : null)
      : null;
  const content = <ParentSlot.Provider value={key}>{children}</ParentSlot.Provider>;
  if (ctx?.removed.get(blockId)?.includes(slot)) return null;
  const anchors =
    parent !== key && ctx?.active.has(blockId)
      ? ctx.rows.get(blockId)?.filter((r) => r.nativeAnchor?.slot === slot) || []
      : [];
  const output = target
    ? createPortal(content, target, key)
    : anchors.some((r) => r.nativeAnchor?.edge === 'replace')
      ? null
      : content;
  return (
    <>
      {anchors
        .filter((r) => r.nativeAnchor?.edge === 'before' || r.nativeAnchor?.edge === 'replace')
        .map((r) => (
          <NativeInlineRowTarget key={r.id} blockId={blockId} rowId={r.id} />
        ))}
      {output}
      {anchors
        .filter((r) => r.nativeAnchor?.edge === 'after')
        .map((r) => (
          <NativeInlineRowTarget key={r.id} blockId={blockId} rowId={r.id} />
        ))}
    </>
  );
}
/** The original source stays mounted, preserving form state, callbacks and
 * native edit targets. The visible flow is a sibling, never reparented DOM. */
export function NativeSectionFlow({ blockId, children }: { blockId: string; children: ReactNode }) {
  const ctx = useContext(NativeSlots);
  const source = useRef<HTMLDivElement>(null),
    flow = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!ctx?.active.has(blockId) || !source.current || !flow.current) return;
    if (ctx.htmlBlocks.has(blockId)) return;
    const native = source.current.querySelector<HTMLElement>('section,header,footer');
    if (!native) return;
    // Copy styling context only. React retains ownership of every native node.
    flow.current.className = native.className;
    flow.current.style.cssText = native.style.cssText;
    flow.current.style.display = 'block';
    flow.current.style.position = 'relative';
    flow.current.style.minWidth = '0';
    for (const attr of Array.from(native.attributes))
      if (
        (attr.name.startsWith('data-lp-') || attr.name === 'aria-label' || attr.name === 'role') &&
        !['data-lp-block-id', 'data-lp-section-chrome'].includes(attr.name)
      )
        flow.current.setAttribute(attr.name, attr.value);
    const originalId = native.getAttribute('id'),
      visible = flow.current;
    if (originalId) {
      native.removeAttribute('id');
      const shell = native.closest('[data-lp-section-chrome]');
      if (shell?.id !== originalId && !visible.querySelector('#' + CSS.escape(originalId)))
        visible.id = originalId;
    }
    return () => {
      if (originalId) {
        if (!native.hasAttribute('id')) native.id = originalId;
        if (visible.id === originalId) visible.removeAttribute('id');
      }
    };
  }, [ctx?.active, ctx?.rows, ctx?.targets, ctx?.htmlBlocks, blockId, children]);
  if (!ctx?.active.has(blockId)) return <>{children}</>;
  const ready = Array.from(ctx.targets.keys()).some((key) => key.startsWith(blockId + '\u001f'));
  return (
    <>
      <div ref={source} data-lp-native-source={blockId} hidden={ready}>
        {children}
      </div>
      <section
        ref={flow}
        data-lp-native-flow-root={blockId}
        className={ctx.htmlBlocks.has(blockId) ? 'relative min-w-0' : 'relative px-4 py-8 sm:px-6'}
        style={{
          background: ctx.htmlBlocks.has(blockId) ? 'transparent' : 'var(--lp-surface)',
          color: 'var(--lp-text)',
        }}
      />
    </>
  );
}
export function nativeSlotForField(field: string): string {
  return field === 'ctaLabel' ? 'cta' : field === 'submitLabel' ? 'submit' : field;
}
