'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Code2,
  FileText,
  Heading,
  Image as ImageIcon,
  LayoutGrid,
  Menu as MenuIcon,
  MoreHorizontal,
  MousePointerClick,
  Play,
  Sparkles,
  Type,
} from 'lucide-react';
import {
  getLandingPageNativeSlots,
  type LandingPageBlock,
  type LpNativeSlot,
} from '@marketingspa/shared';
import { elementFromField } from './landing-page-canvas-selection';
import type { LpSelectionTarget } from './landing-page-canvas-selection';
import { cn } from '@/lib/utils';

export type NativeTreeNodeKind =
  | 'logo'
  | 'menu'
  | 'heading'
  | 'text'
  | 'image'
  | 'button'
  | 'form'
  | 'countdown'
  | 'video'
  | 'card'
  | 'slide'
  | 'html';

export type LpTreeNativeNode = {
  id: string;
  kind: NativeTreeNodeKind;
  typeTag: string;
  label: string;
  target: LpSelectionTarget;
  children?: LpTreeNativeNode[];
};

export function nativeSlotTreeNodes(block: LandingPageBlock): Map<string, LpTreeNativeNode> {
  const nodes = new Map<string, LpTreeNativeNode>();
  const convert = (slot: LpNativeSlot): LpTreeNativeNode => {
    const item = /^(?:item|plan):(.+)$/.exec(slot.key);
    const element = slot.field
      ? elementFromField(slot.field)
      : item
        ? (`item:${item[1]}` as const)
        : slot.kind === 'image'
          ? 'image'
          : slot.kind === 'form'
            ? 'form'
            : slot.kind === 'countdown'
              ? 'countdown'
              : 'section';
    const kind: NativeTreeNodeKind =
      slot.kind === 'item' || slot.kind === 'plan' ? 'card' : slot.kind;
    const node: LpTreeNativeNode = {
      id: `${block.id}:native:${slot.key}`,
      kind,
      typeTag:
        kind === 'heading' || kind === 'text'
          ? 'Text'
          : kind === 'image'
            ? 'Ảnh'
            : kind === 'button'
              ? 'Nút'
              : kind === 'card'
                ? 'Hộp'
                : kind === 'form'
                  ? 'Form'
                  : slot.label,
      label: slot.label,
      target: { blockId: block.id, element, ...(slot.field ? { field: slot.field } : {}) },
      ...(slot.children?.length ? { children: slot.children.map(convert) } : {}),
    };
    nodes.set(slot.key, node);
    return node;
  };
  getLandingPageNativeSlots(block).forEach(convert);
  return nodes;
}

function shortText(raw: unknown, maxLen = 28): string {
  if (typeof raw !== 'string') return '';
  const clean = raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

/**
 * Non-destructive projection of a section block's built-in (native) elements for the
 * Flatsome-style collapsible tree. Never creates or mutates blocks.
 */
export function extractNativeSectionNodes(
  block: LandingPageBlock,
  options?: { isHtmlSection?: boolean; htmlLabel?: string },
): LpTreeNativeNode[] {
  const nodes: LpTreeNativeNode[] = [];
  const rec = block as unknown as Record<string, unknown>;

  if (options?.isHtmlSection) {
    nodes.push({
      id: `${block.id}:native:html`,
      kind: 'html',
      typeTag: 'HTML',
      label: options.htmlLabel || 'Khối mã HTML',
      target: { blockId: block.id, element: 'section' },
    });
  }

  if (block.type === 'Header') {
    const logoText = shortText(rec.logoText || rec.brandName, 24);
    const hasLogoImg = typeof rec.logoUrl === 'string' && rec.logoUrl.trim().length > 0;
    if (logoText || hasLogoImg) {
      nodes.push({
        id: `${block.id}:native:logo`,
        kind: 'logo',
        typeTag: 'Logo',
        label: logoText || 'Logo thương hiệu',
        target: { blockId: block.id, element: 'section' },
      });
    }
    const navLinks = Array.isArray(rec.navLinks)
      ? rec.navLinks
      : Array.isArray(rec.links)
        ? rec.links
        : [];
    if (navLinks.length > 0) {
      nodes.push({
        id: `${block.id}:native:nav`,
        kind: 'menu',
        typeTag: 'Menu',
        label: `Điều hướng (${navLinks.length} mục)`,
        target: { blockId: block.id, element: 'section' },
      });
    }
  }

  const headline = shortText(rec.headline, 28);
  if (headline) {
    nodes.push({
      id: `${block.id}:native:headline`,
      kind: 'heading',
      typeTag: 'Text',
      label: headline,
      target: { blockId: block.id, element: 'headline', field: 'headline' },
    });
  }

  const subheadline = shortText(rec.subheadline, 28);
  if (subheadline) {
    nodes.push({
      id: `${block.id}:native:subheadline`,
      kind: 'text',
      typeTag: 'Text',
      label: subheadline,
      target: { blockId: block.id, element: 'subheadline', field: 'subheadline' },
    });
  }

  const body = shortText(rec.body, 28);
  if (body) {
    nodes.push({
      id: `${block.id}:native:body`,
      kind: 'text',
      typeTag: 'Text',
      label: body,
      target: { blockId: block.id, element: 'body', field: 'body' },
    });
  }

  if (typeof rec.imageUrl === 'string' && rec.imageUrl.trim()) {
    nodes.push({
      id: `${block.id}:native:image`,
      kind: 'image',
      typeTag: 'Ảnh',
      label: 'Hình ảnh chính',
      target: { blockId: block.id, element: 'image' },
    });
  }

  const ctaLabel = shortText(rec.ctaLabel, 24);
  if (ctaLabel) {
    nodes.push({
      id: `${block.id}:native:cta`,
      kind: 'button',
      typeTag: 'Nút',
      label: ctaLabel,
      target: { blockId: block.id, element: 'cta', field: 'ctaLabel' },
    });
  }

  if (block.type === 'Countdown') {
    nodes.push({
      id: `${block.id}:native:countdown`,
      kind: 'countdown',
      typeTag: 'Đếm ngược',
      label: 'Đồng hồ đếm ngược',
      target: { blockId: block.id, element: 'countdown' },
    });
  }

  if (block.type === 'Video') {
    nodes.push({
      id: `${block.id}:native:video`,
      kind: 'video',
      typeTag: 'Video',
      label: shortText(rec.videoUrl, 24) || 'Trình phát Video',
      target: { blockId: block.id, element: 'section' },
    });
  }

  if (block.type === 'LeadForm') {
    const fields = Array.isArray(rec.fields) ? rec.fields : [];
    nodes.push({
      id: `${block.id}:native:form`,
      kind: 'form',
      typeTag: 'Form',
      label: `Biểu mẫu (${fields.length} trường)`,
      target: { blockId: block.id, element: 'form' },
    });
    const submitLabel = shortText(rec.submitLabel, 24);
    if (submitLabel) {
      nodes.push({
        id: `${block.id}:native:submit`,
        kind: 'button',
        typeTag: 'Nút',
        label: submitLabel,
        target: { blockId: block.id, element: 'form' },
      });
    }
  }

  if (Array.isArray(rec.items) && rec.items.length > 0) {
    const rawItems = rec.items as Array<Record<string, unknown>>;
    const isGallery = block.type === 'Gallery';
    const itemChildren: LpTreeNativeNode[] = rawItems.map((item, idx) => {
      const iid = String(item.id || `item_${idx}`);
      const title =
        shortText(item.title, 24) ||
        shortText(item.question, 24) ||
        shortText(item.author, 24) ||
        shortText(item.caption, 24) ||
        shortText(item.label, 24) ||
        (isGallery ? `Ảnh / Slide ${idx + 1}` : `Thẻ ${idx + 1}`);
      return {
        id: `${block.id}:native:item:${iid}`,
        kind: isGallery ? 'slide' : 'card',
        typeTag: isGallery ? 'Slide' : 'Cột',
        label: title,
        target: { blockId: block.id, element: `item:${iid}` },
      };
    });
    nodes.push({
      id: `${block.id}:native:items-group`,
      kind: isGallery ? 'slide' : 'card',
      typeTag: isGallery ? 'Gallery' : 'Hàng',
      label: isGallery
        ? `Thư viện ảnh (${itemChildren.length})`
        : `Danh sách cột / thẻ (${itemChildren.length})`,
      target: { blockId: block.id, element: 'section' },
      children: itemChildren,
    });
  }

  if (Array.isArray(rec.plans) && rec.plans.length > 0) {
    const rawPlans = rec.plans as Array<Record<string, unknown>>;
    const planChildren: LpTreeNativeNode[] = rawPlans.map((plan, idx) => {
      const pid = String(plan.id || `plan_${idx}`);
      return {
        id: `${block.id}:native:plan:${pid}`,
        kind: 'card',
        typeTag: 'Gói',
        label: shortText(plan.name, 24) || `Gói ${idx + 1}`,
        target: { blockId: block.id, element: `item:${pid}` },
      };
    });
    nodes.push({
      id: `${block.id}:native:plans-group`,
      kind: 'card',
      typeTag: 'Bảng giá',
      label: `Các gói dịch vụ (${planChildren.length})`,
      target: { blockId: block.id, element: 'section' },
      children: planChildren,
    });
  }

  if (block.type === 'Footer') {
    const brand = shortText(rec.brandName || rec.copyright, 26);
    if (brand) {
      nodes.push({
        id: `${block.id}:native:footer-brand`,
        kind: 'text',
        typeTag: 'Text',
        label: brand,
        target: { blockId: block.id, element: 'section' },
      });
    }
    const footerLinks = Array.isArray(rec.links) ? rec.links : [];
    if (footerLinks.length > 0) {
      nodes.push({
        id: `${block.id}:native:footer-links`,
        kind: 'menu',
        typeTag: 'Menu',
        label: `Liên kết chân trang (${footerLinks.length})`,
        target: { blockId: block.id, element: 'section' },
      });
    }
  }

  return nodes;
}

export function NativeNodeIcon({
  kind,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  kind: NativeTreeNodeKind;
  className?: string;
}) {
  switch (kind) {
    case 'logo':
      return <Sparkles className={className} />;
    case 'menu':
      return <MenuIcon className={className} />;
    case 'heading':
      return <Heading className={className} />;
    case 'text':
      return <Type className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'button':
      return <MousePointerClick className={className} />;
    case 'form':
      return <FileText className={className} />;
    case 'countdown':
      return <Clock className={className} />;
    case 'video':
      return <Play className={className} />;
    case 'slide':
      return <ImageIcon className={className} />;
    case 'html':
      return <Code2 className={className} />;
    case 'card':
    default:
      return <LayoutGrid className={className} />;
  }
}

export type TreeActionMenuItem =
  | { kind: 'divider'; id: string }
  | {
      kind?: 'item';
      id: string;
      actionKey: string;
      label: string;
      icon?: ReactNode;
      checked?: boolean;
      danger?: boolean;
      disabled?: boolean;
      onSelect: () => void;
    };

/**
 * Single clean "..." trigger that opens a viewport-aware Vietnamese dropdown menu via Portal
 * so it never gets clipped by scrollable tree containers.
 */
export function TreeActionMenu({
  nodeId,
  ariaLabel,
  items,
  activeHighlight = false,
}: {
  nodeId: string;
  ariaLabel: string;
  items: TreeActionMenuItem[];
  activeHighlight?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 228;
    const estimatedHeight = Math.min(420, items.length * 32 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const top = openUpward
      ? Math.max(8, rect.top - estimatedHeight - 4)
      : Math.min(window.innerHeight - estimatedHeight - 8, rect.bottom + 4);
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth));
    setCoords({ top, left, ready: true });
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const handleResize = () => setOpen(false);
    const handleScroll = (e: Event) => {
      const target = e.target;
      if (
        target instanceof Node &&
        btnRef.current &&
        target !== document &&
        !target.contains(btnRef.current)
      ) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        data-lp-tree-menu-btn={nodeId}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={cn(
          'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded transition',
          open
            ? 'bg-white/20 text-white'
            : activeHighlight
              ? 'text-white/85 hover:bg-white/20 hover:text-white'
              : 'text-white/55 hover:bg-white/10 hover:text-white',
        )}
        title="Tùy chọn"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>

      {open && coords.ready && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              data-lp-tree-menu="1"
              data-lp-tree-menu-for={nodeId}
              style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                width: 228,
                zIndex: 9999,
              }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-lg border border-white/15 bg-[#0A352A] py-1.5 text-xs text-white shadow-2xl shadow-black/50 backdrop-blur"
            >
              {items.map((item) => {
                if (item.kind === 'divider') {
                  return <div key={item.id} className="my-1 border-t border-white/10" />;
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    data-lp-tree-menu-action={item.actionKey}
                    onClick={() => {
                      if (item.disabled) return;
                      setOpen(false);
                      item.onSelect();
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] transition disabled:cursor-not-allowed disabled:opacity-40',
                      item.danger
                        ? 'text-rose-300 hover:bg-rose-500/20 hover:text-rose-200'
                        : 'text-white/90 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    {item.icon ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center opacity-80">
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.checked ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-amber-300"
                        aria-label="Đang bật"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
