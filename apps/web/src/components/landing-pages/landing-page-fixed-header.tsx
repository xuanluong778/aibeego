'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { readContentColumns, readSectionLpRows, type LandingPageBlock } from '@marketingspa/shared';
import './landing-page-fixed-header.css';

export const LP_FIXED_HEADER_MAX_STATIC_HEIGHT_PX = 220;
export const LP_FIXED_HEADER_MAX_RUNTIME_HEIGHT_PX = 260;
export const LP_FIXED_HEADER_MAX_VIEWPORT_RATIO = 0.4;

function parseFixedHeaderCssHeightPx(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const pxMatch = /^([0-9]+(?:\.[0-9]+)?)px$/i.exec(trimmed);
  if (pxMatch) {
    const value = Number.parseFloat(pxMatch[1]!);
    return Number.isFinite(value) ? value : null;
  }
  const remMatch = /^([0-9]+(?:\.[0-9]+)?)(?:rem|em)$/i.exec(trimmed);
  if (remMatch) {
    const value = Number.parseFloat(remMatch[1]!) * 16;
    return Number.isFinite(value) ? value : null;
  }
  const vhMatch = /^([0-9]+(?:\.[0-9]+)?)(?:d|s|l)?vh$/i.exec(trimmed);
  if (vhMatch) {
    const value = Number.parseFloat(vhMatch[1]!);
    if (!Number.isFinite(value)) return null;
    return value > LP_FIXED_HEADER_MAX_VIEWPORT_RATIO * 100
      ? Number.POSITIVE_INFINITY
      : (value / 100) * 900;
  }
  return null;
}

/**
 * Viewport-fixed header pinning is only safe for compact navigation bars.
 * When a user adds rows/columns/elements inside a Header section or resizes it
 * into a tall section, keeping it in normal document flow preserves edit/preview
 * parity and prevents a tall fixed header from covering the entire viewport.
 */
export function shouldDisableFixedHeader(
  block: Pick<LandingPageBlock, 'id' | 'style'>,
  allBlocks?: readonly LandingPageBlock[] | null,
): boolean {
  // Metadata-only native rows do not change the compact original header.
  // Explicit/custom rows still use the existing tall-header safety policy.
  if (readSectionLpRows(block as LandingPageBlock).some((row) => row.nativeFlow !== 'preserve'))
    return true;
  if (readContentColumns(block.style) > 1) return true;
  if (
    Array.isArray(allBlocks) &&
    allBlocks.some((b) => b.enabled && !b.hidden && b.sectionPlacement?.sectionId === block.id)
  ) {
    return true;
  }
  const style = (block.style || {}) as Record<string, unknown>;
  const minHeightPx = parseFixedHeaderCssHeightPx(style.minHeight);
  if (minHeightPx !== null && minHeightPx > LP_FIXED_HEADER_MAX_STATIC_HEIGHT_PX) return true;
  const heightPx = parseFixedHeaderCssHeightPx(style.height);
  if (heightPx !== null && heightPx > LP_FIXED_HEADER_MAX_STATIC_HEIGHT_PX) return true;
  return false;
}

function findScrollParent(root: HTMLElement): HTMLElement | null {
  let scrollParent: HTMLElement | null = root.parentElement;
  while (
    scrollParent &&
    scrollParent !== document.body &&
    scrollParent !== document.documentElement
  ) {
    if (/(auto|scroll)/.test(getComputedStyle(scrollParent).overflowY)) return scrollParent;
    scrollParent = scrollParent.parentElement;
  }
  return null;
}

function resolveMaxFixedHeaderHeight(inFrame: HTMLElement | null): number {
  const viewportHeight =
    (inFrame && inFrame.clientHeight > 0 ? inFrame.clientHeight : 0) ||
    (typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 900);
  return Math.min(
    LP_FIXED_HEADER_MAX_RUNTIME_HEIGHT_PX,
    Math.max(160, Math.round(viewportHeight * LP_FIXED_HEADER_MAX_VIEWPORT_RATIO)),
  );
}

function isHeaderMenuExpanded(header: HTMLElement): boolean {
  return Boolean(
    header.querySelector(
      '[aria-expanded="true"], .mobile-nav.open, .local-nav.open, .dining-nav.open, .webstudio-nav.open',
    ),
  );
}

type HeaderPortal = HTMLDivElement & { __lpHeaderOwner?: HTMLElement };
type ThemeContext = {
  mount: HTMLElement;
  root: Record<string, string>;
  article: Record<string, string>;
  style: CSSProperties;
};
const dataAttributes = (node: HTMLElement) =>
  Object.fromEntries(
    Array.from(node.attributes)
      .filter((attr) => attr.name.startsWith('data-lp-'))
      .map((attr) => [attr.name, attr.value]),
  );

/** A viewport-fixed header with an in-flow spacer. Portals escape transformed
 * preview canvases and section effects while retaining React's editing context. */
export function LandingPageFixedHeader({
  children,
  blockId,
  disabled,
  background,
}: {
  children: ReactNode;
  blockId: string;
  disabled?: boolean;
  background?: string | null;
}) {
  const placeholder = useRef<HTMLDivElement>(null);
  const portal = useRef<HeaderPortal>(null);
  const owner = useRef<HTMLElement | null>(null);
  const [theme, setTheme] = useState<ThemeContext | null>(null);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    if (disabled || !placeholder.current) {
      setTheme(null);
      return;
    }
    const root = placeholder.current.closest<HTMLElement>('[data-lp-renderer]');
    const header =
      portal.current?.querySelector<HTMLElement>('header') ||
      placeholder.current.parentElement?.querySelector<HTMLElement>('header');
    if (
      !root ||
      !header ||
      (root.dataset.lpFixedHeaderBlock && root.dataset.lpFixedHeaderBlock !== blockId)
    )
      return;
    if (
      root.dataset.lpInteractive === '1' ||
      (root.dataset.lpMode !== 'public' &&
        !root.closest(
          '[data-lp-preview-full-canvas], [data-lp-preview-canvas], [data-lp-template-shot]',
        ))
    ) {
      setTheme(null);
      return;
    }
    const inFrame = findScrollParent(root);
    const maxFixedHeight = resolveMaxFixedHeaderHeight(inFrame);
    if (!isHeaderMenuExpanded(header) && header.offsetHeight > maxFixedHeight) {
      setTheme(null);
      return;
    }
    const article = placeholder.current.closest<HTMLElement>('[data-lp-canvas-root]');
    const computed = getComputedStyle(placeholder.current.parentElement || header);
    const style: Record<string, string> = {
      fontFamily: computed.fontFamily,
      fontSize: computed.fontSize,
      color: computed.color,
      lineHeight: computed.lineHeight,
    };
    for (const key of Array.from(computed))
      if (key.startsWith('--')) style[key] = computed.getPropertyValue(key);
    setHeight(header.offsetHeight);
    owner.current = root;
    const previousHeight = root.style.getPropertyValue('--lp-fixed-header-height');
    root.dataset.lpFixedHeaderBlock = blockId;
    setTheme({
      mount: root.closest<HTMLElement>('[data-lp-fullscreen-preview-surface]') || document.body,
      root: dataAttributes(root),
      article: article ? dataAttributes(article) : {},
      style: style as CSSProperties,
    });
    return () => {
      if (root.dataset.lpFixedHeaderBlock === blockId) delete root.dataset.lpFixedHeaderBlock;
      if (previousHeight) root.style.setProperty('--lp-fixed-header-height', previousHeight);
      else root.style.removeProperty('--lp-fixed-header-height');
      owner.current = null;
    };
  }, [disabled, blockId, background, children]);

  useLayoutEffect(() => {
    const root = owner.current;
    const surface = portal.current;
    const header = surface?.querySelector<HTMLElement>('header');
    if (!theme || !root || !surface || !header) return;
    surface.__lpHeaderOwner = root;
    let frame = 0;
    let disposed = false;
    const inFrame = findScrollParent(root);
    const banner =
      root
        .closest('[data-lp-public-root]')
        ?.querySelector<HTMLElement>('[data-lp-preview-banner]') || null;
    const update = () => {
      frame = 0;
      if (disposed) return;
      const headerHeight = header.offsetHeight;
      const maxFixedHeight = resolveMaxFixedHeaderHeight(inFrame);
      if (!isHeaderMenuExpanded(header) && headerHeight > maxFixedHeight) {
        if (root.dataset.lpFixedHeaderBlock === blockId) delete root.dataset.lpFixedHeaderBlock;
        root.style.removeProperty('--lp-fixed-header-height');
        setTheme(null);
        return;
      }
      const rect = root.getBoundingClientRect();
      for (const name of [
        'data-lp-viewport',
        'data-lp-mode',
        'data-lp-category',
        'data-lp-design-family',
      ]) {
        const value = root.getAttribute(name);
        if (value !== null && surface.getAttribute(name) !== value)
          surface.setAttribute(name, value);
      }
      const scale = root.offsetWidth ? rect.width / root.offsetWidth : 1;
      surface.style.height = `${headerHeight}px`;
      const frameTop = Math.max(
        0,
        inFrame ? inFrame.getBoundingClientRect().top + inFrame.clientTop : 0,
      );
      const bannerOffset = Math.max(
        0,
        banner ? banner.getBoundingClientRect().bottom - frameTop : 0,
      );
      const top = Math.max(frameTop + bannerOffset, rect.top);
      surface.style.setProperty('--lp-fixed-header-left', `${rect.left}px`);
      surface.style.setProperty('--lp-fixed-header-top', `${top}px`);
      surface.style.setProperty('--lp-fixed-header-width', `${root.offsetWidth}px`);
      surface.style.setProperty('--lp-fixed-header-scale', String(scale || 1));
      surface.style.visibility = rect.width > 0 && rect.bottom > top ? 'visible' : 'hidden';
      root.style.setProperty(
        '--lp-fixed-header-height',
        `${headerHeight + bannerOffset / (scale || 1)}px`,
      );
      setHeight((previous) => (previous === headerHeight ? previous : headerHeight));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    const attributes = new MutationObserver(schedule);
    attributes.observe(root, {
      attributes: true,
      attributeFilter: [
        'data-lp-viewport',
        'data-lp-mode',
        'data-lp-category',
        'data-lp-design-family',
      ],
    });
    observer.observe(root);
    observer.observe(header);
    if (inFrame) observer.observe(inFrame);
    if (banner) observer.observe(banner);
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();
    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      attributes.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [theme, blockId]);

  if (disabled) return <>{children}</>;
  return (
    <>
      <div
        ref={placeholder}
        data-lp-fixed-header-placeholder="1"
        aria-hidden="true"
        style={{ height: theme ? height : 0 }}
      />
      {theme
        ? createPortal(
            <div
              {...theme.root}
              ref={portal}
              data-lp-fixed-header-portal="1"
              style={{
                ...theme.style,
                ['--lp-fixed-header-background' as string]: background || 'var(--lp-surface, #fff)',
              }}
            >
              <div {...theme.article} data-lp-canvas-root="1" className="lp-fixed-header-theme">
                <div data-lp-block-id={blockId} data-lp-block-slot="1">
                  <div data-lp-section-chrome="1">{children}</div>
                </div>
              </div>
            </div>,
            theme.mount,
          )
        : children}
    </>
  );
}
