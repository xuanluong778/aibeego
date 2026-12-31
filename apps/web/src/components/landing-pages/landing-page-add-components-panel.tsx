'use client';

/**
 * Right-rail "THÊM THÀNH PHẦN" & "Section" Hierarchy Tree.
 * Supports:
 * - Click-to-insert AND drag-and-drop (preserving ghost-click guard via suppressClickAfterSidebarDrag).
 * - Diacritic-insensitive + English alias Search across real live elements only (zero fake tiles).
 * - Row PRESETS picker (12-track grid presets + equal-column presets) with content-reduction confirm (`D03`).
 * - Collapsible Hierarchy Tree (`Section -> Row -> Column -> Element`) preserving scroll & open state,
 *   contextual `+ Thêm phần tử`, `+ Thêm Section phía dưới`, inline rename, visibility/lock toggles, and `Di chuyển tới…`.
 */

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookmarkPlus,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Columns3,
  Copy,
  Eye,
  EyeOff,
  LayoutGrid,
  Lock,
  Monitor,
  Pencil,
  Plus,
  Rows3,
  Settings2,
  Smartphone,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  lpColumnFlowOrder,
  LP_ROW_PRESETS,
  isLpRowPathLocked,
  readSectionLpRows,
  resolveChildColumnIndex,
  type LandingPageBlock,
  type LandingPageBlockType,
  type LpRowConfig,
  type LpRowLayoutDefinition,
  type LpRowPresetId,
  type LpRowReducePreview,
} from '@marketingspa/shared';
import { LP_ADD_ELEMENTS_LIVE } from './landing-page-builder-sidebar';
import { beginSidebarPresetDrag, suppressClickAfterSidebarDrag } from './landing-page-sidebar-dnd';
import { isViewportHidden, type LpViewportKey } from './landing-page-inspector-responsive';
import { lpSelectionKeyMatches, type LpSelectionTarget } from './landing-page-canvas-selection';
import {
  NativeNodeIcon,
  TreeActionMenu,
  extractNativeSectionNodes,
  nativeSlotTreeNodes,
  type LpTreeNativeNode,
  type TreeActionMenuItem,
} from './landing-page-section-tree-helpers';
import {
  LP_DEFAULT_PARAGRAPH_PRESET,
  LandingPageTextPresetsPanel,
  type LandingPageListPreset,
  type LandingPageParagraphPreset,
  type LandingPageTitlePreset,
  type TextPresetTab,
} from './landing-page-title-presets';
import {
  LandingPageButtonPresetsPanel,
  type LandingPageButtonGroupPreset,
  type LandingPageButtonPreset,
  type ButtonPresetTab,
} from './landing-page-button-presets';
import { LandingPageGraphicsLibraryPanel } from './landing-page-graphics-library';
import type { LandingPageBoxPreset } from './landing-page-box-presets';
import { type LandingPageFormPreset } from './landing-page-form-presets';
import { cn } from '@/lib/utils';
import { LandingPageCustomRowBuilder } from './landing-page-custom-row-builder';

type RootMode = 'add' | 'layers';
type SubView =
  'root' | 'row-presets' | 'text' | 'button' | 'graphics' | 'icon' | 'forms' | 'social';

export type LpInsertTargetHint = {
  sectionId: string;
  rowId?: string;
  colId?: string;
  colIndex?: number;
};

type QuickCard = {
  id: string;
  label: string;
  keywords: string[];
  icon: string;
  kind:
    | 'row-presets'
    | 'section-library'
    | 'media'
    | 'text'
    | 'button'
    | 'graphics'
    | 'icon'
    | 'social'
    | 'forms'
    | 'layers'
    | 'block';
  blockType?: LandingPageBlockType;
};

const GROUP_LAYOUT = 'Bố cục (Layout)';
const GROUP_CONTENT = 'Nội dung & Thành phần';
const GROUP_TOOLS = 'Công cụ bổ sung';
const GROUP_SECTION_FALLBACK = 'Section (chưa có trong thư viện Phần)';

const LAYOUT_CARDS: QuickCard[] = [
  {
    id: 'row',
    label: 'Row (Hàng & Cột)',
    keywords: ['row', 'hang', 'cot', 'column', 'grid', 'luoi', 'preset', 'chia cot'],
    icon: '▥',
    kind: 'row-presets',
  },
  {
    id: 'section',
    label: 'Section (Phần)',
    keywords: ['section', 'phan', 'khoi', 'layout', 'template'],
    icon: '▭',
    kind: 'section-library',
  },
];

const CONTENT_CARDS: QuickCard[] = [
  {
    id: 'text',
    label: 'Text (Văn bản)',
    keywords: ['text', 'van ban', 'chu', 'tieu de', 'headline', 'paragraph', 'doan van'],
    icon: '≡',
    kind: 'text',
  },
  {
    id: 'button',
    label: 'Button (Nút bấm)',
    keywords: ['button', 'nut', 'cta', 'action', 'lien ket'],
    icon: '⏺',
    kind: 'button',
  },
  {
    id: 'image',
    label: 'Image (Hình ảnh)',
    keywords: ['image', 'anh', 'hinh', 'media', 'photo', 'thu vien anh'],
    icon: '▣',
    kind: 'media',
  },
  {
    id: 'forms',
    label: 'Form (Biểu mẫu)',
    keywords: ['form', 'bieu mau', 'dang ky', 'lead', 'khach hang'],
    icon: '✉',
    kind: 'forms',
  },
  {
    id: 'video',
    label: 'Video',
    keywords: ['video', 'clip', 'youtube', 'mp4'],
    icon: '▶',
    kind: 'block',
    blockType: 'Video',
  },
  {
    id: 'countdown',
    label: 'Countdown (Đếm ngược)',
    keywords: ['countdown', 'dem nguoc', 'timer', 'dong ho'],
    icon: '⏱',
    kind: 'block',
    blockType: 'Countdown',
  },
  {
    id: 'graphics',
    label: 'Đồ họa & Khung',
    keywords: ['graphics', 'do hoa', 'shape', 'khung', 'box'],
    icon: '◈',
    kind: 'graphics',
  },
  {
    id: 'icon',
    label: 'Icon (Biểu tượng)',
    keywords: ['icon', 'bieu tuong', 'ky hieu'],
    icon: '☺',
    kind: 'icon',
  },
  {
    id: 'social',
    label: 'Mạng xã hội',
    keywords: ['social', 'facebook', 'zalo', 'tiktok', 'mang xa hoi'],
    icon: '◎',
    kind: 'social',
  },
];

const SECTION_BLOCKS_WITHOUT_LIBRARY: QuickCard[] = [
  {
    id: 'pricing',
    label: 'Bảng giá (Pricing)',
    keywords: ['pricing', 'bang gia', 'goi', 'price'],
    icon: '▤',
    kind: 'block',
    blockType: 'Pricing',
  },
];

const LIVE_TYPES = new Set(LP_ADD_ELEMENTS_LIVE.map((r) => r.type));

function filterLiveCards(cards: QuickCard[]): QuickCard[] {
  return cards.filter((c) =>
    c.kind === 'block' ? c.blockType != null && LIVE_TYPES.has(c.blockType) : true,
  );
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function cardMatchesQuery(card: QuickCard, queryNorm: string): boolean {
  if (!queryNorm) return true;
  if (normalizeSearchText(card.label).includes(queryNorm)) return true;
  return card.keywords.some((kw) => normalizeSearchText(kw).includes(queryNorm));
}

function blockDisplayTitle(b: LandingPageBlock): string {
  if (b.layerName?.trim()) return b.layerName.trim();
  const h = (b as { headline?: string }).headline;
  if (typeof h === 'string' && h.trim()) return h.trim().slice(0, 32);
  const cta = (b as { ctaLabel?: string }).ctaLabel;
  if (typeof cta === 'string' && cta.trim()) return cta.trim().slice(0, 32);
  return b.type;
}

function presetBarSpans(spans: number[]): number[] {
  const sum = spans.reduce((a, b) => a + b, 0);
  if (sum <= 0) return [12];
  return spans;
}

function describeRowHierarchy(
  rows: LpRowConfig[],
  rowId?: string,
  colId?: string,
  colIndex?: number,
): string[] {
  if (!rowId) return [];
  const rowById = new Map(rows.map((r) => [r.id, r]));
  const chain: string[] = [];
  const seen = new Set<string>();
  let cur = rowById.get(rowId);
  let curColId = colId;
  let curColIndex = colIndex;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    if (curColId) {
      const idx = cur.columns.findIndex((c) => c.id === curColId);
      const resolvedIdx = idx >= 0 ? idx : (curColIndex ?? 0);
      const col = cur.columns[resolvedIdx];
      chain.unshift(col?.label || `Cột ${resolvedIdx + 1}`);
    }
    chain.unshift(cur.label || (cur.parentColId ? 'Row con' : 'Row'));
    if (!cur.parentColId) break;
    const parentColId = cur.parentColId;
    const parentRow = rows.find((r) => r.columns.some((c) => c.id === parentColId));
    if (!parentRow) break;
    cur = parentRow;
    curColId = parentColId;
    curColIndex = undefined;
  }
  return chain;
}

export type LpSectionLibraryTargetPos =
  { mode: 'before' | 'after'; blockId: string } | { mode: 'end' };

export type LandingPageAddComponentsPanelProps = {
  onAddBlock: (type: LandingPageBlockType) => void;
  onAddBlocks: (types: LandingPageBlockType[]) => void;
  onOpenMediaLibrary?: () => void;
  onOpenSectionLibrary?: (pos?: LpSectionLibraryTargetPos) => void;
  onOpenButtonLibrary?: () => void;
  onOpenFormLibrary?: () => void;
  onOpenCountdownLibrary?: () => void;
  onInsertTitlePreset?: (preset: LandingPageTitlePreset) => void;
  onInsertParagraphPreset?: (preset: LandingPageParagraphPreset) => void;
  onInsertListPreset?: (preset: LandingPageListPreset) => void;
  onInsertButtonPreset?: (preset: LandingPageButtonPreset) => void;
  onInsertButtonGroupPreset?: (preset: LandingPageButtonGroupPreset) => void;
  onInsertBoxPreset?: (preset: LandingPageBoxPreset) => void;
  onInsertFormPreset?: (preset: LandingPageFormPreset) => void;
  /** Layers (Section Hierarchy Tree) */
  blocks?: LandingPageBlock[];
  selectedBlockId?: string | null;
  selectedElementKey?: string | null;
  selectedRowId?: string | null;
  selectedColId?: string | null;
  onSelectBlock?: (id: string, openInspector?: boolean) => void;
  onSelectNativeElement?: (target: LpSelectionTarget, openInspector?: boolean) => void;
  onOpenSectionSettings?: (sectionId: string) => void;
  onSelectRow?: (sectionId: string, rowId: string, openInspector?: boolean) => void;
  onSelectColumn?: (
    sectionId: string,
    rowId: string,
    colId: string,
    openInspector?: boolean,
  ) => void;
  onReorderBlocks?: (fromIndex: number, toIndex: number) => void;
  onDupBlock?: (id: string) => void;
  onRemoveBlock?: (id: string) => void;
  onCopyStyle?: (blockId: string) => void;
  onPasteStyle?: (blockId: string) => void;
  canPasteStyle?: boolean;
  onSaveBlockToLibrary?: (blockId: string) => void;
  htmlSectionBlockIds?: ReadonlySet<string>;
  /** Contextual insertion target (`Section` / `Row` / `Column`) */
  insertTarget?: LpInsertTargetHint | null;
  onChangeInsertTarget?: (target: LpInsertTargetHint | null) => void;
  isRowLayoutDisabled?: boolean;
  /** Phase 1 Row / Preset / Tree operations */
  onAppendRow?: (
    sectionId: string,
    presetId: LpRowPresetId,
    opts?: { afterRowId?: string; parentColId?: string },
  ) => void;
  onAddColumnToRow?: (sectionId: string, rowId: string) => void;
  onCustomRowLayout?: (
    sectionId: string,
    layout: LpRowLayoutDefinition,
    opts: { rowId?: string; parentColId?: string; confirmReduce: boolean },
  ) => void;
  onDeleteColumn?: (sectionId: string, rowId: string, colId: string) => void;
  onPreviewApplyRowPreset?: (
    sectionId: string,
    rowId: string,
    presetId: LpRowPresetId,
  ) => LpRowReducePreview | null;
  onApplyRowPreset?: (
    sectionId: string,
    rowId: string,
    presetId: LpRowPresetId,
    confirmReduce?: boolean,
  ) => void;
  onDuplicateRow?: (sectionId: string, rowId: string) => void;
  onDeleteRow?: (sectionId: string, rowId: string) => void;
  onToggleBlockHidden?: (id: string) => void;
  onToggleBlockViewportHidden?: (id: string, vp: LpViewportKey) => void;
  onToggleBlockLocked?: (id: string) => void;
  onToggleRowHidden?: (sectionId: string, rowId: string) => void;
  onToggleRowViewportHidden?: (sectionId: string, rowId: string, vp: LpViewportKey) => void;
  onToggleRowLocked?: (sectionId: string, rowId: string) => void;
  onToggleColHidden?: (sectionId: string, rowId: string, colId: string) => void;
  onToggleColViewportHidden?: (
    sectionId: string,
    rowId: string,
    colId: string,
    vp: LpViewportKey,
  ) => void;
  onToggleColLocked?: (sectionId: string, rowId: string, colId: string) => void;
  onRenameBlock?: (id: string, name: string) => void;
  onRenameRow?: (sectionId: string, rowId: string, name: string) => void;
  onRenameCol?: (sectionId: string, rowId: string, colId: string, name: string) => void;
  onMoveElementToTarget?: (
    elementId: string,
    target: { sectionId: string; rowId?: string; colId?: string; colIndex?: number },
  ) => void;
  /** Open on layers when launched from external request */
  initialRootMode?: RootMode;
  initialAddTab?: 'elements' | 'presets';
  initialSubView?: SubView;
  /** In-place navigation command from right inspector header Back button (preserves tree expand/scroll). */
  navCommand?: { nonce: number; rootMode: RootMode; subView: SubView } | null;
  /** Notify parent builder whenever rootMode / subView changes for inspector Back history. */
  onViewChange?: (view: { rootMode: RootMode; subView: SubView }) => void;
  /** Jump directly to Page Settings -> Floating Contact Widget. */
  onOpenContactSettings?: () => void;
};

const EMBEDDED_PRESET_CLASS =
  '!relative !left-0 !top-0 !ml-0 !mt-0 !h-full !max-h-none !w-full !min-h-0 !rounded-none !border-0 !shadow-none';

export function LandingPageAddComponentsPanel({
  onAddBlock,
  onOpenMediaLibrary,
  onOpenSectionLibrary,
  onOpenButtonLibrary,
  onOpenFormLibrary,
  onOpenCountdownLibrary,
  onInsertTitlePreset,
  onInsertParagraphPreset,
  onInsertListPreset,
  onInsertButtonPreset,
  onInsertButtonGroupPreset,
  onInsertBoxPreset,
  onInsertFormPreset,
  blocks = [],
  selectedBlockId,
  selectedElementKey,
  selectedRowId,
  selectedColId,
  onSelectBlock,
  onSelectNativeElement,
  onOpenSectionSettings,
  onSelectRow,
  onSelectColumn,
  onReorderBlocks,
  onDupBlock,
  onRemoveBlock,
  onCopyStyle,
  onPasteStyle,
  canPasteStyle = false,
  onSaveBlockToLibrary,
  htmlSectionBlockIds,
  insertTarget,
  onChangeInsertTarget,
  isRowLayoutDisabled = false,
  onAppendRow,
  onAddColumnToRow,
  onCustomRowLayout,
  onDeleteColumn,
  onPreviewApplyRowPreset,
  onApplyRowPreset,
  onDuplicateRow,
  onDeleteRow,
  onToggleBlockHidden,
  onToggleBlockViewportHidden,
  onToggleBlockLocked,
  onToggleRowHidden,
  onToggleRowViewportHidden,
  onToggleRowLocked,
  onToggleColHidden,
  onToggleColViewportHidden,
  onToggleColLocked,
  onRenameBlock,
  onRenameRow,
  onRenameCol,
  onMoveElementToTarget,
  initialRootMode = 'add',
  initialAddTab,
  initialSubView = 'root',
  navCommand = null,
  onViewChange,
  onOpenContactSettings,
}: LandingPageAddComponentsPanelProps) {
  const [rootMode, setRootMode] = useState<RootMode>(initialRootMode);
  const [subView, setSubView] = useState<SubView>(initialSubView);
  const lastNavCommandNonceRef = useRef<number | null>(navCommand?.nonce ?? null);
  const [textTab, setTextTab] = useState<TextPresetTab>('title');
  const [buttonTab, setButtonTab] = useState<ButtonPresetTab>('buttons');
  const [searchQuery, setSearchQuery] = useState('');
  const [targetNotice, setTargetNotice] = useState<string | null>(null);
  const [selectedRowPresetId, setSelectedRowPresetId] = useState<LpRowPresetId>('two-col');
  const [pendingReduce, setPendingReduce] = useState<{
    sectionId: string;
    rowId: string;
    presetId: LpRowPresetId;
    preview: LpRowReducePreview;
  } | null>(null);

  // Persistent tree expand & scroll state (never wiped on element select/edit)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const treeScrollRef = useRef<HTMLDivElement>(null);
  const savedTreeScrollTopRef = useRef(0);
  const dragSectionIndex = useRef<number | null>(null);

  // Inline rename & move-to UI states
  const [editingNode, setEditingNode] = useState<{
    kind: 'block' | 'row' | 'col';
    sectionId: string;
    rowId?: string;
    colId?: string;
    value: string;
  } | null>(null);
  const [movingElementId, setMovingElementId] = useState<string | null>(null);

  const topLevelSections = useMemo(() => blocks.filter((b) => !b.sectionPlacement), [blocks]);
  const blocksById = useMemo(() => new Map(blocks.map((b) => [b.id, b])), [blocks]);
  const prevTopSectionCountRef = useRef(topLevelSections.length);

  useLayoutEffect(() => {
    const el = treeScrollRef.current;
    if (el && savedTreeScrollTopRef.current > 0) {
      el.scrollTop = savedTreeScrollTopRef.current;
    }
  });

  // When a new top-level section is added, scroll the Section tree to keep it in view.
  useEffect(() => {
    const prevCount = prevTopSectionCountRef.current;
    prevTopSectionCountRef.current = topLevelSections.length;
    if (rootMode !== 'layers') return;
    if (topLevelSections.length <= prevCount) return;
    const targetId = selectedBlockId || topLevelSections[topLevelSections.length - 1]?.id;
    if (!targetId) return;
    const raf = requestAnimationFrame(() => {
      const tree = treeScrollRef.current;
      if (!tree) return;
      const row = tree.querySelector<HTMLElement>(
        `[data-lp-tree-section="${CSS.escape(targetId)}"]`,
      );
      if (row) {
        const treeRect = tree.getBoundingClientRect();
        const rowRect = row.getBoundingClientRect();
        if (rowRect.top < treeRect.top) {
          tree.scrollTop = Math.max(0, tree.scrollTop + (rowRect.top - treeRect.top) - 12);
          savedTreeScrollTopRef.current = tree.scrollTop;
        } else if (rowRect.bottom > treeRect.bottom) {
          tree.scrollTop = Math.max(0, tree.scrollTop + (rowRect.bottom - treeRect.bottom) + 12);
          savedTreeScrollTopRef.current = tree.scrollTop;
        }
      } else {
        tree.scrollTop = tree.scrollHeight;
        savedTreeScrollTopRef.current = tree.scrollTop;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [topLevelSections, selectedBlockId, rootMode]);

  const onOpenSectionLibraryRef = useRef(onOpenSectionLibrary);
  onOpenSectionLibraryRef.current = onOpenSectionLibrary;

  useEffect(() => {
    if (initialAddTab === 'presets' && onOpenSectionLibraryRef.current) {
      onOpenSectionLibraryRef.current();
    }
  }, [initialAddTab]);

  useEffect(() => {
    if (!navCommand || navCommand.nonce === lastNavCommandNonceRef.current) return;
    lastNavCommandNonceRef.current = navCommand.nonce;
    setPendingReduce(null);
    setRootMode(navCommand.rootMode);
    setSubView(navCommand.subView);
  }, [navCommand]);

  useEffect(() => {
    onViewChange?.({ rootMode, subView });
  }, [rootMode, subView, onViewChange]);

  useEffect(() => {
    if (initialSubView === 'forms') {
      onOpenFormLibrary?.();
      setRootMode('add');
      setSubView('root');
      return;
    }
    if (initialSubView && initialSubView !== 'root') {
      setRootMode('add');
      setSubView(initialSubView);
    }
  }, [initialSubView, onOpenFormLibrary]);

  // Auto-expand ancestor Section / Row / Column chain whenever a nested selection becomes active
  useEffect(() => {
    if (!selectedBlockId) return;
    const selected = blocksById.get(selectedBlockId);
    if (!selected) return;
    const hostId = selected.sectionPlacement?.sectionId || selected.id;
    const host = blocksById.get(hostId);
    const rowId = selectedRowId || selected.sectionPlacement?.row?.id || null;
    const colId = selectedColId || selected.sectionPlacement?.row?.colId || null;
    const hostRows = host && !host.sectionPlacement ? readSectionLpRows(host) : [];
    setExpandedIds((prev) => {
      const next = { ...prev };
      let changed = false;
      if (rowId || colId || selected.sectionPlacement) {
        if (!next[`sec:${hostId}`]) {
          next[`sec:${hostId}`] = true;
          changed = true;
        }
      }
      if (colId && !next[`col:${colId}`]) {
        next[`col:${colId}`] = true;
        changed = true;
      }
      if (rowId) {
        const seen = new Set<string>();
        let cur = hostRows.find((r) => r.id === rowId);
        if (!cur && !next[`row:${rowId}`]) {
          next[`row:${rowId}`] = true;
          changed = true;
        }
        while (cur && !seen.has(cur.id)) {
          seen.add(cur.id);
          if (!next[`row:${cur.id}`]) {
            next[`row:${cur.id}`] = true;
            changed = true;
          }
          if (!cur.parentColId) break;
          const parentColId = cur.parentColId;
          if (!next[`col:${parentColId}`]) {
            next[`col:${parentColId}`] = true;
            changed = true;
          }
          cur = hostRows.find((r) => r.columns.some((c) => c.id === parentColId));
        }
      }
      return changed ? next : prev;
    });
  }, [selectedBlockId, selectedRowId, selectedColId, blocksById]);

  const toggleExpand = (key: string, defaultOpen = false) => {
    setExpandedIds((prev) => {
      const cur = key in prev ? prev[key]! : defaultOpen;
      return { ...prev, [key]: !cur };
    });
  };

  const isExpanded = (key: string, defaultOpen = false) =>
    key in expandedIds ? expandedIds[key]! : defaultOpen;

  const activeTopSection = useMemo(() => {
    if (insertTarget?.sectionId) {
      const host = blocksById.get(insertTarget.sectionId);
      if (host && !host.sectionPlacement) return host;
    }
    if (selectedBlockId) {
      const sel = blocksById.get(selectedBlockId);
      if (sel) {
        const hostId = sel.sectionPlacement?.sectionId || sel.id;
        const host = blocksById.get(hostId);
        if (host && !host.sectionPlacement) return host;
      }
    }
    return null;
  }, [insertTarget, selectedBlockId, blocksById]);

  const openSectionLibraryAtTarget = (explicitPos?: LpSectionLibraryTargetPos) => {
    const pos: LpSectionLibraryTargetPos =
      explicitPos ??
      (activeTopSection ? { mode: 'after', blockId: activeTopSection.id } : { mode: 'end' });
    onOpenSectionLibrary?.(pos);
  };

  const targetDescription = useMemo(() => {
    if (!insertTarget) return null;
    const host = blocksById.get(insertTarget.sectionId);
    if (!host || host.sectionPlacement) return null;
    const secLabel = blockDisplayTitle(host);
    if (!insertTarget.rowId) return secLabel;
    const parts = describeRowHierarchy(
      readSectionLpRows(host),
      insertTarget.rowId,
      insertTarget.colId,
      insertTarget.colIndex,
    );
    return parts.length ? [secLabel, ...parts].join(' › ') : secLabel;
  }, [insertTarget, blocksById]);

  const effectiveTargetLocked = useMemo(() => {
    if (!insertTarget) return false;
    const host = blocksById.get(insertTarget.sectionId);
    if (!host) return false;
    if (host.locked) return true;
    if (!insertTarget.rowId) return false;
    return isLpRowPathLocked(host, insertTarget.rowId, insertTarget.colId);
  }, [insertTarget, blocksById]);

  function openContextualAdd(target: LpInsertTargetHint | null, nextSubView: SubView = 'root') {
    if (target) {
      const host = blocksById.get(target.sectionId);
      if (!host) {
        setTargetNotice('Section đích không còn tồn tại.');
        return;
      }
      if (host.locked) {
        setTargetNotice('Section đang bị khóa — mở khóa trước khi thêm phần tử.');
        return;
      }
      if (target.rowId) {
        const row = readSectionLpRows(host).find((r) => r.id === target.rowId);
        if (!row) {
          setTargetNotice('Row đích không còn tồn tại.');
          return;
        }
        if (target.colId && !row.columns.some((c) => c.id === target.colId)) {
          setTargetNotice('Cột đích không còn tồn tại.');
          return;
        }
        if (isLpRowPathLocked(host, row.id, target.colId)) {
          setTargetNotice('Row hoặc cột tổ tiên đang bị khóa.');
          return;
        }
      }
    }
    setTargetNotice(null);
    setPendingReduce(null);
    onChangeInsertTarget?.(target);
    setRootMode('add');
    setSubView(nextSubView);
  }

  function runQuick(card: QuickCard) {
    setTargetNotice(null);
    // Validate column target before opening any picker or adding an element (`LPB1-S01-TC007`/`TC008`)
    const needsSectionTarget = card.kind !== 'section-library' && card.kind !== 'layers';
    if (needsSectionTarget && !insertTarget && card.kind === 'row-presets') {
      const selected = selectedBlockId ? blocksById.get(selectedBlockId) : undefined;
      const fallbackSection = selected ? selected.sectionPlacement?.sectionId || selected.id : null;
      if (!fallbackSection || !blocksById.get(fallbackSection)) {
        setTargetNotice(
          'Vui lòng chọn một Section đích (trong tab Section) hoặc bấm "Thêm Section phía dưới" trước khi thêm Row.',
        );
        return;
      }
      const fallbackHost = blocksById.get(fallbackSection)!;
      const fallbackRows = readSectionLpRows(fallbackHost);
      const selectedRowObj = selectedRowId
        ? fallbackRows.find((r) => r.id === selectedRowId)
        : undefined;
      const selectedColObj =
        selectedRowObj && selectedColId
          ? selectedRowObj.columns.find((c) => c.id === selectedColId)
          : undefined;
      if (selectedRowObj && selectedColObj) {
        if (isLpRowPathLocked(fallbackHost, selectedRowObj.id, selectedColObj.id)) {
          setTargetNotice('Mục tiêu đang bị khóa — không thể chia cột con.');
          return;
        }
        onChangeInsertTarget?.({
          sectionId: fallbackSection,
          rowId: selectedRowObj.id,
          colId: selectedColObj.id,
          colIndex: selectedRowObj.columns.findIndex((c) => c.id === selectedColObj.id),
        });
      } else if (selectedRowObj) {
        onChangeInsertTarget?.({ sectionId: fallbackSection, rowId: selectedRowObj.id });
      } else {
        onChangeInsertTarget?.({ sectionId: fallbackSection });
      }
    }
    if (needsSectionTarget && insertTarget && effectiveTargetLocked) {
      setTargetNotice('Mục tiêu đang bị khóa — không thể thêm phần tử.');
      return;
    }

    switch (card.kind) {
      case 'layers':
        setRootMode('layers');
        setSubView('root');
        return;
      case 'row-presets':
        setPendingReduce(null);
        setSubView('row-presets');
        return;
      case 'section-library':
        openSectionLibraryAtTarget();
        return;
      case 'button':
        if (onOpenButtonLibrary) {
          onOpenButtonLibrary();
          return;
        }
        if (!onInsertButtonPreset) {
          onAddBlock('CTA');
          return;
        }
        setButtonTab('buttons');
        setSubView('button');
        return;
      case 'media':
        onOpenMediaLibrary?.();
        return;
      case 'text':
        if (onInsertParagraphPreset) {
          onInsertParagraphPreset(LP_DEFAULT_PARAGRAPH_PRESET);
          return;
        }
        if (!onInsertTitlePreset) {
          onAddBlock('Hero');
          return;
        }
        setSubView('text');
        return;
      case 'social':
        if (!onInsertBoxPreset) return;
        setSubView('social');
        return;
      case 'graphics':
        if (!onInsertBoxPreset) {
          onAddBlock('Product');
          return;
        }
        setSubView('graphics');
        return;
      case 'icon':
        if (!onInsertBoxPreset) {
          onAddBlock('Features');
          return;
        }
        setSubView('icon');
        return;
      case 'forms':
        onOpenFormLibrary?.();
        return;
      case 'block':
        if (card.blockType === 'Countdown' && onOpenCountdownLibrary) {
          onOpenCountdownLibrary();
          return;
        }
        if (card.blockType) onAddBlock(card.blockType);
        return;
      default:
        return;
    }
  }

  function resolvePresetContext() {
    const targetSectionId =
      insertTarget?.sectionId ||
      (selectedBlockId
        ? blocksById.get(selectedBlockId)?.sectionPlacement?.sectionId || selectedBlockId
        : null);
    const host = targetSectionId ? blocksById.get(targetSectionId) : undefined;
    const hostRows = host && !host.sectionPlacement ? readSectionLpRows(host) : [];
    const candidateColId = insertTarget?.colId || (!insertTarget ? selectedColId : null) || null;
    const candidateRowId = insertTarget?.rowId || (!insertTarget ? selectedRowId : null) || null;
    if (candidateColId) {
      const parentRow = hostRows.find((r) => r.columns.some((c) => c.id === candidateColId));
      if (parentRow && host) {
        return {
          mode: 'nested-row' as const,
          sectionId: host.id,
          host,
          rowId: parentRow.id,
          colId: candidateColId,
          description: [
            blockDisplayTitle(host),
            ...describeRowHierarchy(hostRows, parentRow.id, candidateColId, insertTarget?.colIndex),
          ].join(' › '),
        };
      }
    }
    if (candidateRowId && host) {
      const targetRow = hostRows.find((r) => r.id === candidateRowId);
      if (targetRow) {
        return {
          mode: 'edit-row' as const,
          sectionId: host.id,
          host,
          rowId: targetRow.id,
          colId: null,
          description: [
            blockDisplayTitle(host),
            ...describeRowHierarchy(hostRows, targetRow.id),
          ].join(' › '),
        };
      }
    }
    return {
      mode: 'new-row' as const,
      sectionId: host && !host.sectionPlacement ? host.id : null,
      host: host && !host.sectionPlacement ? host : undefined,
      rowId: null,
      colId: null,
      description: host && !host.sectionPlacement ? blockDisplayTitle(host) : null,
    };
  }

  function applyRowPresetFromPanel(presetId: LpRowPresetId, confirmReduce = false) {
    if (isRowLayoutDisabled) {
      setTargetNotice('Chế độ lưới mới đang tạm tắt.');
      return;
    }
    const ctx = resolvePresetContext();
    if (!ctx.sectionId || !ctx.host) {
      setTargetNotice('Hãy chọn một Section trước khi tạo/áp dụng Row.');
      return;
    }
    if (ctx.mode === 'nested-row' && ctx.colId && ctx.rowId) {
      if (isLpRowPathLocked(ctx.host, ctx.rowId, ctx.colId)) {
        setTargetNotice('Cột cha hoặc hàng tổ tiên đang bị khóa — không thể chia cột con.');
        return;
      }
      if (onAppendRow) {
        onAppendRow(ctx.sectionId, presetId, { parentColId: ctx.colId });
        setPendingReduce(null);
        onChangeInsertTarget?.(null);
        setSubView('root');
        setRootMode('layers');
      }
      return;
    }
    if (ctx.mode === 'edit-row' && ctx.rowId && onApplyRowPreset) {
      if (isLpRowPathLocked(ctx.host, ctx.rowId)) {
        setTargetNotice('Row hoặc cột tổ tiên đang bị khóa.');
        return;
      }
      if (
        readSectionLpRows(ctx.host)
          .find((r) => r.id === ctx.rowId)
          ?.columns.some((c) => c.locked)
      ) {
        setTargetNotice('Có cột đang khóa. Hãy mở khóa cột trước khi đổi bố cục Row.');
        return;
      }
      if (!confirmReduce && onPreviewApplyRowPreset) {
        const preview = onPreviewApplyRowPreset(ctx.sectionId, ctx.rowId, presetId);
        if (preview?.requiresConfirm) {
          setPendingReduce({ sectionId: ctx.sectionId, rowId: ctx.rowId, presetId, preview });
          return;
        }
      }
      setPendingReduce(null);
      onApplyRowPreset(ctx.sectionId, ctx.rowId, presetId, confirmReduce);
      setSubView('root');
      return;
    }
    if (ctx.host.locked) {
      setTargetNotice('Section đang bị khóa — không thể thêm Row.');
      return;
    }
    if (onAppendRow) {
      onAppendRow(ctx.sectionId, presetId);
      setPendingReduce(null);
      onChangeInsertTarget?.(null);
      setSubView('root');
      setRootMode('layers');
    }
  }

  if (subView === 'row-presets') {
    const presetCtx = resolvePresetContext();
    const hasLockedPresetColumn =
      presetCtx.mode === 'edit-row' &&
      Boolean(
        readSectionLpRows(presetCtx.host)
          .find((r) => r.id === presetCtx.rowId)
          ?.columns.some((c) => c.locked),
      );
    const presetDisabled = isRowLayoutDisabled || hasLockedPresetColumn;
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-900"
        data-lp-add-components-sub="row-presets"
        data-lp-preset-mode={presetCtx.mode}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              setPendingReduce(null);
              setSubView('root');
            }}
            className="rounded px-1.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            ← Quay lại
          </button>
          <span className="text-xs font-bold tracking-wide text-slate-800 uppercase">
            {presetCtx.mode === 'nested-row' ? 'Chia cột con' : 'Presets (Chia cột)'}
          </span>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3">
          {presetCtx.mode === 'nested-row' && presetCtx.description ? (
            <div
              className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-2 text-[11px] text-slate-800"
              data-lp-nested-preset-banner="1"
            >
              <div className="font-semibold text-sky-900">
                Chia cột bên trong: {presetCtx.description}
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-700">
                Tạo hàng con lưới 12 phần bên trong cột đang chọn, giữ nguyên bố cục các cột cha.
              </p>
            </div>
          ) : null}

          {isRowLayoutDisabled ? (
            <div className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
              Tính năng chỉnh sửa lưới mới đang tạm tắt.
            </div>
          ) : null}
          {hasLockedPresetColumn ? (
            <div
              role="status"
              className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900"
            >
              Có cột đang khóa. Hãy mở khóa cột trước khi đổi bố cục Row.
            </div>
          ) : null}

          <LandingPageCustomRowBuilder
            key={`${presetCtx.sectionId}:${presetCtx.mode}:${presetCtx.rowId}:${presetCtx.colId}`}
            blocks={blocks}
            sectionId={presetCtx.sectionId}
            row={
              presetCtx.mode === 'edit-row' && presetCtx.host
                ? readSectionLpRows(presetCtx.host).find((r) => r.id === presetCtx.rowId)
                : undefined
            }
            editRowId={presetCtx.mode === 'edit-row' ? presetCtx.rowId : undefined}
            disabled={presetDisabled}
            onApply={(layout, confirmReduce) => {
              if (!presetCtx.sectionId) return;
              onCustomRowLayout?.(presetCtx.sectionId, layout, {
                ...(presetCtx.mode === 'edit-row' && presetCtx.rowId
                  ? { rowId: presetCtx.rowId }
                  : {}),
                ...(presetCtx.mode === 'nested-row' && presetCtx.colId
                  ? { parentColId: presetCtx.colId }
                  : {}),
                confirmReduce,
              });
            }}
          />

          <div className="grid grid-cols-2 gap-2">
            {LP_ROW_PRESETS.map((preset) => {
              const selected = selectedRowPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={presetDisabled}
                  data-lp-preset-card={preset.id}
                  onClick={() => {
                    setSelectedRowPresetId(preset.id);
                    applyRowPresetFromPanel(preset.id, false);
                  }}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border bg-white p-2.5 text-center transition',
                    selected
                      ? 'border-sky-600 ring-2 ring-sky-200'
                      : 'border-slate-200 hover:border-sky-400',
                    'disabled:opacity-50',
                  )}
                  title={preset.description}
                >
                  <div className="flex h-8 w-full items-stretch gap-1 px-1">
                    {presetBarSpans(preset.spans).map((sp, i) => (
                      <span
                        key={i}
                        style={{ flexGrow: sp }}
                        className="rounded-sm border border-sky-500/60 bg-sky-100/70"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-800">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {pendingReduce ? (
            <div
              className="space-y-2 rounded-lg border border-sky-400 bg-sky-50 p-2.5 text-xs text-slate-800"
              data-lp-preset-reduce-preview="1"
            >
              <div className="font-semibold text-sky-900">Chuyển nội dung cột dư</div>
              <p className="text-[11px] leading-snug text-slate-700">
                {pendingReduce.preview.summary}
              </p>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  data-lp-preset-reduce-cancel="1"
                  onClick={() => setPendingReduce(null)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  data-lp-preset-reduce-confirm="1"
                  onClick={() => applyRowPresetFromPanel(pendingReduce.presetId, true)}
                  className="rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                >
                  Xác nhận áp dụng
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (subView === 'text' && onInsertTitlePreset) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-900"
        data-lp-add-components-sub="text"
      >
        <LandingPageTextPresetsPanel
          className={EMBEDDED_PRESET_CLASS}
          initialTab={textTab}
          onTabChange={setTextTab}
          onClose={() => setSubView('root')}
          onInsertTitle={(preset) => onInsertTitlePreset(preset)}
          onInsertParagraph={(preset) => onInsertParagraphPreset?.(preset)}
          onInsertList={(preset) => onInsertListPreset?.(preset)}
        />
      </div>
    );
  }

  if (subView === 'button' && onInsertButtonPreset) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-900"
        data-lp-add-components-sub="button"
      >
        <LandingPageButtonPresetsPanel
          className={EMBEDDED_PRESET_CLASS}
          initialTab={buttonTab}
          onTabChange={setButtonTab}
          onClose={() => setSubView('root')}
          onInsertButton={(preset) => onInsertButtonPreset(preset)}
          onInsertGroup={(preset) => onInsertButtonGroupPreset?.(preset)}
        />
      </div>
    );
  }

  if (subView === 'graphics' && onInsertBoxPreset) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-900"
        data-lp-add-components-sub="graphics"
      >
        <LandingPageGraphicsLibraryPanel
          className={EMBEDDED_PRESET_CLASS}
          onClose={() => setSubView('root')}
          onInsertBox={(preset) => onInsertBoxPreset(preset)}
          onInsertForm={(preset) => onInsertFormPreset?.(preset)}
          onInsertBlockType={(type) => onAddBlock(type)}
          onOpenMediaLibrary={onOpenMediaLibrary}
          onOpenFormLibrary={onOpenFormLibrary}
        />
      </div>
    );
  }

  if (subView === 'icon' && onInsertBoxPreset) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-100 text-zinc-900"
        data-lp-add-components-sub="icon"
      >
        <LandingPageGraphicsLibraryPanel
          className={EMBEDDED_PRESET_CLASS}
          initialCategory="graphics"
          iconsOnly
          panelTitle="Biểu tượng"
          onClose={() => setSubView('root')}
          onInsertBox={(preset) => onInsertBoxPreset(preset)}
          onInsertForm={(preset) => onInsertFormPreset?.(preset)}
          onInsertBlockType={(type) => onAddBlock(type)}
          onOpenMediaLibrary={onOpenMediaLibrary}
          onOpenFormLibrary={onOpenFormLibrary}
        />
      </div>
    );
  }

  if (subView === 'social' && onInsertBoxPreset) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-100 text-zinc-900"
        data-lp-add-components-sub="social"
      >
        {onOpenContactSettings ? (
          <div className="shrink-0 border-b border-emerald-200 bg-emerald-50 p-2.5">
            <button
              type="button"
              data-lp-add-open-contact-widget="1"
              onClick={onOpenContactSettings}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-400/60 bg-white px-2.5 py-2 text-left text-xs shadow-xs transition hover:border-emerald-600 hover:bg-emerald-50/50"
            >
              <div className="min-w-0">
                <div className="font-bold text-emerald-900">
                  Widget Liên hệ nổi (Zalo · Hotline · FB)
                </div>
                <div className="truncate text-[11px] text-emerald-700">
                  Tự nổi trên Trợ lý AI · 5 mẫu chọn sẵn &amp; bật/tắt 1 chạm
                </div>
              </div>
              <span className="shrink-0 rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">
                Cài đặt →
              </span>
            </button>
          </div>
        ) : null}
        <LandingPageGraphicsLibraryPanel
          className={EMBEDDED_PRESET_CLASS}
          initialCategory="graphics"
          initialShapeGroup="social"
          iconsOnly
          panelTitle="Social Media"
          onClose={() => setSubView('root')}
          onInsertBox={(preset) => onInsertBoxPreset(preset)}
          onInsertForm={(preset) => onInsertFormPreset?.(preset)}
          onInsertBlockType={(type) => onAddBlock(type)}
          onOpenMediaLibrary={onOpenMediaLibrary}
          onOpenFormLibrary={onOpenFormLibrary}
        />
      </div>
    );
  }

  function renderComponentCard(card: QuickCard) {
    const dropHint = 'Nhấn hoặc kéo thả vào canvas';
    const blockDragType = card.kind === 'block' ? card.blockType : null;
    let dragKind: 'section-library' | 'button-library' | 'block-type' | 'picker' | undefined;
    let onDragStart: ((e: DragEvent<HTMLButtonElement>) => void) | undefined;

    if (card.kind === 'section-library') {
      dragKind = 'section-library';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'section-library-open' }, 'Thư viện Section', {
          subtitle: dropHint,
        });
    } else if (card.kind === 'button' && onOpenButtonLibrary) {
      dragKind = 'button-library';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'button-library-open' }, 'Thư viện Nút', {
          subtitle: dropHint,
        });
    } else if (card.kind === 'button' && onInsertButtonPreset) {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'button' }, card.label, {
          subtitle: dropHint,
        });
    } else if (card.kind === 'text' && onInsertTitlePreset) {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'text' }, card.label, {
          subtitle: dropHint,
        });
    } else if (card.kind === 'forms') {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'form-library-open' }, card.label, {
          subtitle: 'Kéo thả vào canvas để chọn biểu mẫu',
        });
    } else if (card.kind === 'graphics' && onInsertBoxPreset) {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'graphics' }, card.label, {
          subtitle: dropHint,
        });
    } else if (card.kind === 'icon' && onInsertBoxPreset) {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'icon' }, card.label, {
          subtitle: dropHint,
        });
    } else if (card.kind === 'social' && onInsertBoxPreset) {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'social' }, card.label, {
          subtitle: dropHint,
        });
    } else if (card.kind === 'media') {
      dragKind = 'picker';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'add-picker-open', picker: 'media' }, card.label, {
          subtitle: 'Thả vào canvas → mở thư viện ảnh',
        });
    } else if (card.kind === 'block' && blockDragType) {
      dragKind = 'block-type';
      onDragStart = (e) =>
        beginSidebarPresetDrag(e, { kind: 'block-type', type: blockDragType }, card.label, {
          subtitle: 'Nhấn hoặc thả vào canvas để chèn',
        });
    }

    const canDrag = Boolean(onDragStart);
    const cardNode = (
      <ComponentCard
        key={card.id}
        card={card}
        dragKind={dragKind}
        onClick={() => runQuick(card)}
        draggable={canDrag}
        onDragStart={onDragStart}
      />
    );
    return card.kind === 'text' ? (
      <div key={card.id} className="flex min-w-0 flex-col gap-1">
        {cardNode}
        <button
          type="button"
          data-lp-open-text-library="1"
          className="rounded px-1 py-1 text-[10px] text-slate-700 underline hover:bg-white"
          onClick={() => {
            if (!onInsertTitlePreset) {
              onAddBlock('Hero');
              return;
            }
            setSubView('text');
          }}
        >
          Chọn mẫu văn bản
        </button>
      </div>
    ) : (
      cardNode
    );
  }

  const queryNorm = normalizeSearchText(searchQuery);
  const filteredLayout = filterLiveCards(LAYOUT_CARDS).filter((c) =>
    cardMatchesQuery(c, queryNorm),
  );
  const filteredContent = filterLiveCards(
    CONTENT_CARDS.filter((c) => c.kind !== 'social' || Boolean(onInsertBoxPreset)),
  ).filter((c) => cardMatchesQuery(c, queryNorm));
  const filteredTools = filterLiveCards(SECTION_BLOCKS_WITHOUT_LIBRARY).filter((c) =>
    cardMatchesQuery(c, queryNorm),
  );
  const hasAnyAddResults =
    filteredLayout.length > 0 || filteredContent.length > 0 || filteredTools.length > 0;

  const commitInlineRename = () => {
    if (!editingNode) return;
    const clean = editingNode.value.replace(/[<>]/g, '').trim().slice(0, 60);
    if (clean) {
      if (editingNode.kind === 'block') onRenameBlock?.(editingNode.sectionId, clean);
      else if (editingNode.kind === 'row' && editingNode.rowId)
        onRenameRow?.(editingNode.sectionId, editingNode.rowId, clean);
      else if (editingNode.kind === 'col' && editingNode.rowId && editingNode.colId)
        onRenameCol?.(editingNode.sectionId, editingNode.rowId, editingNode.colId, clean);
    }
    setEditingNode(null);
  };

  // Bottom bar contextual target resolver for `Section` tab
  const handleBottomAddElement = () => {
    if (insertTarget) {
      openContextualAdd(insertTarget);
      return;
    }
    if (selectedBlockId) {
      const selected = blocksById.get(selectedBlockId);
      if (selected) {
        if (!selected.sectionPlacement) {
          openContextualAdd({
            sectionId: selected.id,
            ...(selectedRowId ? { rowId: selectedRowId } : {}),
            ...(selectedColId ? { colId: selectedColId } : {}),
          });
          return;
        }
        const hostId = selected.sectionPlacement.sectionId;
        openContextualAdd({
          sectionId: hostId,
          ...(selected.sectionPlacement.row?.id ? { rowId: selected.sectionPlacement.row.id } : {}),
          ...(selected.sectionPlacement.row?.colId
            ? { colId: selected.sectionPlacement.row.colId }
            : {}),
        });
        return;
      }
    }
    setTargetNotice(
      'Chưa chọn Section/Cột đích. Hãy chọn một Section trong danh sách hoặc bấm "+ Thêm Section phía dưới".',
    );
  };

  const renderNativeNode = (
    node: LpTreeNativeNode,
    sectionLocked: boolean,
    depth = 0,
  ): ReactNode => {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const groupOpen = hasChildren ? isExpanded(`nat:${node.id}`, false) : false;
    const isSelected = Boolean(
      selectedElementKey && lpSelectionKeyMatches(selectedElementKey, node.target),
    );

    const nativeMenuItems: TreeActionMenuItem[] = [
      {
        id: 'edit',
        actionKey: 'edit',
        label: `Chỉnh sửa ${node.typeTag}`,
        icon: <Settings2 className="h-3.5 w-3.5" />,
        onSelect: () => {
          if (onSelectNativeElement) onSelectNativeElement(node.target, true);
          else onSelectBlock?.(node.target.blockId, true);
        },
      },
    ];

    return (
      <div key={node.id} className="space-y-0.5">
        <div
          data-lp-tree-native={node.id}
          data-lp-tree-selected={isSelected ? '1' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            if (onSelectNativeElement) onSelectNativeElement(node.target);
            else onSelectBlock?.(node.target.blockId);
          }}
          style={depth > 0 ? { marginLeft: depth * 10 } : undefined}
          className={cn(
            'group flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition',
            isSelected
              ? 'bg-[#0284C7] font-medium text-white shadow-xs'
              : 'bg-white/[0.04] text-white/85 hover:bg-white/[0.09] hover:text-white',
            sectionLocked && 'opacity-70',
          )}
        >
          {hasChildren ? (
            <button
              type="button"
              data-lp-tree-toggle={`nat:${node.id}`}
              aria-label={groupOpen ? 'Thu gọn nhóm' : 'Mở rộng nhóm'}
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(`nat:${node.id}`, false);
              }}
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-white/60 hover:bg-white/10 hover:text-white"
            >
              {groupOpen ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </button>
          ) : (
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-white/55">
              <NativeNodeIcon kind={node.kind} className="h-3 w-3" />
            </span>
          )}
          <span
            className={cn(
              'shrink-0 text-[10px] font-medium',
              isSelected ? 'text-sky-100' : 'text-emerald-200/70',
            )}
          >
            {node.typeTag}
          </span>
          <span className="min-w-0 flex-1 truncate" title={node.label}>
            {node.label}
          </span>
          <TreeActionMenu
            nodeId={node.id}
            ariaLabel={`Tùy chọn ${node.label}`}
            items={nativeMenuItems}
            activeHighlight={isSelected}
          />
        </div>

        {hasChildren && groupOpen ? (
          <div className="ml-3 space-y-0.5 border-l border-white/10 pl-1.5">
            {node.children!.map((child) => renderNativeNode(child, sectionLocked, 0))}
          </div>
        ) : null}
      </div>
    );
  };

  const expandAllSections = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const sec of topLevelSections) {
      next[`sec:${sec.id}`] = open;
    }
    setExpandedIds((prev) => ({ ...prev, ...next }));
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#072E24] text-white"
      data-lp-add-components-root
    >
      {/* Top Tabs: Thêm vs Section (top-level sections count only!) */}
      <div className="flex shrink-0 border-b border-white/10 bg-[#083529]">
        <button
          type="button"
          data-lp-add-tab="add"
          onClick={() => {
            setRootMode('add');
            setSubView('root');
          }}
          className={cn(
            'flex-1 py-2 text-xs font-medium transition',
            rootMode === 'add'
              ? 'border-b-2 border-emerald-400 bg-white/[0.06] font-semibold text-white'
              : 'text-white/65 hover:bg-white/[0.04] hover:text-white',
          )}
        >
          Thêm
        </button>
        <button
          type="button"
          data-lp-add-tab="layers"
          onClick={() => {
            setRootMode('layers');
            setSubView('root');
          }}
          className={cn(
            'flex-1 py-2 text-xs font-medium transition',
            rootMode === 'layers'
              ? 'border-b-2 border-emerald-400 bg-white/[0.06] font-semibold text-white'
              : 'text-white/65 hover:bg-white/[0.04] hover:text-white',
          )}
        >
          Section ({topLevelSections.length})
        </button>
      </div>

      {/* Inline Warning / Target Notice Banner */}
      {targetNotice ? (
        <div
          role="alert"
          data-lp-add-notice="1"
          className="flex shrink-0 items-start justify-between gap-2 border-b border-amber-400/40 bg-amber-500/20 px-2.5 py-2 text-[11px] text-amber-100"
        >
          <span>{targetNotice}</span>
          <button
            type="button"
            onClick={() => setTargetNotice(null)}
            className="shrink-0 font-bold text-amber-200 hover:text-white"
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </div>
      ) : null}

      {rootMode === 'layers' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#072E24]">
          {topLevelSections.length > 2 ? (
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-2.5 py-1.5 text-[10px] text-white/55">
              <span>Bấm mũi tên để xem phần tử bên trong</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-lp-tree-expand-all="1"
                  onClick={() => expandAllSections(true)}
                  className="hover:text-white"
                >
                  Mở hết
                </button>
                <span className="opacity-30">|</span>
                <button
                  type="button"
                  data-lp-tree-collapse-all="1"
                  onClick={() => expandAllSections(false)}
                  className="hover:text-white"
                >
                  Thu gọn
                </button>
              </div>
            </div>
          ) : null}

          <div
            ref={treeScrollRef}
            onScroll={(e) => {
              savedTreeScrollTopRef.current = e.currentTarget.scrollTop;
            }}
            className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2"
            data-lp-layers-panel="1"
            data-lp-section-tree="1"
          >
            {topLevelSections.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/20 bg-white/[0.03] p-4 text-center text-xs text-white/70">
                Trang chưa có Section nào. Bấm <strong>+ Thêm Section</strong> ở dưới để bắt đầu.
              </div>
            ) : (
              topLevelSections.map((section, sIdx) => {
                const sectionLocked = section.locked === true;
                const sectionHidden = section.hidden === true;
                const hiddenMobile = isViewportHidden(section, 'mobile');
                const hiddenDesktop = isViewportHidden(section, 'desktop');
                const isSecSelected =
                  selectedBlockId === section.id &&
                  !selectedRowId &&
                  !selectedColId &&
                  (!selectedElementKey ||
                    lpSelectionKeyMatches(selectedElementKey, {
                      blockId: section.id,
                      element: 'section',
                    }));
                const explicitRows = readSectionLpRows(section);
                const explicitRowIds = new Set(explicitRows.map((r) => r.id));
                const directChildren = blocks.filter(
                  (b) => b.sectionPlacement?.sectionId === section.id,
                );
                const isSectionActiveBranch =
                  selectedBlockId === section.id ||
                  directChildren.some((b) => b.id === selectedBlockId);
                const defaultSecOpen =
                  (topLevelSections.length === 1 || isSectionActiveBranch) &&
                  (explicitRows.length > 0 || directChildren.length > 0);
                const secOpen = isExpanded(`sec:${section.id}`, defaultSecOpen);

                const nativeNodes = extractNativeSectionNodes(section, {
                  isHtmlSection: Boolean(htmlSectionBlockIds?.has(section.id)),
                });
                const nativeBySlot = nativeSlotTreeNodes(section);
                if (htmlSectionBlockIds?.has(section.id)) {
                  const html = nativeNodes.find((n) => n.kind === 'html');
                  if (html) nativeBySlot.set('html', html);
                }

                // Group legacy rows (children whose row.id is not in explicitRows)
                const legacyRowMap = new Map<string, LandingPageBlock[]>();
                const ungroupedChildren: LandingPageBlock[] = [];
                for (const child of directChildren) {
                  const rowId = child.sectionPlacement?.row?.id;
                  if (rowId && !explicitRowIds.has(rowId)) {
                    legacyRowMap.set(rowId, [...(legacyRowMap.get(rowId) || []), child]);
                  } else if (!rowId) {
                    ungroupedChildren.push(child);
                  }
                }

                const globalIdx = blocks.findIndex((b) => b.id === section.id);
                const prevTopSection = sIdx > 0 ? topLevelSections[sIdx - 1] : null;
                const nextTopSection =
                  sIdx < topLevelSections.length - 1 ? topLevelSections[sIdx + 1] : null;

                const sectionMenuItems: TreeActionMenuItem[] = [
                  {
                    id: 'edit',
                    actionKey: 'edit',
                    label: 'Tùy chỉnh Section',
                    icon: <Settings2 className="h-3.5 w-3.5" />,
                    onSelect: () => {
                      if (onOpenSectionSettings) onOpenSectionSettings(section.id);
                      else onSelectBlock?.(section.id);
                    },
                  },
                  {
                    id: 'rename',
                    actionKey: 'rename',
                    label: 'Đổi tên nhãn',
                    icon: <Pencil className="h-3.5 w-3.5" />,
                    disabled: sectionLocked,
                    onSelect: () =>
                      setEditingNode({
                        kind: 'block',
                        sectionId: section.id,
                        value: blockDisplayTitle(section),
                      }),
                  },
                  {
                    id: 'add-row-sec',
                    actionKey: 'add-row',
                    label: 'Thêm Row (Chia cột)',
                    icon: <LayoutGrid className="h-3.5 w-3.5" />,
                    disabled: sectionLocked || isRowLayoutDisabled,
                    onSelect: () => {
                      onChangeInsertTarget?.({ sectionId: section.id });
                      setRootMode('add');
                      setSubView('row-presets');
                    },
                  },
                  ...(onOpenSectionLibrary
                    ? [
                        { kind: 'divider', id: 'd-add-sec' } as TreeActionMenuItem,
                        {
                          id: 'add-section-below',
                          actionKey: 'add-section-below',
                          label: 'Thêm Section phía dưới',
                          icon: <Plus className="h-3.5 w-3.5" />,
                          onSelect: () =>
                            openSectionLibraryAtTarget({ mode: 'after', blockId: section.id }),
                        } as TreeActionMenuItem,
                        {
                          id: 'add-section-above',
                          actionKey: 'add-section-above',
                          label: 'Thêm Section phía trên',
                          icon: <Plus className="h-3.5 w-3.5" />,
                          onSelect: () =>
                            openSectionLibraryAtTarget({ mode: 'before', blockId: section.id }),
                        } as TreeActionMenuItem,
                      ]
                    : []),
                  { kind: 'divider', id: 'd1' },
                  {
                    id: 'dup',
                    actionKey: 'duplicate',
                    label: 'Nhân bản',
                    icon: <Copy className="h-3.5 w-3.5" />,
                    disabled: !onDupBlock,
                    onSelect: () => onDupBlock?.(section.id),
                  },
                  ...(onCopyStyle
                    ? [
                        {
                          id: 'copy-style',
                          actionKey: 'copy-style',
                          label: 'Sao chép thiết kế',
                          icon: <ClipboardCopy className="h-3.5 w-3.5" />,
                          onSelect: () => onCopyStyle(section.id),
                        },
                      ]
                    : []),
                  ...(onPasteStyle
                    ? [
                        {
                          id: 'paste-style',
                          actionKey: 'paste-style',
                          label: 'Dán thiết kế',
                          icon: <ClipboardPaste className="h-3.5 w-3.5" />,
                          disabled: sectionLocked || !canPasteStyle,
                          onSelect: () => onPasteStyle(section.id),
                        },
                      ]
                    : []),
                  ...(onSaveBlockToLibrary
                    ? [
                        {
                          id: 'save-lib',
                          actionKey: 'save-block',
                          label: 'Lưu làm mẫu dùng lại',
                          icon: <BookmarkPlus className="h-3.5 w-3.5" />,
                          onSelect: () => onSaveBlockToLibrary(section.id),
                        },
                      ]
                    : []),
                  { kind: 'divider', id: 'd2' },
                  ...(onToggleBlockViewportHidden
                    ? [
                        {
                          id: 'hide-mobile',
                          actionKey: 'hide-mobile',
                          label: 'Ẩn trên di động',
                          icon: <Smartphone className="h-3.5 w-3.5" />,
                          checked: hiddenMobile,
                          onSelect: () => onToggleBlockViewportHidden(section.id, 'mobile'),
                        },
                        {
                          id: 'hide-desktop',
                          actionKey: 'hide-desktop',
                          label: 'Ẩn trên Desktop',
                          icon: <Monitor className="h-3.5 w-3.5" />,
                          checked: hiddenDesktop,
                          onSelect: () => onToggleBlockViewportHidden(section.id, 'desktop'),
                        },
                      ]
                    : []),
                  ...(onToggleBlockHidden
                    ? [
                        {
                          id: 'hide-all',
                          actionKey: 'hide-all',
                          label: sectionHidden ? 'Hiện lại Section' : 'Ẩn toàn bộ Section',
                          icon: sectionHidden ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          ),
                          checked: sectionHidden,
                          onSelect: () => onToggleBlockHidden(section.id),
                        },
                      ]
                    : []),
                  ...(onToggleBlockLocked
                    ? [
                        {
                          id: 'lock',
                          actionKey: 'lock',
                          label: sectionLocked ? 'Mở khóa' : 'Khóa chỉnh sửa',
                          icon: sectionLocked ? (
                            <Unlock className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          ),
                          checked: sectionLocked,
                          onSelect: () => onToggleBlockLocked(section.id),
                        },
                      ]
                    : []),
                  ...(onReorderBlocks && (prevTopSection || nextTopSection)
                    ? [
                        { kind: 'divider', id: 'd3' } as TreeActionMenuItem,
                        ...(prevTopSection
                          ? [
                              {
                                id: 'move-up',
                                actionKey: 'move-up',
                                label: 'Đưa lên trên',
                                icon: <ArrowUp className="h-3.5 w-3.5" />,
                                disabled: sectionLocked,
                                onSelect: () => {
                                  const targetIdx = blocks.findIndex(
                                    (b) => b.id === prevTopSection.id,
                                  );
                                  if (globalIdx >= 0 && targetIdx >= 0) {
                                    onReorderBlocks(globalIdx, targetIdx);
                                  }
                                },
                              } as TreeActionMenuItem,
                            ]
                          : []),
                        ...(nextTopSection
                          ? [
                              {
                                id: 'move-down',
                                actionKey: 'move-down',
                                label: 'Đưa xuống dưới',
                                icon: <ArrowDown className="h-3.5 w-3.5" />,
                                disabled: sectionLocked,
                                onSelect: () => {
                                  const targetIdx = blocks.findIndex(
                                    (b) => b.id === nextTopSection.id,
                                  );
                                  if (globalIdx >= 0 && targetIdx >= 0) {
                                    onReorderBlocks(globalIdx, targetIdx);
                                  }
                                },
                              } as TreeActionMenuItem,
                            ]
                          : []),
                      ]
                    : []),
                  ...(onRemoveBlock
                    ? [
                        { kind: 'divider', id: 'd4' } as TreeActionMenuItem,
                        {
                          id: 'delete',
                          actionKey: 'delete',
                          label: 'Xóa Section',
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          danger: true,
                          disabled: sectionLocked || topLevelSections.length <= 1,
                          onSelect: () => onRemoveBlock(section.id),
                        } as TreeActionMenuItem,
                      ]
                    : []),
                ];

                return (
                  <div
                    key={section.id}
                    draggable={!sectionLocked}
                    data-lp-tree-section={section.id}
                    data-lp-layer-index={sIdx}
                    data-lp-tree-selected={isSecSelected ? '1' : undefined}
                    onDragStart={(e) => {
                      if (sectionLocked) {
                        e.preventDefault();
                        return;
                      }
                      dragSectionIndex.current = globalIdx;
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (
                        dragSectionIndex.current != null &&
                        globalIdx >= 0 &&
                        dragSectionIndex.current !== globalIdx
                      ) {
                        onReorderBlocks?.(dragSectionIndex.current, globalIdx);
                      }
                      dragSectionIndex.current = null;
                    }}
                    className={cn(
                      'rounded-lg border transition',
                      isSecSelected
                        ? 'border-sky-400/80 bg-[#0B3C30]'
                        : 'border-white/10 bg-[#0B3C30]/80 hover:border-white/20',
                      sectionHidden && 'opacity-65',
                    )}
                  >
                    {/* Section Row Header — Clean Flatsome layout: Arrow + Section + Title + Status Chip + "..." */}
                    <div
                      onClick={() => onSelectBlock?.(section.id)}
                      className={cn(
                        'flex cursor-pointer items-center gap-1.5 rounded-t-lg px-2 py-1.5 transition',
                        !secOpen && 'rounded-b-lg',
                        isSecSelected ? 'bg-[#0284C7] text-white' : 'hover:bg-white/[0.05]',
                      )}
                    >
                      <button
                        type="button"
                        data-lp-tree-toggle={`sec:${section.id}`}
                        aria-label={secOpen ? 'Thu gọn Section' : 'Mở rộng Section'}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(`sec:${section.id}`, defaultSecOpen);
                        }}
                        className={cn(
                          'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded transition',
                          isSecSelected
                            ? 'text-white/90 hover:bg-white/20'
                            : 'text-white/55 hover:bg-white/10 hover:text-white',
                        )}
                      >
                        {secOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <span
                        className={cn(
                          'shrink-0 text-[11px] font-medium',
                          isSecSelected ? 'text-sky-100' : 'text-white/50',
                        )}
                      >
                        Section
                      </span>

                      {editingNode?.kind === 'block' && editingNode.sectionId === section.id ? (
                        <input
                          type="text"
                          autoFocus
                          data-lp-tree-rename-input="1"
                          value={editingNode.value}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            setEditingNode({ ...editingNode, value: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitInlineRename();
                            else if (e.key === 'Escape') setEditingNode(null);
                          }}
                          onBlur={commitInlineRename}
                          className="min-w-0 flex-1 rounded border border-sky-300 bg-[#06261D] px-1.5 py-0.5 text-[11px] text-white focus:outline-none"
                        />
                      ) : (
                        <span
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            if (!sectionLocked) {
                              setEditingNode({
                                kind: 'block',
                                sectionId: section.id,
                                value: blockDisplayTitle(section),
                              });
                            }
                          }}
                          data-lp-tree-label={section.id}
                          className={cn(
                            'min-w-0 flex-1 truncate text-[12px] font-medium',
                            isSecSelected ? 'text-white' : 'text-white/95',
                          )}
                          title={`${blockDisplayTitle(section)} (nhấp đúp để đổi tên)`}
                        >
                          {blockDisplayTitle(section)}
                        </span>
                      )}

                      {/* Active-only compact status chips (zero clutter when normal!) */}
                      {sectionHidden ? (
                        <span
                          className="shrink-0 rounded bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200"
                          data-lp-tree-hidden-badge={section.id}
                        >
                          Đang ẩn
                        </span>
                      ) : (
                        <>
                          {hiddenMobile ? (
                            <span
                              className="shrink-0 rounded bg-amber-500/25 px-1 py-0.5 text-[9px] font-semibold text-amber-200"
                              data-lp-tree-hide-mobile-badge={section.id}
                              title="Đang ẩn trên di động"
                            >
                              Ẩn Mobi
                            </span>
                          ) : null}
                          {hiddenDesktop ? (
                            <span
                              className="shrink-0 rounded bg-amber-500/25 px-1 py-0.5 text-[9px] font-semibold text-amber-200"
                              data-lp-tree-hide-desktop-badge={section.id}
                              title="Đang ẩn trên Desktop"
                            >
                              Ẩn PC
                            </span>
                          ) : null}
                        </>
                      )}
                      {sectionLocked ? (
                        <span
                          className="inline-flex shrink-0 items-center rounded bg-rose-500/25 p-1 text-rose-200"
                          data-lp-tree-locked-badge={section.id}
                          title="Section đang khóa"
                        >
                          <Lock className="h-2.5 w-2.5" />
                        </span>
                      ) : null}

                      <TreeActionMenu
                        nodeId={section.id}
                        ariaLabel={`Tùy chọn Section ${blockDisplayTitle(section)}`}
                        items={sectionMenuItems}
                        activeHighlight={isSecSelected}
                      />
                    </div>

                    {/* Expanded Section Content: Native Elements + Rows/Columns + Contextual Add Pills */}
                    {secOpen ? (
                      <div className="space-y-1.5 border-t border-white/10 bg-[#083328]/70 px-2 py-2">
                        {/* Native elements of built-in / template / HTML sections */}
                        {explicitRows.length === 0 && nativeNodes.length > 0 ? (
                          <div className="ml-2 space-y-1 border-l border-white/10 pl-2">
                            {nativeNodes.map((node) => renderNativeNode(node, sectionLocked))}
                          </div>
                        ) : null}

                        {/* Explicit 12-track / Equal Rows (recursive for nested rows) */}
                        {(() => {
                          const allColIds = new Set(
                            explicitRows.flatMap((r) => r.columns.map((c) => c.id)),
                          );
                          const topRows = explicitRows.filter(
                            (r) => !r.parentColId || !allColIds.has(r.parentColId),
                          );
                          const renderExplicitRowNode = (
                            row: LpRowConfig,
                            rIdx: number,
                            depth: number,
                            ancestorIds: ReadonlySet<string>,
                          ): ReactNode => {
                            if (ancestorIds.has(row.id)) return null;
                            const nextAncestors = new Set(ancestorIds);
                            nextAncestors.add(row.id);
                            const rowOpen = isExpanded(`row:${row.id}`, true);
                            const isRowSelected =
                              selectedBlockId === section.id &&
                              selectedRowId === row.id &&
                              !selectedColId;
                            const rowChildren = directChildren.filter(
                              (b) => b.sectionPlacement?.row?.id === row.id,
                            );
                            const rawRowLabel = row.label?.trim() || '';
                            const isSystemRowLabel =
                              /^(Row(\s+\d+)?|Tiêu đề|Nội dung|Điều hướng|Hàng(\s+\d+)?|Phần tử bổ sung)$/i.test(
                                rawRowLabel,
                              );
                            const customRowLabel =
                              rawRowLabel && !isSystemRowLabel ? rawRowLabel : '';
                            const rowLabelText = customRowLabel || (depth > 0 ? 'Row con' : 'Row');
                            const rowHideMobile = row.responsive?.mobile?.hidden === true;
                            const rowHideDesktop = row.hiddenDesktop === true;
                            const parentRowForLock = row.parentColId
                              ? explicitRows.find((r) =>
                                  r.columns.some((c) => c.id === row.parentColId),
                                )
                              : undefined;
                            const rowAncestorLocked =
                              sectionLocked ||
                              Boolean(
                                parentRowForLock &&
                                isLpRowPathLocked(section, parentRowForLock.id, row.parentColId),
                              );
                            const isRowLocked = rowAncestorLocked || row.locked === true;

                            const rowMenuItems: TreeActionMenuItem[] = [
                              {
                                id: 'edit-row',
                                actionKey: 'edit',
                                label: 'Tùy chỉnh Row',
                                icon: <Settings2 className="h-3.5 w-3.5" />,
                                onSelect: () => onSelectRow?.(section.id, row.id, true),
                              },
                              {
                                id: 'preset-row',
                                actionKey: 'change-preset',
                                label: 'Đổi bố cục chia cột',
                                icon: <LayoutGrid className="h-3.5 w-3.5" />,
                                disabled: isRowLocked || isRowLayoutDisabled,
                                onSelect: () => {
                                  onChangeInsertTarget?.({ sectionId: section.id, rowId: row.id });
                                  setRootMode('add');
                                  setSubView('row-presets');
                                },
                              },
                              {
                                id: 'rename-row',
                                actionKey: 'rename',
                                label: 'Đổi tên Row',
                                icon: <Pencil className="h-3.5 w-3.5" />,
                                disabled: isRowLocked || isRowLayoutDisabled,
                                onSelect: () =>
                                  setEditingNode({
                                    kind: 'row',
                                    sectionId: section.id,
                                    rowId: row.id,
                                    value: rowLabelText,
                                  }),
                              },
                              { kind: 'divider', id: 'rd1' },
                              ...(onDuplicateRow
                                ? [
                                    {
                                      id: 'dup-row',
                                      actionKey: 'duplicate',
                                      label: row.columns.some((c) => c.nativeSlots?.length)
                                        ? 'Nhân bản Section để sao chép nội dung gốc'
                                        : 'Nhân bản Row',
                                      icon: <Copy className="h-3.5 w-3.5" />,
                                      disabled:
                                        rowAncestorLocked ||
                                        isRowLayoutDisabled ||
                                        row.columns.some((c) => c.nativeSlots?.length),
                                      onSelect: () => onDuplicateRow(section.id, row.id),
                                    } as TreeActionMenuItem,
                                  ]
                                : []),
                              { kind: 'divider', id: 'rd2' },
                              ...(onToggleRowViewportHidden
                                ? [
                                    {
                                      id: 'row-hide-mobile',
                                      actionKey: 'hide-mobile',
                                      label: 'Ẩn trên di động',
                                      icon: <Smartphone className="h-3.5 w-3.5" />,
                                      checked: rowHideMobile,
                                      disabled: rowAncestorLocked || isRowLayoutDisabled,
                                      onSelect: () =>
                                        onToggleRowViewportHidden(section.id, row.id, 'mobile'),
                                    } as TreeActionMenuItem,
                                    {
                                      id: 'row-hide-desktop',
                                      actionKey: 'hide-desktop',
                                      label: 'Ẩn trên Desktop',
                                      icon: <Monitor className="h-3.5 w-3.5" />,
                                      checked: rowHideDesktop,
                                      disabled: rowAncestorLocked || isRowLayoutDisabled,
                                      onSelect: () =>
                                        onToggleRowViewportHidden(section.id, row.id, 'desktop'),
                                    } as TreeActionMenuItem,
                                  ]
                                : []),
                              ...(onToggleRowHidden
                                ? [
                                    {
                                      id: 'row-hide-all',
                                      actionKey: 'hide-all',
                                      label: row.hidden ? 'Hiện lại Row' : 'Ẩn toàn bộ Row',
                                      icon: row.hidden ? (
                                        <Eye className="h-3.5 w-3.5" />
                                      ) : (
                                        <EyeOff className="h-3.5 w-3.5" />
                                      ),
                                      checked: row.hidden === true,
                                      disabled: rowAncestorLocked || isRowLayoutDisabled,
                                      onSelect: () => onToggleRowHidden(section.id, row.id),
                                    } as TreeActionMenuItem,
                                  ]
                                : []),
                              ...(onToggleRowLocked
                                ? [
                                    {
                                      id: 'row-lock',
                                      actionKey: 'lock',
                                      label: row.locked ? 'Mở khóa Row' : 'Khóa Row',
                                      icon: row.locked ? (
                                        <Unlock className="h-3.5 w-3.5" />
                                      ) : (
                                        <Lock className="h-3.5 w-3.5" />
                                      ),
                                      checked: row.locked === true,
                                      disabled: rowAncestorLocked || isRowLayoutDisabled,
                                      onSelect: () => onToggleRowLocked(section.id, row.id),
                                    } as TreeActionMenuItem,
                                  ]
                                : []),
                              ...(onDeleteRow
                                ? [
                                    { kind: 'divider', id: 'rd3' } as TreeActionMenuItem,
                                    {
                                      id: 'del-row',
                                      actionKey: 'delete',
                                      label: 'Xóa Row',
                                      icon: <Trash2 className="h-3.5 w-3.5" />,
                                      danger: true,
                                      disabled: isRowLocked || isRowLayoutDisabled,
                                      onSelect: () => onDeleteRow(section.id, row.id),
                                    } as TreeActionMenuItem,
                                  ]
                                : []),
                            ];

                            return (
                              <div
                                key={row.id}
                                data-lp-tree-row={row.id}
                                data-lp-tree-row-parent-col={row.parentColId || undefined}
                                data-lp-tree-row-depth={depth}
                                data-lp-tree-selected={isRowSelected ? '1' : undefined}
                                className={cn(
                                  depth > 0
                                    ? 'ml-1 rounded-md border text-[11px]'
                                    : 'ml-2 rounded-md border text-[11px]',
                                  isRowSelected
                                    ? 'border-sky-400/80 bg-[#0D4638]'
                                    : depth > 0
                                      ? 'border-sky-400/25 bg-[#0A3B2F]/80'
                                      : 'border-white/10 bg-[#0D4638]/75',
                                  row.hidden && 'opacity-65',
                                )}
                              >
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectRow?.(section.id, row.id);
                                  }}
                                  className={cn(
                                    'flex cursor-pointer items-center gap-1.5 rounded-t-md px-2 py-1 transition',
                                    !rowOpen && 'rounded-b-md',
                                    isRowSelected
                                      ? 'bg-[#0284C7] text-white'
                                      : 'hover:bg-white/[0.06]',
                                  )}
                                >
                                  <button
                                    type="button"
                                    data-lp-tree-toggle={`row:${row.id}`}
                                    aria-label={rowOpen ? 'Thu gọn Row' : 'Mở rộng Row'}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleExpand(`row:${row.id}`, true);
                                    }}
                                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-white/60 hover:bg-white/15 hover:text-white"
                                  >
                                    {rowOpen ? (
                                      <ChevronDown className="h-3 w-3" />
                                    ) : (
                                      <ChevronRight className="h-3 w-3" />
                                    )}
                                  </button>
                                  <Rows3
                                    className={cn(
                                      'h-3 w-3 shrink-0',
                                      isRowSelected ? 'text-sky-100' : 'text-sky-300/80',
                                    )}
                                  />
                                  {editingNode?.kind === 'row' && editingNode.rowId === row.id ? (
                                    <input
                                      type="text"
                                      autoFocus
                                      data-lp-tree-rename-input="1"
                                      value={editingNode.value}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) =>
                                        setEditingNode({ ...editingNode, value: e.target.value })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') commitInlineRename();
                                        else if (e.key === 'Escape') setEditingNode(null);
                                      }}
                                      onBlur={commitInlineRename}
                                      className="min-w-0 flex-1 rounded border border-sky-300 bg-[#06261D] px-1 text-[11px] text-white"
                                    />
                                  ) : (
                                    <span
                                      onDoubleClick={(e) => {
                                        e.stopPropagation();
                                        if (!isRowLocked && !isRowLayoutDisabled) {
                                          setEditingNode({
                                            kind: 'row',
                                            sectionId: section.id,
                                            rowId: row.id,
                                            value: rowLabelText,
                                          });
                                        }
                                      }}
                                      data-lp-tree-row-label={row.id}
                                      className="min-w-0 flex-1 truncate font-medium text-white/95"
                                    >
                                      {rowLabelText}
                                    </span>
                                  )}
                                  {row.hidden ? (
                                    <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                      Ẩn
                                    </span>
                                  ) : (
                                    <>
                                      {rowHideMobile ? (
                                        <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                          Ẩn Mobi
                                        </span>
                                      ) : null}
                                      {rowHideDesktop ? (
                                        <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                          Ẩn PC
                                        </span>
                                      ) : null}
                                    </>
                                  )}
                                  {isRowLocked ? (
                                    <span className="inline-flex shrink-0 rounded bg-rose-500/25 p-0.5 text-rose-200">
                                      <Lock className="h-2.5 w-2.5" />
                                    </span>
                                  ) : null}
                                  <TreeActionMenu
                                    nodeId={row.id}
                                    ariaLabel={`Tùy chọn Row ${rowLabelText}`}
                                    items={rowMenuItems}
                                    activeHighlight={isRowSelected}
                                  />
                                </div>

                                {/* Columns inside Row */}
                                {rowOpen ? (
                                  <div className="space-y-1 border-t border-white/10 px-2 py-1.5">
                                    {row.columns.map((col, cIdx) => {
                                      const isColSelected =
                                        selectedBlockId === section.id &&
                                        selectedRowId === row.id &&
                                        selectedColId === col.id;
                                      const colChildren = rowChildren.filter(
                                        (b) => resolveChildColumnIndex(b, row) === cIdx,
                                      );
                                      const nestedChildRows = explicitRows.filter(
                                        (r) => r.parentColId === col.id && !nextAncestors.has(r.id),
                                      );
                                      const hasSelectedChildInCol =
                                        isColSelected ||
                                        colChildren.some((b) => b.id === selectedBlockId) ||
                                        nestedChildRows.some(
                                          (nr) =>
                                            selectedRowId === nr.id ||
                                            nr.columns.some((nc) => nc.id === selectedColId),
                                        ) ||
                                        (selectedBlockId === section.id &&
                                          Boolean(selectedElementKey) &&
                                          !selectedElementKey?.endsWith('::section') &&
                                          (col.nativeSlots || []).some((slot) => {
                                            const tail = slot.includes(':')
                                              ? slot.slice(slot.indexOf(':') + 1)
                                              : slot;
                                            return Boolean(
                                              tail && selectedElementKey?.includes(tail),
                                            );
                                          }));
                                      const defaultColOpen =
                                        topLevelSections.length === 1 ||
                                        hasSelectedChildInCol ||
                                        colChildren.length > 0 ||
                                        nestedChildRows.length > 0;
                                      const colOpen = isExpanded(`col:${col.id}`, defaultColOpen);
                                      const colLabel = col.label || 'Column';
                                      const isColLocked = Boolean(isRowLocked || col.locked);
                                      const cardSlotsInCol = (col.nativeSlots || []).filter(
                                        (s) => s.startsWith('item:') || s.startsWith('plan:'),
                                      ).length;
                                      const colHideMobile = col.hiddenMobile === true;
                                      const colHideDesktop = col.hiddenDesktop === true;

                                      const colMenuItems: TreeActionMenuItem[] = [
                                        {
                                          id: 'edit-col',
                                          actionKey: 'edit',
                                          label: 'Tùy chỉnh Cột',
                                          icon: <Settings2 className="h-3.5 w-3.5" />,
                                          onSelect: () =>
                                            onSelectColumn?.(section.id, row.id, col.id, true),
                                        },
                                        {
                                          id: 'add-el-col',
                                          actionKey: 'add-el',
                                          label: 'Thêm phần tử vào Cột',
                                          icon: <Plus className="h-3.5 w-3.5" />,
                                          disabled: isColLocked || isRowLayoutDisabled,
                                          onSelect: () =>
                                            openContextualAdd({
                                              sectionId: section.id,
                                              rowId: row.id,
                                              colId: col.id,
                                              colIndex: cIdx,
                                            }),
                                        },
                                        {
                                          id: 'subdivide-col',
                                          actionKey: 'subdivide-col',
                                          label: 'Chia cột con (Thêm Row)',
                                          icon: <LayoutGrid className="h-3.5 w-3.5" />,
                                          disabled: isColLocked || isRowLayoutDisabled,
                                          onSelect: () =>
                                            openContextualAdd(
                                              {
                                                sectionId: section.id,
                                                rowId: row.id,
                                                colId: col.id,
                                                colIndex: cIdx,
                                              },
                                              'row-presets',
                                            ),
                                        },
                                        {
                                          id: 'rename-col',
                                          actionKey: 'rename',
                                          label: 'Đổi tên Cột',
                                          icon: <Pencil className="h-3.5 w-3.5" />,
                                          disabled: isColLocked || isRowLayoutDisabled,
                                          onSelect: () =>
                                            setEditingNode({
                                              kind: 'col',
                                              sectionId: section.id,
                                              rowId: row.id,
                                              colId: col.id,
                                              value: colLabel,
                                            }),
                                        },
                                        { kind: 'divider', id: 'cd1' },
                                        ...(onToggleColViewportHidden
                                          ? [
                                              {
                                                id: 'col-hide-mobile',
                                                actionKey: 'hide-mobile',
                                                label: 'Ẩn trên di động',
                                                icon: <Smartphone className="h-3.5 w-3.5" />,
                                                checked: colHideMobile,
                                                disabled: isRowLocked || isRowLayoutDisabled,
                                                onSelect: () =>
                                                  onToggleColViewportHidden(
                                                    section.id,
                                                    row.id,
                                                    col.id,
                                                    'mobile',
                                                  ),
                                              } as TreeActionMenuItem,
                                              {
                                                id: 'col-hide-desktop',
                                                actionKey: 'hide-desktop',
                                                label: 'Ẩn trên Desktop',
                                                icon: <Monitor className="h-3.5 w-3.5" />,
                                                checked: colHideDesktop,
                                                disabled: isRowLocked || isRowLayoutDisabled,
                                                onSelect: () =>
                                                  onToggleColViewportHidden(
                                                    section.id,
                                                    row.id,
                                                    col.id,
                                                    'desktop',
                                                  ),
                                              } as TreeActionMenuItem,
                                            ]
                                          : []),
                                        ...(onToggleColHidden
                                          ? [
                                              {
                                                id: 'col-hide-all',
                                                actionKey: 'hide-all',
                                                label: col.hidden
                                                  ? 'Hiện lại Cột'
                                                  : 'Ẩn toàn bộ Cột',
                                                icon: col.hidden ? (
                                                  <Eye className="h-3.5 w-3.5" />
                                                ) : (
                                                  <EyeOff className="h-3.5 w-3.5" />
                                                ),
                                                checked: col.hidden === true,
                                                disabled: isRowLocked || isRowLayoutDisabled,
                                                onSelect: () =>
                                                  onToggleColHidden(section.id, row.id, col.id),
                                              } as TreeActionMenuItem,
                                            ]
                                          : []),
                                        ...(onToggleColLocked
                                          ? [
                                              {
                                                id: 'col-lock',
                                                actionKey: 'lock',
                                                label: col.locked ? 'Mở khóa Cột' : 'Khóa Cột',
                                                icon: col.locked ? (
                                                  <Unlock className="h-3.5 w-3.5" />
                                                ) : (
                                                  <Lock className="h-3.5 w-3.5" />
                                                ),
                                                checked: col.locked === true,
                                                disabled: isRowLocked || isRowLayoutDisabled,
                                                onSelect: () =>
                                                  onToggleColLocked(section.id, row.id, col.id),
                                              } as TreeActionMenuItem,
                                            ]
                                          : []),
                                        ...(onDeleteColumn
                                          ? [
                                              { kind: 'divider', id: 'cd2' } as TreeActionMenuItem,
                                              {
                                                id: 'del-col',
                                                actionKey: 'delete',
                                                label: 'Xóa Cột',
                                                icon: <Trash2 className="h-3.5 w-3.5" />,
                                                danger: true,
                                                disabled:
                                                  isColLocked ||
                                                  isRowLayoutDisabled ||
                                                  row.columns.length <= 1,
                                                onSelect: () =>
                                                  onDeleteColumn(section.id, row.id, col.id),
                                              } as TreeActionMenuItem,
                                            ]
                                          : []),
                                      ];

                                      return (
                                        <div
                                          key={col.id}
                                          data-lp-tree-col={col.id}
                                          data-lp-tree-selected={isColSelected ? '1' : undefined}
                                          className={cn(
                                            'ml-1.5 rounded-md border text-[11px]',
                                            isColSelected
                                              ? 'border-sky-400/80 bg-[#105141]'
                                              : 'border-white/10 bg-white/[0.03]',
                                            col.hidden && 'opacity-65',
                                          )}
                                        >
                                          <div
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onSelectColumn?.(section.id, row.id, col.id);
                                            }}
                                            className={cn(
                                              'flex cursor-pointer items-center gap-1.5 rounded-t-md px-1.5 py-1 transition',
                                              !colOpen && 'rounded-b-md',
                                              isColSelected
                                                ? 'bg-[#0284C7] text-white'
                                                : 'hover:bg-white/[0.06]',
                                            )}
                                          >
                                            <button
                                              type="button"
                                              data-lp-tree-toggle={`col:${col.id}`}
                                              aria-label={colOpen ? 'Thu gọn Cột' : 'Mở rộng Cột'}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleExpand(`col:${col.id}`, defaultColOpen);
                                              }}
                                              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-white/55 hover:bg-white/15 hover:text-white"
                                            >
                                              {colOpen ? (
                                                <ChevronDown className="h-3 w-3" />
                                              ) : (
                                                <ChevronRight className="h-3 w-3" />
                                              )}
                                            </button>
                                            <Columns3
                                              className={cn(
                                                'h-3 w-3 shrink-0',
                                                isColSelected ? 'text-sky-100' : 'text-white/55',
                                              )}
                                            />
                                            {editingNode?.kind === 'col' &&
                                            editingNode.colId === col.id ? (
                                              <input
                                                type="text"
                                                autoFocus
                                                data-lp-tree-rename-input="1"
                                                value={editingNode.value}
                                                onClick={(e) => e.stopPropagation()}
                                                onChange={(e) =>
                                                  setEditingNode({
                                                    ...editingNode,
                                                    value: e.target.value,
                                                  })
                                                }
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Enter') commitInlineRename();
                                                  else if (e.key === 'Escape') setEditingNode(null);
                                                }}
                                                onBlur={commitInlineRename}
                                                className="min-w-0 flex-1 rounded border border-sky-300 bg-[#06261D] px-1 text-[11px] text-white"
                                              />
                                            ) : (
                                              <span
                                                onDoubleClick={(e) => {
                                                  e.stopPropagation();
                                                  if (!isColLocked && !isRowLayoutDisabled) {
                                                    setEditingNode({
                                                      kind: 'col',
                                                      sectionId: section.id,
                                                      rowId: row.id,
                                                      colId: col.id,
                                                      value: colLabel,
                                                    });
                                                  }
                                                }}
                                                data-lp-tree-col-label={col.id}
                                                className="min-w-0 flex-1 truncate font-medium text-white/95"
                                              >
                                                {colLabel}{' '}
                                                <span
                                                  className={cn(
                                                    'text-[10px] font-normal',
                                                    isColSelected
                                                      ? 'text-sky-100'
                                                      : 'text-white/45',
                                                  )}
                                                >
                                                  {col.spanDesktop}/12
                                                </span>
                                              </span>
                                            )}

                                            {col.hidden ? (
                                              <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                                Ẩn
                                              </span>
                                            ) : (
                                              <>
                                                {colHideMobile ? (
                                                  <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                                    Ẩn Mobi
                                                  </span>
                                                ) : null}
                                                {colHideDesktop ? (
                                                  <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                                                    Ẩn PC
                                                  </span>
                                                ) : null}
                                              </>
                                            )}
                                            {isColLocked ? (
                                              <span className="inline-flex shrink-0 rounded bg-rose-500/25 p-0.5 text-rose-200">
                                                <Lock className="h-2.5 w-2.5" />
                                              </span>
                                            ) : null}

                                            <TreeActionMenu
                                              nodeId={col.id}
                                              ariaLabel={`Tùy chọn ${colLabel}`}
                                              items={colMenuItems}
                                              activeHighlight={isColSelected}
                                            />
                                          </div>

                                          {colOpen ? (
                                            <div className="space-y-1 border-t border-white/10 px-2 py-1.5">
                                              {[
                                                ...lpColumnFlowOrder(
                                                  row,
                                                  col,
                                                  blocks,
                                                  explicitRows,
                                                ),
                                                ...nestedChildRows
                                                  .filter((r) => r.nativeAnchor)
                                                  .map((r) => 'row:' + r.id),
                                              ].map((token) => {
                                                if (token.startsWith('native:')) {
                                                  const native = nativeBySlot.get(token.slice(7));
                                                  if (!native) return null;
                                                  if (
                                                    cardSlotsInCol === 1 &&
                                                    native.kind === 'card' &&
                                                    native.children &&
                                                    native.children.length > 0
                                                  ) {
                                                    return native.children.map((child) =>
                                                      renderNativeNode(child, isColLocked),
                                                    );
                                                  }
                                                  return renderNativeNode(native, isColLocked);
                                                }
                                                if (token.startsWith('element:')) {
                                                  const el = colChildren.find(
                                                    (b) => b.id === token.slice(8),
                                                  );
                                                  return el ? (
                                                    <TreeElementLeaf
                                                      key={token}
                                                      element={el}
                                                      selected={selectedBlockId === el.id}
                                                      locked={Boolean(isColLocked || el.locked)}
                                                      blocks={blocks}
                                                      movingActive={movingElementId === el.id}
                                                      onSelect={() => onSelectBlock?.(el.id)}
                                                      onOpenInspector={() =>
                                                        onSelectBlock?.(el.id, true)
                                                      }
                                                      onToggleMoveMenu={() =>
                                                        setMovingElementId((cur) =>
                                                          cur === el.id ? null : el.id,
                                                        )
                                                      }
                                                      onMoveTo={(target) => {
                                                        setMovingElementId(null);
                                                        onMoveElementToTarget?.(el.id, target);
                                                      }}
                                                      onToggleViewportHidden={
                                                        onToggleBlockViewportHidden
                                                      }
                                                      onToggleHidden={onToggleBlockHidden}
                                                      onToggleLocked={onToggleBlockLocked}
                                                      onDup={() => onDupBlock?.(el.id)}
                                                      onDelete={() => onRemoveBlock?.(el.id)}
                                                    />
                                                  ) : null;
                                                }
                                                const childRow = nestedChildRows.find(
                                                  (r) => r.id === token.slice(4),
                                                );
                                                return childRow
                                                  ? renderExplicitRowNode(
                                                      childRow,
                                                      nestedChildRows.indexOf(childRow),
                                                      depth + 1,
                                                      nextAncestors,
                                                    )
                                                  : null;
                                              })}

                                              <button
                                                type="button"
                                                disabled={isColLocked}
                                                data-lp-tree-col-add={col.id}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  openContextualAdd({
                                                    sectionId: section.id,
                                                    rowId: row.id,
                                                    colId: col.id,
                                                    colIndex: cIdx,
                                                  });
                                                }}
                                                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-white/75 transition hover:border-sky-400/70 hover:bg-sky-500/20 hover:text-white disabled:opacity-40"
                                                title={`Thêm phần tử vào ${colLabel}`}
                                              >
                                                <Plus className="h-2.5 w-2.5" />
                                                <span>Thêm vào Cột</span>
                                              </button>
                                            </div>
                                          ) : null}
                                        </div>
                                      );
                                    })}

                                    {onAddColumnToRow ? (
                                      <div className="pl-1.5 pt-0.5">
                                        <button
                                          type="button"
                                          disabled={isRowLocked || isRowLayoutDisabled}
                                          data-lp-tree-row-add-col={row.id}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onAddColumnToRow(section.id, row.id);
                                          }}
                                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-white/75 transition hover:border-sky-400/70 hover:bg-sky-500/20 hover:text-white disabled:opacity-40"
                                          title="Chọn bố cục và chia cột tùy ý"
                                        >
                                          <Plus className="h-2.5 w-2.5" />
                                          <span>Thêm vào Row</span>
                                        </button>
                                      </div>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            );
                          };
                          return topRows.map((row, rIdx) =>
                            renderExplicitRowNode(row, rIdx, 0, new Set()),
                          );
                        })()}

                        {/* Legacy Row groups if any */}
                        {[...legacyRowMap.entries()].map(([rowId, members]) => (
                          <div
                            key={rowId}
                            data-lp-tree-row={rowId}
                            className="ml-2 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px]"
                          >
                            <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-white/60">
                              <Rows3 className="h-3 w-3" />
                              <span>Hàng ({members.length} phần tử)</span>
                            </div>
                            <div className="space-y-1">
                              {members.map((el) => (
                                <TreeElementLeaf
                                  key={el.id}
                                  element={el}
                                  selected={selectedBlockId === el.id}
                                  locked={Boolean(sectionLocked || el.locked)}
                                  blocks={blocks}
                                  movingActive={movingElementId === el.id}
                                  onSelect={() => onSelectBlock?.(el.id)}
                                  onToggleMoveMenu={() =>
                                    setMovingElementId((cur) => (cur === el.id ? null : el.id))
                                  }
                                  onMoveTo={(target) => {
                                    setMovingElementId(null);
                                    onMoveElementToTarget?.(el.id, target);
                                  }}
                                  onToggleViewportHidden={onToggleBlockViewportHidden}
                                  onToggleHidden={onToggleBlockHidden}
                                  onToggleLocked={onToggleBlockLocked}
                                  onDup={() => onDupBlock?.(el.id)}
                                  onDelete={() => onRemoveBlock?.(el.id)}
                                />
                              ))}
                            </div>
                          </div>
                        ))}

                        {/* Direct ungrouped section elements */}
                        {ungroupedChildren.length > 0 ? (
                          <div className="ml-2 space-y-1 border-l border-white/10 pl-2">
                            {ungroupedChildren.map((el) => (
                              <TreeElementLeaf
                                key={el.id}
                                element={el}
                                selected={selectedBlockId === el.id}
                                locked={Boolean(sectionLocked || el.locked)}
                                blocks={blocks}
                                movingActive={movingElementId === el.id}
                                onSelect={() => onSelectBlock?.(el.id)}
                                onToggleMoveMenu={() =>
                                  setMovingElementId((cur) => (cur === el.id ? null : el.id))
                                }
                                onMoveTo={(target) => {
                                  setMovingElementId(null);
                                  onMoveElementToTarget?.(el.id, target);
                                }}
                                onToggleViewportHidden={onToggleBlockViewportHidden}
                                onToggleHidden={onToggleBlockHidden}
                                onToggleLocked={onToggleBlockLocked}
                                onDup={() => onDupBlock?.(el.id)}
                                onDelete={() => onRemoveBlock?.(el.id)}
                              />
                            ))}
                          </div>
                        ) : null}

                        {/* Per-Section contextual Add pill (Flatsome "+ Add to Section") */}
                        <div className="flex flex-wrap items-center gap-1.5 pl-2 pt-0.5">
                          <button
                            type="button"
                            disabled={sectionLocked}
                            data-lp-tree-sec-add-el={section.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openContextualAdd({ sectionId: section.id });
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-white/85 transition hover:border-sky-400/70 hover:bg-sky-500/20 hover:text-white disabled:opacity-40"
                            title="Thêm Row hoặc phần tử vào trong Section này"
                          >
                            <Plus className="h-2.5 w-2.5" />
                            <span>Thêm vào Section</span>
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Bottom Footer in Section Tab (Flatsome "+ Add elements" + "+ Thêm Section") */}
          <div
            className="shrink-0 space-y-1.5 border-t border-white/10 bg-[#083529] p-2.5"
            data-lp-tree-bottom-actions="1"
          >
            {targetDescription ? (
              <div className="truncate text-[10px] text-white/60">
                Đích: <strong className="text-emerald-200">{targetDescription}</strong>
              </div>
            ) : null}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-lp-tree-bottom-add="1"
                onClick={handleBottomAddElement}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/[0.08] px-3 py-2 text-xs font-semibold text-white transition hover:border-sky-400 hover:bg-[#0284C7]"
                title="Thêm phần tử vào Section hoặc Column đang chọn"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm phần tử</span>
              </button>
              <button
                type="button"
                data-lp-tree-bottom-add-section="1"
                onClick={() => openSectionLibraryAtTarget()}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-600/80 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
                title={
                  activeTopSection
                    ? `Thêm một Section mới kế dưới «${blockDisplayTitle(activeTopSection)}»`
                    : 'Thêm một Section mới vào cuối trang'
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Section</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ===================== TAB THÊM (ELEMENT LIBRARY + SEARCH) ===================== */
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-100">
          {/* Sticky Search Header + Active Insert Target Banner */}
          <div className="shrink-0 space-y-2 border-b border-slate-200 bg-white p-2.5">
            <div className="relative flex items-center">
              <input
                type="search"
                data-lp-add-search="1"
                aria-label="Tìm phần tử"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search... (Row, Text, Button, Form...)"
                className="w-full rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A3D30] focus:bg-white focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  data-lp-add-search-clear="1"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2 text-xs font-bold text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              ) : null}
            </div>

            {targetDescription ? (
              <div
                className="flex items-center justify-between gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] text-emerald-900"
                data-lp-add-target-banner="1"
              >
                <span className="truncate">
                  Chèn vào: <strong>{targetDescription}</strong>
                </span>
                <button
                  type="button"
                  data-lp-add-target-clear="1"
                  onClick={() => onChangeInsertTarget?.(null)}
                  className="shrink-0 rounded px-1 font-bold text-emerald-700 hover:bg-emerald-100"
                  title="Bỏ chọn vị trí đích"
                >
                  ×
                </button>
              </div>
            ) : null}
          </div>

          <div
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3"
            data-lp-add-panel-body
          >
            {!hasAnyAddResults ? (
              <div
                className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-600"
                data-lp-add-search-empty="1"
              >
                <p>Không tìm thấy phần tử phù hợp với “{searchQuery}”.</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-2 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Xóa bộ lọc
                </button>
              </div>
            ) : (
              <>
                {filteredLayout.length > 0 ? (
                  <CardGroup title={GROUP_LAYOUT}>
                    <div className="grid grid-cols-2 gap-2">
                      {filteredLayout.map(renderComponentCard)}
                    </div>
                  </CardGroup>
                ) : null}

                {filteredContent.length > 0 ? (
                  <CardGroup title={GROUP_CONTENT}>
                    <div className="grid grid-cols-2 gap-2">
                      {filteredContent.map(renderComponentCard)}
                    </div>
                  </CardGroup>
                ) : null}

                {filteredTools.length > 0 ? (
                  <CardGroup title={GROUP_TOOLS}>
                    <div className="grid grid-cols-2 gap-2">
                      {filteredTools.map(renderComponentCard)}
                    </div>
                  </CardGroup>
                ) : null}

                {onOpenContactSettings &&
                (!queryNorm ||
                  'lien he noi zalo hotline facebook messenger widget'.includes(queryNorm)) ? (
                  <button
                    type="button"
                    data-lp-add-open-contact-widget="1"
                    onClick={onOpenContactSettings}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-50 px-3 py-2.5 text-left text-xs shadow-xs transition hover:border-emerald-600 hover:bg-emerald-100/70"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-emerald-950">
                        Thanh liên hệ nổi (Zalo · Hotline · FB)
                      </div>
                      <div className="truncate text-[11px] text-emerald-800">
                        Xếp trên nút Trợ lý AI · Chọn 5 mẫu &amp; bật/tắt 1 chạm
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      Mở →
                    </span>
                  </button>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TreeElementLeaf({
  element,
  selected,
  locked,
  blocks,
  movingActive,
  onSelect,
  onOpenInspector,
  onToggleMoveMenu,
  onMoveTo,
  onToggleViewportHidden,
  onToggleHidden,
  onToggleLocked,
  onDup,
  onDelete,
}: {
  element: LandingPageBlock;
  selected: boolean;
  locked: boolean;
  blocks: LandingPageBlock[];
  movingActive: boolean;
  onSelect: () => void;
  onOpenInspector?: () => void;
  onToggleMoveMenu: () => void;
  onMoveTo: (target: {
    sectionId: string;
    rowId?: string;
    colId?: string;
    colIndex?: number;
  }) => void;
  onToggleViewportHidden?: (id: string, vp: LpViewportKey) => void;
  onToggleHidden?: (id: string) => void;
  onToggleLocked?: (id: string) => void;
  onDup: () => void;
  onDelete: () => void;
}) {
  const validTargets: Array<{
    key: string;
    label: string;
    target: { sectionId: string; rowId?: string; colId?: string; colIndex?: number };
  }> = [];

  for (const host of blocks) {
    if (host.sectionPlacement || host.id === element.id || host.locked) continue;
    const rows = readSectionLpRows(host);
    for (const r of rows) {
      if (isLpRowPathLocked(host, r.id)) continue;
      r.columns.forEach((c, idx) => {
        if (isLpRowPathLocked(host, r.id, c.id)) return;
        const pathLabel = describeRowHierarchy(rows, r.id, c.id, idx).join(' › ');
        validTargets.push({
          key: `${host.id}:${r.id}:${c.id}`,
          label: `${blockDisplayTitle(host)} › ${pathLabel}`,
          target: { sectionId: host.id, rowId: r.id, colId: c.id, colIndex: idx },
        });
      });
    }
    validTargets.push({
      key: `${host.id}:direct`,
      label: `${blockDisplayTitle(host)} (trực tiếp trong Section)`,
      target: { sectionId: host.id },
    });
  }

  const hideMobile = isViewportHidden(element, 'mobile');
  const hideDesktop = isViewportHidden(element, 'desktop');

  const leafMenuItems: TreeActionMenuItem[] = [
    {
      id: 'edit',
      actionKey: 'edit',
      label: 'Chỉnh sửa phần tử',
      icon: <Settings2 className="h-3.5 w-3.5" />,
      onSelect: () => (onOpenInspector ? onOpenInspector() : onSelect()),
    },
    {
      id: 'move',
      actionKey: 'move',
      label: 'Di chuyển tới…',
      icon: <ArrowLeftRight className="h-3.5 w-3.5" />,
      disabled: locked,
      onSelect: onToggleMoveMenu,
    },
    {
      id: 'dup',
      actionKey: 'duplicate',
      label: 'Nhân bản',
      icon: <Copy className="h-3.5 w-3.5" />,
      disabled: locked,
      onSelect: onDup,
    },
    { kind: 'divider', id: 'ld1' },
    ...(onToggleViewportHidden
      ? [
          {
            id: 'el-hide-mobile',
            actionKey: 'hide-mobile',
            label: 'Ẩn trên di động',
            icon: <Smartphone className="h-3.5 w-3.5" />,
            checked: hideMobile,
            onSelect: () => onToggleViewportHidden(element.id, 'mobile'),
          } as TreeActionMenuItem,
          {
            id: 'el-hide-desktop',
            actionKey: 'hide-desktop',
            label: 'Ẩn trên Desktop',
            icon: <Monitor className="h-3.5 w-3.5" />,
            checked: hideDesktop,
            onSelect: () => onToggleViewportHidden(element.id, 'desktop'),
          } as TreeActionMenuItem,
        ]
      : []),
    ...(onToggleHidden
      ? [
          {
            id: 'el-hide-all',
            actionKey: 'hide-all',
            label: element.hidden ? 'Hiện lại' : 'Ẩn toàn bộ',
            icon: element.hidden ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            ),
            checked: element.hidden === true,
            onSelect: () => onToggleHidden(element.id),
          } as TreeActionMenuItem,
        ]
      : []),
    ...(onToggleLocked
      ? [
          {
            id: 'el-lock',
            actionKey: 'lock',
            label: element.locked ? 'Mở khóa' : 'Khóa',
            icon: element.locked ? (
              <Unlock className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            ),
            checked: element.locked === true,
            onSelect: () => onToggleLocked(element.id),
          } as TreeActionMenuItem,
        ]
      : []),
    { kind: 'divider', id: 'ld2' },
    {
      id: 'delete',
      actionKey: 'delete',
      label: 'Xóa phần tử',
      icon: <Trash2 className="h-3.5 w-3.5" />,
      danger: true,
      disabled: locked,
      onSelect: onDelete,
    },
  ];

  return (
    <div className="space-y-1">
      <div
        data-lp-tree-element={element.id}
        data-lp-tree-selected={selected ? '1' : undefined}
        onClick={onSelect}
        className={cn(
          'flex cursor-pointer items-center justify-between gap-1.5 rounded-md px-2 py-1 text-[11px] transition',
          selected
            ? 'bg-[#0284C7] font-medium text-white'
            : 'bg-white/[0.04] text-white/90 hover:bg-white/[0.09] hover:text-white',
          element.hidden && 'opacity-65',
        )}
      >
        <span
          className={cn('shrink-0 text-[10px]', selected ? 'text-sky-100' : 'text-emerald-200/70')}
        >
          {element.type}
        </span>
        <span className="min-w-0 flex-1 truncate">{blockDisplayTitle(element)}</span>
        {element.hidden ? (
          <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
            Ẩn
          </span>
        ) : (
          <>
            {hideMobile ? (
              <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                Ẩn Mobi
              </span>
            ) : null}
            {hideDesktop ? (
              <span className="shrink-0 rounded bg-amber-500/25 px-1 text-[9px] text-amber-200">
                Ẩn PC
              </span>
            ) : null}
          </>
        )}
        {element.locked ? (
          <span className="inline-flex shrink-0 rounded bg-rose-500/25 p-0.5 text-rose-200">
            <Lock className="h-2.5 w-2.5" />
          </span>
        ) : null}
        <TreeActionMenu
          nodeId={element.id}
          ariaLabel={`Tùy chọn phần tử ${blockDisplayTitle(element)}`}
          items={leafMenuItems}
          activeHighlight={selected}
        />
      </div>

      {movingActive ? (
        <div
          data-lp-tree-move-menu={element.id}
          className="ml-2 space-y-0.5 rounded-md border border-sky-400/50 bg-[#0A352A] p-1.5 text-[10px] text-white"
        >
          <div className="font-semibold text-sky-200">Di chuyển tới:</div>
          {validTargets.map((item) => (
            <button
              key={item.key}
              type="button"
              data-lp-tree-move-target={item.key}
              onClick={(e) => {
                e.stopPropagation();
                onMoveTo(item.target);
              }}
              className="block w-full truncate rounded px-1.5 py-1 text-left text-white/90 hover:bg-sky-500/25"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CardGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-bold tracking-wide text-slate-700 uppercase">{title}</div>
      {children}
    </div>
  );
}

function ComponentCard({
  card,
  dragKind,
  onClick,
  draggable,
  onDragStart,
}: {
  card: QuickCard;
  dragKind?: 'section-library' | 'button-library' | 'block-type' | 'picker';
  onClick: () => void;
  draggable?: boolean;
  onDragStart?: (e: DragEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      data-lp-quick-card={card.id}
      {...(dragKind ? { 'data-lp-sidebar-drag': dragKind } : {})}
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={(e) => {
        if (suppressClickAfterSidebarDrag(e)) return;
        onClick();
      }}
      title={draggable ? `${card.label} — nhấn để chèn hoặc kéo thả vào canvas` : card.label}
      className={cn(
        'flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-slate-700 shadow-xs transition hover:border-[#0A3D30] hover:bg-[#f4f7f5] hover:text-[#0A3D30]',
        draggable && 'cursor-pointer active:cursor-grabbing',
      )}
    >
      <span className="text-lg leading-none" aria-hidden="true">
        {card.icon}
      </span>
      <span className="text-center text-[11px] leading-tight font-medium">{card.label}</span>
    </button>
  );
}

export { GROUP_SECTION_FALLBACK };
