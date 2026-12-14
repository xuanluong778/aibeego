'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/content-seo-api';
import { computeSeoScoreClient, slugifyViClient } from './seo-score-local';
import type { SeoScoreResult, WritingSkillSummary } from './types';

export type SnapshotMetaJson = {
  slug?: string;
  metaDescription?: string;
  kwGuess?: string;
  primaryKeyword?: string;
  nextTitle?: string;
  nextMeta?: string;
  wpStatus?: string;
  siteUrl?: string;
  seoBefore?: SeoScoreResult;
  seoAfter?: SeoScoreResult;
};

export type CauSnapshotItem = {
  id: string;
  publishingSiteId: string | null;
  postUrl: string;
  wpPostId: number | null;
  title: string;
  originalHtml: string;
  updatedHtml: string | null;
  seoScoreBefore: number | null;
  seoScoreAfter: number | null;
  status: string;
  metaJson?: SnapshotMetaJson | null;
  createdAt: string;
};

type EditorBlock = {
  id: string;
  kind: 'heading' | 'paragraph' | 'blockquote' | 'list' | 'table' | 'media' | 'raw';
  tag: string;
  label: string;
  prefixComment: string;
  suffixComment: string;
  html: string;
  innerHtml: string;
};

type ModalTab = 'overview' | 'content' | 'seo' | 'links' | 'images' | 'history';

let blockSeq = 0;
function nextBlockId(): string {
  blockSeq += 1;
  return `blk_${Date.now().toString(36)}_${blockSeq}`;
}

function classifyTagLabel(tag: string): { kind: EditorBlock['kind']; label: string } {
  const t = tag.toLowerCase();
  if (/^h[1-6]$/.test(t)) return { kind: 'heading', label: `Heading ${t.toUpperCase()}` };
  if (t === 'p') return { kind: 'paragraph', label: 'Đoạn văn' };
  if (t === 'blockquote') return { kind: 'blockquote', label: 'Trích dẫn' };
  if (t === 'ul' || t === 'ol') return { kind: 'list', label: 'Danh sách' };
  if (t === 'table') return { kind: 'table', label: 'Bảng' };
  if (t === 'figure' || t === 'img') return { kind: 'media', label: 'Hình ảnh' };
  return { kind: 'raw', label: 'HTML / Shortcode' };
}

export function parseHtmlToBlocks(rawHtml: string): EditorBlock[] {
  const source = (rawHtml || '').trim();
  if (!source) {
    return [
      {
        id: nextBlockId(),
        kind: 'paragraph',
        tag: 'p',
        label: 'Đoạn văn',
        prefixComment: '',
        suffixComment: '',
        html: '<p></p>',
        innerHtml: '',
      },
    ];
  }

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return [
      {
        id: nextBlockId(),
        kind: 'raw',
        tag: 'div',
        label: 'HTML / Shortcode',
        prefixComment: '',
        suffixComment: '',
        html: source,
        innerHtml: source,
      },
    ];
  }

  const doc = new DOMParser().parseFromString(`<body>${source}</body>`, 'text/html');
  const blocks: EditorBlock[] = [];
  let pendingPrefix = '';

  const nodes = Array.from(doc.body.childNodes);
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (!node) continue;
    if (node.nodeType === 8) {
      // Comment node (e.g. <!-- wp:paragraph --> or <!-- /wp:paragraph -->)
      const commentStr = `<!--${node.textContent || ''}-->`;
      const lastBlock = blocks[blocks.length - 1];
      if (/^\s*\/wp:/.test(node.textContent || '') && lastBlock) {
        lastBlock.suffixComment = `${lastBlock.suffixComment}${commentStr}`;
      } else {
        pendingPrefix = pendingPrefix ? `${pendingPrefix}\n${commentStr}` : commentStr;
      }
      continue;
    }

    if (node.nodeType === 3) {
      const txt = (node.textContent || '').trim();
      if (!txt) continue;
      const isShortcode = /^\[[a-zA-Z0-9_-]+[^\]]*\]/.test(txt);
      blocks.push({
        id: nextBlockId(),
        kind: isShortcode ? 'raw' : 'paragraph',
        tag: isShortcode ? 'raw' : 'p',
        label: isShortcode ? 'Shortcode' : 'Đoạn văn',
        prefixComment: pendingPrefix,
        suffixComment: '',
        html: isShortcode ? txt : `<p>${txt}</p>`,
        innerHtml: txt,
      });
      pendingPrefix = '';
      continue;
    }

    if (node.nodeType === 1) {
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      const { kind, label } = classifyTagLabel(tag);
      blocks.push({
        id: nextBlockId(),
        kind,
        tag,
        label,
        prefixComment: pendingPrefix,
        suffixComment: '',
        html: el.outerHTML,
        innerHtml: el.innerHTML,
      });
      pendingPrefix = '';
    }
  }

  const tailBlock = blocks[blocks.length - 1];
  if (pendingPrefix && tailBlock) {
    tailBlock.suffixComment = `${tailBlock.suffixComment}\n${pendingPrefix}`.trim();
  }

  return blocks.length > 0
    ? blocks
    : [
        {
          id: nextBlockId(),
          kind: 'raw',
          tag: 'div',
          label: 'HTML / Shortcode',
          prefixComment: '',
          suffixComment: '',
          html: source,
          innerHtml: source,
        },
      ];
}

function serializeBlocks(blocks: EditorBlock[]): string {
  return blocks
    .map((b) => {
      const body =
        b.kind === 'heading' || b.kind === 'paragraph' || b.kind === 'blockquote'
          ? `<${b.tag}>${b.innerHtml}</${b.tag}>`
          : b.html;
      return [b.prefixComment, body, b.suffixComment].filter(Boolean).join('\n');
    })
    .join('\n\n')
    .trim();
}

function wpStatusLabel(raw?: string | null): { text: string; cls: string } {
  const s = (raw || 'publish').toLowerCase();
  if (s === 'draft' || s === 'draft_saved') {
    return { text: 'Bản Nháp', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-200' };
  }
  if (s === 'private') {
    return { text: 'Riêng Tư', cls: 'border-slate-500/40 bg-slate-500/15 text-slate-200' };
  }
  return { text: 'Đã Xuất Bản', cls: 'border-orange-500/40 bg-orange-500/15 text-orange-300' };
}

function InlineEditableBlock({
  block,
  selected,
  onFocusSelect,
  onChangeHtml,
  onMoveUp,
  onMoveDown,
  onInsertBelow,
  onDelete,
  onAiFixBlock,
  canMoveUp,
  canMoveDown,
}: {
  block: EditorBlock;
  selected: boolean;
  onFocusSelect: () => void;
  onChangeHtml: (nextHtml: string, nextInnerHtml: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onInsertBelow: (tag: 'p' | 'h2' | 'h3' | 'blockquote') => void;
  onDelete: () => void;
  onAiFixBlock: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [rawOpen, setRawOpen] = useState(false);
  const editableRef = useRef<HTMLDivElement>(null);
  const lastInnerRef = useRef<string>(block.innerHtml);
  const initNodeRef = useRef<HTMLDivElement | null>(null);

  const isInlineEditable =
    !rawOpen &&
    (block.kind === 'heading' || block.kind === 'paragraph' || block.kind === 'blockquote');

  useEffect(() => {
    const el = editableRef.current;
    if (!el || !isInlineEditable) return;
    const isFresh = initNodeRef.current !== el;
    if (isFresh || (block.innerHtml !== lastInnerRef.current && el.innerHTML !== block.innerHtml)) {
      el.innerHTML = block.innerHtml;
    }
    initNodeRef.current = el;
    lastInnerRef.current = block.innerHtml;
  }, [block.innerHtml, isInlineEditable]);

  const headingCls =
    block.tag === 'h1'
      ? 'text-2xl font-extrabold text-white'
      : block.tag === 'h2'
        ? 'text-lg sm:text-xl font-extrabold text-white'
        : block.tag === 'h3'
          ? 'text-base font-bold text-slate-100'
          : block.kind === 'blockquote'
            ? 'border-l-4 border-[#00e676] pl-4 italic text-slate-200'
            : 'text-[13.5px] leading-relaxed text-slate-200';

  return (
    <div onClick={onFocusSelect} data-cau-block-kind={block.kind} className="group relative">
      {/* Selected block toolbar sits cleanly above the block border without overlapping text */}
      {selected && (
        <div key="toolbar" className="mb-1.5 flex items-center justify-between gap-2 px-1">
          <span className="rounded bg-[#0f2922] px-2 py-0.5 text-[10px] font-bold text-[#00e676] border border-emerald-500/30">
            {block.label}
          </span>
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              title="Di chuyển lên"
              disabled={!canMoveUp}
              onClick={(e) => {
                e.stopPropagation();
                onMoveUp();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0b1220] text-slate-300 hover:bg-white/15 disabled:opacity-35"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              title="Di chuyển xuống"
              disabled={!canMoveDown}
              onClick={(e) => {
                e.stopPropagation();
                onMoveDown();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0b1220] text-slate-300 hover:bg-white/15 disabled:opacity-35"
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            <button
              type="button"
              title="Thao tác block"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((v) => !v);
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0b1220] text-slate-300 hover:bg-white/15"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>

            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-7 z-30 w-44 rounded-xl border border-white/15 bg-[#0f172a] p-1.5 text-[11px] text-slate-200 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onInsertBelow('p');
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <Plus className="h-3 w-3 text-[#00e676]" /> Thêm đoạn văn dưới
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onInsertBelow('h2');
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <Plus className="h-3 w-3 text-sky-400" /> Thêm Heading H2 dưới
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setRawOpen((v) => !v);
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
                >
                  <span>{'</>'}</span> {rawOpen ? 'Chế độ trực quan' : 'Sửa HTML block'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onAiFixBlock();
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-sky-300 hover:bg-white/10"
                >
                  <Sparkles className="h-3 w-3" /> Tối ưu SEO bằng AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3 w-3" /> Xóa block này
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        key="body"
        className={`rounded-xl border transition ${
          selected
            ? 'border-white/25 bg-[#0d1629]/80 px-4 py-3 shadow-sm'
            : 'border-transparent px-4 py-1.5 hover:border-white/15 hover:bg-white/[0.02]'
        }`}
      >
        {isInlineEditable ? (
          <div
            ref={editableRef}
            contentEditable
            suppressContentEditableWarning
            onFocus={onFocusSelect}
            onInput={(e) => {
              const inner = e.currentTarget.innerHTML;
              lastInnerRef.current = inner;
              onChangeHtml(`<${block.tag}>${inner}</${block.tag}>`, inner);
            }}
            className={`min-h-[1.5rem] outline-none [&_a]:text-sky-400 [&_a]:underline [&_strong]:font-bold [&_strong]:text-white ${headingCls}`}
          />
        ) : rawOpen ? (
          <textarea
            rows={Math.min(12, Math.max(3, block.html.split('\n').length + 1))}
            value={block.html}
            onChange={(e) => onChangeHtml(e.target.value, e.target.value)}
            spellCheck={false}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#070d19] p-3 font-mono text-xs text-emerald-200 outline-none focus:border-[#00e676]"
          />
        ) : (
          <div
            onDoubleClick={() => setRawOpen(true)}
            className="prose prose-invert prose-sm max-w-none [&_a]:text-sky-400 [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-white/20 [&_th]:bg-white/5 [&_th]:p-2 [&_td]:border [&_td]:border-white/15 [&_td]:p-2 [&_img]:max-w-full [&_img]:rounded-lg [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
            dangerouslySetInnerHTML={{ __html: block.html }}
          />
        )}
      </div>
    </div>
  );
}

export function AutoUpdateEditorModal({
  open,
  snapshot,
  writingSkills = [],
  defaultSkillId = null,
  onClose,
  onSnapshotUpdated,
  onHistoryRefresh,
  allHistory = [],
  onSelectSnapshot,
}: {
  open: boolean;
  snapshot: CauSnapshotItem | null;
  writingSkills?: WritingSkillSummary[];
  defaultSkillId?: string | null;
  onClose: () => void;
  onSnapshotUpdated: (snap: CauSnapshotItem) => void;
  onHistoryRefresh: () => Promise<void>;
  allHistory?: CauSnapshotItem[];
  onSelectSnapshot?: (snap: CauSnapshotItem) => void;
}) {
  const [modalTab, setModalTab] = useState<ModalTab>('content');
  const [editorMode, setEditorMode] = useState<'blocks' | 'code'>('blocks');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [draftHtml, setDraftHtml] = useState('');
  const [blocks, setBlocks] = useState<EditorBlock[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSlug, setDraftSlug] = useState('');
  const [draftMeta, setDraftMeta] = useState('');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [aiFocus, setAiFocus] = useState(
    'Tối ưu cấu trúc H2/H3, mật độ từ khóa, bổ sung blockquote/schema và chiều sâu nội dung',
  );
  const [aiSkillId, setAiSkillId] = useState(defaultSkillId || 'none');
  const [llmProvider, setLlmProvider] = useState('auto');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [selectedIssueIds, setSelectedIssueIds] = useState<string[]>([]);

  const [linkSuggestions, setLinkSuggestions] = useState<
    Array<{ id: string; title: string; url: string; anchor: string; score: number; source: string }>
  >([]);
  const [linkBusy, setLinkBusy] = useState(false);
  const [imgQuery, setImgQuery] = useState('');
  const [imgResults, setImgResults] = useState<Array<{ url: string; title: string }>>([]);
  const [imgBusy, setImgBusy] = useState(false);
  const [customImgUrl, setCustomImgUrl] = useState('');

  const [aiBusy, setAiBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [pubBusy, setPubBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(
    null,
  );

  // Sync state when snapshot changes or modal opens
  useEffect(() => {
    if (!open || !snapshot) return;
    const meta = (snapshot.metaJson || {}) as SnapshotMetaJson;
    const initialHtml = (snapshot.updatedHtml || snapshot.originalHtml || '').trim();
    const initialTitle = (meta.nextTitle || snapshot.title || '').trim();
    const initialSlug = (meta.slug || slugifyViClient(initialTitle)).trim();
    const initialMeta = (meta.nextMeta || meta.metaDescription || '').trim();
    const initialKw = (
      meta.primaryKeyword ||
      meta.kwGuess ||
      initialTitle.split(/\s+/).slice(0, 5).join(' ')
    ).trim();

    setDraftHtml(initialHtml);
    const parsed = parseHtmlToBlocks(initialHtml);
    setBlocks(parsed);
    setSelectedBlockId(parsed[0]?.id || null);
    setDraftTitle(initialTitle);
    setDraftSlug(initialSlug);
    setDraftMeta(initialMeta);
    setPrimaryKeyword(initialKw);
    setImgQuery(initialKw);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedIssueIds([]);
    setStatusMsg(null);
    setModalTab('content');
  }, [open, snapshot]);

  // Lock page scroll while modal is open & close on Esc
  useEffect(() => {
    if (!open) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const applyHtmlChange = useCallback(
    (nextHtml: string, opts?: { fromBlocks?: EditorBlock[]; recordUndo?: boolean }) => {
      const prev = draftHtml;
      if (opts?.recordUndo !== false && nextHtml !== prev) {
        setUndoStack((s) => [...s.slice(-39), prev]);
        setRedoStack([]);
      }
      setDraftHtml(nextHtml);
      if (opts?.fromBlocks) {
        setBlocks(opts.fromBlocks);
      } else {
        const reparsed = parseHtmlToBlocks(nextHtml);
        setBlocks(reparsed);
        setSelectedBlockId(reparsed[0]?.id || null);
      }
    },
    [draftHtml],
  );

  function handleUndo() {
    const previous = undoStack[undoStack.length - 1];
    if (previous === undefined) return;
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, draftHtml]);
    applyHtmlChange(previous, { recordUndo: false });
  }

  function handleRedo() {
    const next = redoStack[redoStack.length - 1];
    if (next === undefined) return;
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, draftHtml]);
    applyHtmlChange(next, { recordUndo: false });
  }

  function handleRevertOriginal() {
    if (!snapshot) return;
    const meta = (snapshot.metaJson || {}) as SnapshotMetaJson;
    setDraftTitle(snapshot.title);
    setDraftMeta(meta.metaDescription || '');
    applyHtmlChange(snapshot.originalHtml || '', { recordUndo: true });
    setStatusMsg({ type: 'info', text: 'Đã hoàn tác nội dung về bản gốc ban đầu.' });
  }

  const baseTargetWc = useMemo(() => {
    if (!snapshot) return 1000;
    const orig = computeSeoScoreClient({
      primaryKeyword,
      title: snapshot.title,
      slug: draftSlug,
      metaDescription: draftMeta,
      content: snapshot.originalHtml || '',
      targetWordCount: 1000,
    }).stats.words;
    return Math.max(800, orig || 1000);
  }, [snapshot, primaryKeyword, draftSlug, draftMeta]);

  const liveSeo = useMemo(() => {
    return computeSeoScoreClient({
      primaryKeyword,
      title: draftTitle,
      slug: draftSlug,
      metaDescription: draftMeta,
      content: draftHtml,
      targetWordCount: baseTargetWc,
    });
  }, [primaryKeyword, draftTitle, draftSlug, draftMeta, draftHtml, baseTargetWc]);

  const assistantIssues = useMemo(() => {
    const items = liveSeo.checks
      .filter((c) => !c.passed)
      .map((c) => ({
        id: c.id,
        label: c.label,
        detail: c.detail,
        severity: c.severity,
      }));
    const hasBlockquote = /<blockquote\b/i.test(draftHtml);
    const hasSchema = /application\/ld\+json/i.test(draftHtml);
    if (!hasBlockquote && !hasSchema) {
      items.unshift({
        id: 'schema_blockquote',
        label: 'Schema & blockquote',
        detail: 'Chưa có blockquote trích dẫn nhấn mạnh trong nội dung.',
        severity: 'warning',
      });
    }
    return items;
  }, [liveSeo.checks, draftHtml]);

  const passedCount = useMemo(
    () => liveSeo.checks.filter((c) => c.passed).length,
    [liveSeo.checks],
  );
  const warningCount = useMemo(
    () => assistantIssues.filter((c) => c.severity === 'warning').length,
    [assistantIssues],
  );
  const criticalCount = useMemo(
    () => assistantIssues.filter((c) => c.severity === 'critical').length,
    [assistantIssues],
  );

  const parsedLinks = useMemo(() => {
    const matches = Array.from(
      draftHtml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi),
    );
    return matches.map((m, i) => ({
      idx: i + 1,
      href: m[1] || '',
      text: (m[2] || '').replace(/<[^>]+>/g, '').trim() || m[1] || '',
    }));
  }, [draftHtml]);

  const parsedImages = useMemo(() => {
    const matches = Array.from(draftHtml.matchAll(/<img\b([^>]*)>/gi));
    return matches.map((m, i) => {
      const attrs = m[1] || '';
      const src = attrs.match(/src=["']([^"']+)["']/i)?.[1] || '';
      const alt = attrs.match(/alt=["']([^"']*)["']/i)?.[1] || '';
      return { idx: i + 1, src, alt };
    });
  }, [draftHtml]);

  async function handleSaveSnapshotDraft(): Promise<CauSnapshotItem | null> {
    if (!snapshot) return null;
    setSaveBusy(true);
    setStatusMsg(null);
    try {
      const res = await api<{ snapshot: CauSnapshotItem; seoAfter: SeoScoreResult }>(
        `/content-ai/auto-update/snapshots/${snapshot.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: draftTitle.trim() || snapshot.title,
            slug: draftSlug.trim() || undefined,
            metaDescription: draftMeta,
            primaryKeyword: primaryKeyword.trim() || undefined,
            updatedHtml: draftHtml,
          }),
        },
      );
      onSnapshotUpdated(res.snapshot);
      await onHistoryRefresh();
      setStatusMsg({
        type: 'ok',
        text: `Đã lưu nháp nội dung (SEO ${res.seoAfter.score}/100).`,
      });
      return res.snapshot;
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lưu nháp thất bại',
      });
      return null;
    } finally {
      setSaveBusy(false);
    }
  }

  async function handleAiFix(issueIdsToFix?: string[]) {
    if (!snapshot) return;
    if (!primaryKeyword.trim()) {
      setStatusMsg({
        type: 'err',
        text: 'Vui lòng nhập Từ khóa chính trong phần Nâng cao hoặc SEO.',
      });
      return;
    }
    const targetIds =
      issueIdsToFix && issueIdsToFix.length > 0
        ? issueIdsToFix
        : selectedIssueIds.length > 0
          ? selectedIssueIds
          : assistantIssues.map((i) => i.id);
    const issueLabels = assistantIssues
      .filter((i) => targetIds.includes(i.id))
      .map((i) => `${i.label}: ${i.detail}`);

    setAiBusy(true);
    setStatusMsg({ type: 'info', text: 'AI đang phân tích & tối ưu nội dung chuẩn SEO...' });
    try {
      const res = await api<{
        snapshot: CauSnapshotItem;
        seoBefore: SeoScoreResult;
        seoAfter: SeoScoreResult;
        nextTitle: string;
        nextMeta: string;
      }>('/content-ai/auto-update/generate', {
        method: 'POST',
        body: JSON.stringify({
          snapshotId: snapshot.id,
          primaryKeyword: primaryKeyword.trim(),
          focus: aiFocus.trim() || undefined,
          knowledgeMode: 'seo_kb',
          writingSkillId: aiSkillId,
          llmProvider,
          currentHtml: draftHtml,
          title: draftTitle.trim() || undefined,
          metaDescription: draftMeta,
          issueLabels,
        }),
      });
      if (res.nextTitle) setDraftTitle(res.nextTitle);
      if (res.nextMeta) setDraftMeta(res.nextMeta);
      const nextHtml = res.snapshot.updatedHtml || draftHtml;
      applyHtmlChange(nextHtml, { recordUndo: true });
      onSnapshotUpdated(res.snapshot);
      await onHistoryRefresh();
      setStatusMsg({
        type: 'ok',
        text: `AI đã tối ưu SEO xong (${res.seoBefore.score} → ${res.seoAfter.score}/100).`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'AI tối ưu thất bại',
      });
    } finally {
      setAiBusy(false);
    }
  }

  async function handleUpdateWordPress(mode: 'publish' | 'draft' = 'publish') {
    if (!snapshot) return;
    setPubBusy(true);
    setStatusMsg(null);
    try {
      const saved = await handleSaveSnapshotDraft();
      if (!saved) {
        setPubBusy(false);
        return;
      }
      const res = await api<{ message: string; wpPostUrl?: string; snapshot: CauSnapshotItem }>(
        '/content-ai/auto-update/publish',
        {
          method: 'POST',
          body: JSON.stringify({ snapshotId: snapshot.id, mode }),
        },
      );
      onSnapshotUpdated(res.snapshot);
      await onHistoryRefresh();
      setStatusMsg({
        type: 'ok',
        text: `${res.message}${res.wpPostUrl ? ` — ${res.wpPostUrl}` : ''}`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Cập nhật WordPress thất bại',
      });
    } finally {
      setPubBusy(false);
    }
  }

  async function handleSuggestLinks() {
    if (!primaryKeyword.trim()) return;
    setLinkBusy(true);
    try {
      const meta = (snapshot?.metaJson || {}) as SnapshotMetaJson;
      const res = await api<{
        suggestions: Array<{
          id: string;
          title: string;
          url: string;
          anchor: string;
          score: number;
          source: string;
        }>;
      }>('/content-ai/internal-links/suggest', {
        method: 'POST',
        body: JSON.stringify({
          primaryKeyword: primaryKeyword.trim(),
          targetWebsite: meta.siteUrl || snapshot?.postUrl,
          content: draftHtml,
        }),
      });
      setLinkSuggestions(res.suggestions || []);
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không gợi ý được liên kết nội bộ',
      });
    } finally {
      setLinkBusy(false);
    }
  }

  async function handleApplyInternalLink(item: { url: string; anchor: string }) {
    try {
      const res = await api<{ content: string }>('/content-ai/internal-links/apply', {
        method: 'POST',
        body: JSON.stringify({
          content: draftHtml,
          links: [{ url: item.url, anchor: item.anchor }],
        }),
      });
      applyHtmlChange(res.content, { recordUndo: true });
      setStatusMsg({ type: 'ok', text: `Đã chèn liên kết "${item.anchor}" vào bài viết.` });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không chèn được liên kết',
      });
    }
  }

  async function handleSearchImages() {
    const q = (imgQuery || primaryKeyword).trim();
    if (!q) return;
    setImgBusy(true);
    try {
      const res = await api<{ items: Array<{ url: string; title: string }> }>(
        '/content-ai/web-images/search',
        {
          method: 'POST',
          body: JSON.stringify({ query: q, limit: 8 }),
        },
      );
      setImgResults(res.items || []);
    } catch {
      setImgResults([]);
    } finally {
      setImgBusy(false);
    }
  }

  function handleInsertImage(url: string, altText: string) {
    if (!url.trim()) return;
    const figureHtml = `<figure><img src="${url.trim()}" alt="${(altText || primaryKeyword || 'Hình minh họa').replace(/"/g, '&quot;')}" /><figcaption>${(altText || primaryKeyword || '').replace(/</g, '&lt;')}</figcaption></figure>`;
    const newBlock: EditorBlock = {
      id: nextBlockId(),
      kind: 'media',
      tag: 'figure',
      label: 'Hình ảnh',
      prefixComment: '',
      suffixComment: '',
      html: figureHtml,
      innerHtml: figureHtml,
    };
    const nextBlocks = [...blocks];
    const idx = selectedBlockId ? nextBlocks.findIndex((b) => b.id === selectedBlockId) : -1;
    if (idx >= 0) nextBlocks.splice(idx + 1, 0, newBlock);
    else nextBlocks.push(newBlock);
    applyHtmlChange(serializeBlocks(nextBlocks), { fromBlocks: nextBlocks, recordUndo: true });
    setSelectedBlockId(newBlock.id);
    setModalTab('content');
    setStatusMsg({ type: 'ok', text: 'Đã chèn ảnh vào bài viết.' });
  }

  if (!open || !snapshot) return null;

  const meta = (snapshot.metaJson || {}) as SnapshotMetaJson;
  const wpBadge = wpStatusLabel(meta.wpStatus);

  function updateBlockAt(idx: number, nextHtml: string, nextInnerHtml: string) {
    const nextBlocks = blocks.map((b, i) =>
      i === idx ? { ...b, html: nextHtml, innerHtml: nextInnerHtml } : b,
    );
    applyHtmlChange(serializeBlocks(nextBlocks), { fromBlocks: nextBlocks, recordUndo: false });
  }

  function moveBlock(idx: number, delta: -1 | 1) {
    const target = idx + delta;
    if (target < 0 || target >= blocks.length) return;
    const nextBlocks = [...blocks];
    const [item] = nextBlocks.splice(idx, 1);
    if (!item) return;
    nextBlocks.splice(target, 0, item);
    applyHtmlChange(serializeBlocks(nextBlocks), { fromBlocks: nextBlocks, recordUndo: true });
  }

  function insertBlockBelow(idx: number, tag: 'p' | 'h2' | 'h3' | 'blockquote') {
    const { kind, label } = classifyTagLabel(tag);
    const defaultText =
      tag === 'h2'
        ? 'Tiêu đề mục mới'
        : tag === 'h3'
          ? 'Tiêu đề phụ mới'
          : tag === 'blockquote'
            ? 'Điểm nhấn quan trọng cho người đọc...'
            : 'Nhập nội dung đoạn văn mới...';
    const inserted: EditorBlock = {
      id: nextBlockId(),
      kind,
      tag,
      label,
      prefixComment: '',
      suffixComment: '',
      html: `<${tag}>${defaultText}</${tag}>`,
      innerHtml: defaultText,
    };
    const nextBlocks = [...blocks];
    nextBlocks.splice(idx + 1, 0, inserted);
    applyHtmlChange(serializeBlocks(nextBlocks), { fromBlocks: nextBlocks, recordUndo: true });
    setSelectedBlockId(inserted.id);
  }

  function deleteBlockAt(idx: number) {
    if (blocks.length <= 1) {
      applyHtmlChange('<p></p>', { recordUndo: true });
      return;
    }
    const nextBlocks = blocks.filter((_, i) => i !== idx);
    applyHtmlChange(serializeBlocks(nextBlocks), { fromBlocks: nextBlocks, recordUndo: true });
    setSelectedBlockId(nextBlocks[Math.max(0, idx - 1)]?.id || null);
  }

  return (
    <div
      data-cau-editor-modal="1"
      className="fixed inset-0 z-[95] flex flex-col overflow-hidden bg-[#060b16]/95 p-2 sm:p-3"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 min-h-0 flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b1220] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-[#0d1526] px-5 py-3.5">
          <div className="min-w-0 space-y-1">
            <h2 className="truncate text-base sm:text-lg font-extrabold text-white">
              {draftTitle || snapshot.title}
            </h2>
            <a
              href={snapshot.postUrl}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-xs text-[#f97316] hover:underline"
            >
              {snapshot.postUrl}
            </a>
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${wpBadge.cls}`}
              >
                {wpBadge.text}
              </span>
              <span className="text-slate-300">
                SEO Core:{' '}
                <strong
                  className={
                    liveSeo.score >= 80
                      ? 'text-[#00e676]'
                      : liveSeo.score >= 55
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }
                >
                  {liveSeo.score}
                </strong>
                /100
              </span>
              <span className="text-slate-400">· {liveSeo.stats.words} từ</span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Đóng trình sửa SEO"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Sub-tabs */}
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-white/10 bg-[#0b1220] px-5 py-2">
          {(
            [
              ['overview', 'Tổng quan'],
              ['content', 'Nội dung'],
              ['seo', 'SEO'],
              ['links', 'Liên kết'],
              ['images', 'Hình ảnh'],
              ['history', 'Lịch sử'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setModalTab(id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                modalTab === id
                  ? 'border border-orange-500/40 bg-[#231410] text-orange-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Main Workspace Split */}
        <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Content Area */}
          <div className="flex min-h-0 flex-col border-b border-white/10 lg:border-b-0 lg:border-r">
            {modalTab === 'content' && (
              <div className="flex flex-1 min-h-0 flex-col">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d1526]/70 px-4 py-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={undoStack.length === 0}
                      onClick={handleUndo}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                    >
                      Undo
                    </button>
                    <button
                      type="button"
                      disabled={redoStack.length === 0}
                      onClick={handleRedo}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
                    >
                      Redo
                    </button>
                    <button
                      type="button"
                      onClick={() => insertBlockBelow(Math.max(0, blocks.length - 1), 'p')}
                      className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#00e676] hover:bg-white/10"
                    >
                      <Plus className="h-3 w-3" /> Thêm đoạn
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">
                      Block editor - giữ HTML / Gutenberg / shortcode
                    </span>
                    <div className="inline-flex rounded-lg border border-white/15 bg-[#080e1a] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setEditorMode('blocks')}
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          editorMode === 'blocks'
                            ? 'bg-emerald-500/20 text-[#00e676]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Block
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('code')}
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          editorMode === 'code'
                            ? 'bg-emerald-500/20 text-[#00e676]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        HTML
                      </button>
                    </div>
                  </div>
                </div>

                {editorMode === 'blocks' ? (
                  <div className="flex-1 min-h-0 space-y-2 overflow-y-auto bg-[#090f1d] p-4 sm:p-5">
                    {blocks.map((block, idx) => (
                      <InlineEditableBlock
                        key={block.id}
                        block={block}
                        selected={selectedBlockId === block.id}
                        onFocusSelect={() => setSelectedBlockId(block.id)}
                        onChangeHtml={(nextHtml, nextInner) =>
                          updateBlockAt(idx, nextHtml, nextInner)
                        }
                        onMoveUp={() => moveBlock(idx, -1)}
                        onMoveDown={() => moveBlock(idx, 1)}
                        onInsertBelow={(tag) => insertBlockBelow(idx, tag)}
                        onDelete={() => deleteBlockAt(idx)}
                        onAiFixBlock={() => void handleAiFix()}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < blocks.length - 1}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-1 min-h-0 flex-col bg-[#070d19] p-4">
                    <textarea
                      aria-label="HTML bài viết Auto Update"
                      value={draftHtml}
                      onChange={(e) => applyHtmlChange(e.target.value, { recordUndo: false })}
                      spellCheck={false}
                      className="flex-1 min-h-0 w-full resize-none rounded-xl border border-white/15 bg-[#050912] p-4 font-mono text-xs text-emerald-200 outline-none focus:border-[#00e676]"
                    />
                  </div>
                )}
              </div>
            )}

            {modalTab === 'overview' && (
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto bg-[#090f1d] p-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    ['Số từ', liveSeo.stats.words],
                    ['H2 / H3', `${liveSeo.stats.h2Count} / ${liveSeo.stats.h3Count}`],
                    ['Liên kết', liveSeo.stats.internalLinks],
                    ['Hình ảnh', liveSeo.stats.images],
                    ['Mật độ KW', `${liveSeo.stats.keywordDensityPct}%`],
                  ].map(([k, v]) => (
                    <div
                      key={String(k)}
                      className="rounded-xl border border-white/10 bg-[#0d1526] p-3 text-center"
                    >
                      <div className="text-[11px] font-bold uppercase text-slate-400">{k}</div>
                      <div className="mt-1 text-lg font-extrabold text-white">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 rounded-xl border border-white/10 bg-[#0d1526] p-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-300">
                    Chi tiết 9 tiêu chí SEO Onpage
                  </h4>
                  {liveSeo.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{chk.label}</div>
                        <div className="text-[11px] text-slate-400">{chk.detail}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          chk.passed
                            ? 'bg-emerald-500/20 text-[#00e676]'
                            : chk.severity === 'critical'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {chk.points}/{chk.maxPoints}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {modalTab === 'seo' && (
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto bg-[#090f1d] p-5 text-xs">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-300">
                      Tiêu đề SEO ({draftTitle.length} ký tự · chuẩn 35–70)
                    </label>
                    <input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white outline-none focus:border-[#00e676]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-300">Từ khóa chính</label>
                    <input
                      value={primaryKeyword}
                      onChange={(e) => setPrimaryKeyword(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white outline-none focus:border-[#00e676]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">Slug URL</label>
                  <input
                    value={draftSlug}
                    onChange={(e) => setDraftSlug(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white outline-none focus:border-[#00e676]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">
                    Meta Description ({draftMeta.length} ký tự · chuẩn 110–165)
                  </label>
                  <textarea
                    rows={3}
                    value={draftMeta}
                    onChange={(e) => setDraftMeta(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-white outline-none focus:border-[#00e676]"
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-300">
                      Skill viết bài
                    </label>
                    <select
                      value={aiSkillId}
                      onChange={(e) => setAiSkillId(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white outline-none focus:border-[#00e676]"
                    >
                      <option value="none">Không dùng Skill (Mặc định)</option>
                      {writingSkills.map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                          {sk.isDefault ? ' (Mặc định)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-300">
                      Trọng tâm AI tối ưu
                    </label>
                    <input
                      value={aiFocus}
                      onChange={(e) => setAiFocus(e.target.value)}
                      className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white outline-none focus:border-[#00e676]"
                    />
                  </div>
                </div>
              </div>
            )}

            {modalTab === 'links' && (
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto bg-[#090f1d] p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white">
                    Liên kết trong bài ({parsedLinks.length}) &amp; Gợi ý Internal Link
                  </h4>
                  <button
                    type="button"
                    disabled={linkBusy}
                    onClick={() => void handleSuggestLinks()}
                    className="rounded-xl bg-[#00e676] px-3.5 py-1.5 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                  >
                    {linkBusy ? 'Đang quét...' : 'Gợi ý Internal Link'}
                  </button>
                </div>
                {linkSuggestions.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                    <div className="font-bold text-[#00e676]">Đề xuất liên kết nội bộ phù hợp:</div>
                    {linkSuggestions.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0b1220] p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white">{item.title}</div>
                          <div className="truncate text-sky-300">{item.url}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleApplyInternalLink(item)}
                          className="rounded-lg bg-[#00e676] px-3 py-1 font-bold text-slate-950"
                        >
                          Chèn link
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-1.5">
                  {parsedLinks.length === 0 ? (
                    <p className="text-slate-400">
                      Chưa phát hiện thẻ liên kết nào trong bài viết.
                    </p>
                  ) : (
                    parsedLinks.map((lnk) => (
                      <div
                        key={`${lnk.idx}-${lnk.href}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0d1526] px-3 py-2"
                      >
                        <span className="truncate font-semibold text-white">{lnk.text}</span>
                        <span className="max-w-[55%] truncate text-sky-400">{lnk.href}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {modalTab === 'images' && (
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto bg-[#090f1d] p-5 text-xs">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={imgQuery}
                    onChange={(e) => setImgQuery(e.target.value)}
                    placeholder="Từ khóa tìm ảnh..."
                    className="min-w-[200px] flex-1 rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    disabled={imgBusy}
                    onClick={() => void handleSearchImages()}
                    className="rounded-xl bg-[#00e676] px-4 py-2 font-extrabold text-slate-950"
                  >
                    {imgBusy ? 'Đang tìm...' : 'Tìm ảnh'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={customImgUrl}
                    onChange={(e) => setCustomImgUrl(e.target.value)}
                    placeholder="Hoặc dán URL ảnh https://..."
                    className="min-w-[200px] flex-1 rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleInsertImage(customImgUrl, primaryKeyword);
                      setCustomImgUrl('');
                    }}
                    className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 font-bold text-white hover:bg-white/15"
                  >
                    Chèn URL ảnh
                  </button>
                </div>
                {imgResults.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                    {imgResults.map((img, i) => (
                      <div
                        key={`${img.url}-${i}`}
                        className="space-y-2 rounded-xl border border-white/10 bg-[#0d1526] p-2"
                      >
                        <img
                          src={img.url}
                          alt={img.title || primaryKeyword}
                          className="h-28 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleInsertImage(img.url, img.title || primaryKeyword)}
                          className="w-full rounded-lg bg-[#00e676] py-1 font-bold text-slate-950"
                        >
                          Chèn vào bài
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  <h4 className="font-bold text-white">
                    Ảnh hiện có trong bài ({parsedImages.length})
                  </h4>
                  {parsedImages.length === 0 ? (
                    <p className="text-slate-400">Bài viết hiện chưa có ảnh minh họa.</p>
                  ) : (
                    parsedImages.map((img) => (
                      <div
                        key={`${img.idx}-${img.src}`}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d1526] p-2.5"
                      >
                        <img
                          src={img.src}
                          alt={img.alt}
                          className="h-12 w-16 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-white">
                            Alt: {img.alt || '(chưa có alt)'}
                          </div>
                          <div className="truncate text-slate-400">{img.src}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {modalTab === 'history' && (
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto bg-[#090f1d] p-5 text-xs">
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#0d1526] p-4">
                    <div className="mb-2 font-bold text-slate-300">
                      Bản gốc Backup (SEO {snapshot.seoScoreBefore ?? '—'}/100)
                    </div>
                    <div
                      className="prose prose-invert prose-sm max-h-[420px] max-w-none overflow-y-auto rounded-lg border border-white/10 bg-[#070d19] p-3"
                      dangerouslySetInnerHTML={{ __html: snapshot.originalHtml }}
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-4">
                    <div className="mb-2 font-bold text-[#00e676]">
                      Bản đang chỉnh sửa (SEO {liveSeo.score}/100)
                    </div>
                    <div
                      className="prose prose-invert prose-sm max-h-[420px] max-w-none overflow-y-auto rounded-lg border border-white/10 bg-[#070d19] p-3"
                      dangerouslySetInnerHTML={{ __html: draftHtml }}
                    />
                  </div>
                </div>
                {allHistory.length > 0 && onSelectSnapshot && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-[#0d1526] p-4">
                    <div className="font-bold text-white">Các bản snapshot trước đó</div>
                    {allHistory.slice(0, 10).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#070d19] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-white">{item.title}</div>
                          <div className="text-[11px] text-slate-400">
                            SEO {item.seoScoreBefore ?? '—'} → {item.seoScoreAfter ?? '—'} ·{' '}
                            {item.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectSnapshot(item)}
                          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 font-semibold text-slate-200 hover:bg-white/15"
                        >
                          Mở bản này
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right SEO Assistant Sidebar */}
          <aside className="flex min-h-0 flex-col overflow-y-auto bg-[#0b1220] p-4">
            <h3 className="text-sm font-extrabold text-white">SEO Assistant</h3>

            <div className="mt-3 rounded-xl border border-emerald-500/30 bg-[#0d261f] px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">SEO Score</span>
              <span className="text-xl font-extrabold text-[#00e676]">
                {liveSeo.score}
                <span className="text-sm font-bold text-slate-300">/100</span>
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-bold">
              <span className="text-[#00e676]">Đạt: {passedCount}</span>
              <span className="text-amber-300">Cảnh báo: {warningCount}</span>
              <span className="text-rose-400">Chưa đạt: {criticalCount}</span>
            </div>

            <div className="mt-4">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                LỖI THEO MỨC ĐỘ
              </div>

              <div className="mt-2 space-y-2">
                {assistantIssues.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    Tất cả tiêu chí SEO chính đều đạt chuẩn!
                  </div>
                ) : (
                  assistantIssues.map((issue) => {
                    const checked = selectedIssueIds.includes(issue.id);
                    return (
                      <div
                        key={issue.id}
                        onClick={() =>
                          setSelectedIssueIds((prev) =>
                            prev.includes(issue.id)
                              ? prev.filter((x) => x !== issue.id)
                              : [...prev, issue.id],
                          )
                        }
                        className={`cursor-pointer rounded-xl border p-2.5 transition ${
                          checked
                            ? 'border-sky-400/60 bg-sky-950/35'
                            : 'border-white/10 bg-[#0f172a] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-bold ${
                                issue.severity === 'critical' ? 'text-rose-300' : 'text-amber-300'
                              }`}
                            >
                              {issue.label}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-400">{issue.detail}</div>
                          </div>
                          <button
                            type="button"
                            disabled={aiBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAiFix([issue.id]);
                            }}
                            className="shrink-0 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50"
                          >
                            {aiBusy ? '...' : 'Sửa bằng AI'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setModalTab('overview');
                  setStatusMsg({
                    type: 'info',
                    text: `Đã phân tích lại SEO: ${liveSeo.score}/100 (Đạt ${passedCount}, Cảnh báo ${warningCount}, Chưa đạt ${criticalCount}).`,
                  });
                }}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2 text-xs font-bold text-white hover:bg-white/10"
              >
                Phân tích SEO
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleAiFix()}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50"
              >
                {aiBusy ? 'AI đang tối ưu...' : 'Tối ưu mục đã chọn'}
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-[#080e1a]">
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                className="flex w-full items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                {advancedOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                Nâng cao
              </button>
              {advancedOpen && (
                <div className="space-y-2.5 border-t border-white/10 p-3 text-xs">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">Từ khóa chính</label>
                    <input
                      value={primaryKeyword}
                      onChange={(e) => setPrimaryKeyword(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0b1220] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">AI Provider</label>
                    <select
                      value={llmProvider}
                      onChange={(e) => setLlmProvider(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0b1220] px-2.5 py-1.5 text-white"
                    >
                      <option value="auto">Tự động</option>
                      <option value="openai">OpenAI GPT</option>
                      <option value="google_gemini">Google Gemini</option>
                      <option value="anthropic">Claude</option>
                      <option value="deepseek">DeepSeek</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">Skill viết bài</label>
                    <select
                      value={aiSkillId}
                      onChange={(e) => setAiSkillId(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0b1220] px-2.5 py-1.5 text-white"
                    >
                      <option value="none">Không dùng Skill</option>
                      {writingSkills.map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Trọng tâm tối ưu
                    </label>
                    <textarea
                      rows={2}
                      value={aiFocus}
                      onChange={(e) => setAiFocus(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0b1220] p-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Sticky Bottom Footer Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0d1526] px-5 py-3">
          <div className="min-w-0 flex-1 text-xs">
            {statusMsg && (
              <span
                className={
                  statusMsg.type === 'ok'
                    ? 'text-[#00e676] font-medium'
                    : statusMsg.type === 'err'
                      ? 'text-rose-300 font-medium'
                      : 'text-sky-300 font-medium'
                }
              >
                {statusMsg.text}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRevertOriginal}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              Hoàn tác
            </button>
            <button
              type="button"
              onClick={() => setModalTab('history')}
              className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
            >
              Xem thay đổi
            </button>
            <button
              type="button"
              disabled={saveBusy}
              onClick={() => void handleSaveSnapshotDraft()}
              className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
            >
              {saveBusy ? 'Đang lưu...' : 'Lưu nháp'}
            </button>
            <button
              type="button"
              disabled={pubBusy}
              onClick={() => void handleUpdateWordPress('publish')}
              className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
            >
              {pubBusy ? 'Đang cập nhật...' : 'Cập nhật WordPress'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
