'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, getContentSeoApiBaseUrl, getToken } from '@/lib/content-seo-api';
import { normalizeSiteHostClient, resolveConnectedSiteId } from './seo-score-local';
import type {
  ConnectedSiteItem,
  KnowledgeConfigState,
  KnowledgeMode,
  KnowledgeOptionsResponse,
  WritingSkillSummary,
} from './types';

export type BulkRowItem = {
  id: string;
  title: string;
  slug: string | null;
  primaryKeyword: string;
  secondaryKeywords: string | null;
  metaDescription: string | null;
  outlineContent: string | null;
  targetWebsite: string | null;
  brandName: string | null;
  targetWordCount: number;
  actualWordCount: number;
  seoScore: number | null;
  llmProvider: string;
  status: string;
  featuredImageUrl: string | null;
  hasImage: boolean;
  wpPostId: number | null;
  wpPostUrl: string | null;
  schedule: { id: string; scheduledAt: string; status: string } | null;
  updatedAt: string;
};

export type BulkBoardResponse = {
  stats: {
    total: number;
    ready: number;
    missingImage: number;
    scheduled: number;
    published: number;
    error: number;
  };
  items: BulkRowItem[];
};

export function BulkWriterPanel({
  sites,
  onOpenInSingleEditor,
  bulkWriting,
  bulkProgress,
  bulkMessage,
  selectedIds,
  setSelectedIds,
  targetWebsite,
  setTargetWebsite,
  brandName,
  setBrandName,
  knowledgeConfig,
  onChangeKnowledgeConfig,
  writingSkills = [],
  writingSkillId = 'none',
  onChangeWritingSkillId,
  onOpenSkillsTab,
  onStartBulkWrite,
  onBoardLoaded,
  refreshSignal,
}: {
  sites: ConnectedSiteItem[];
  onOpenInSingleEditor: (projectId: string) => void;
  bulkWriting: boolean;
  bulkProgress: number;
  bulkMessage: string;
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  targetWebsite: string;
  setTargetWebsite: (v: string) => void;
  brandName: string;
  setBrandName: (v: string) => void;
  knowledgeConfig?: KnowledgeConfigState;
  onChangeKnowledgeConfig?: (patch: Partial<KnowledgeConfigState>) => void;
  writingSkills?: WritingSkillSummary[];
  writingSkillId?: string;
  onChangeWritingSkillId?: (skillId: string) => void;
  onOpenSkillsTab?: () => void;
  onStartBulkWrite: (ids: string[]) => void;
  onBoardLoaded?: () => void;
  refreshSignal: number;
}) {
  const [board, setBoard] = useState<BulkBoardResponse>({
    stats: { total: 0, ready: 0, missingImage: 0, scheduled: 0, published: 0, error: 0 },
    items: [],
  });
  const [kbOptions, setKbOptions] = useState<KnowledgeOptionsResponse>({
    seoKnowledgeBases: [],
    ragKnowledgeBases: [],
    topicalMaps: [],
  });
  useEffect(() => {
    api<KnowledgeOptionsResponse>('/content-ai/knowledge/options')
      .then((res) => {
        setKbOptions({
          seoKnowledgeBases: Array.isArray(res?.seoKnowledgeBases) ? res.seoKnowledgeBases : [],
          ragKnowledgeBases: Array.isArray(res?.ragKnowledgeBases) ? res.ragKnowledgeBases : [],
          topicalMaps: Array.isArray(res?.topicalMaps) ? res.topicalMaps : [],
        });
      })
      .catch(() => undefined);
  }, []);
  const [importMode, setImportMode] = useState<'normal' | 'clustered'>('normal');
  const [customWebsiteMode, setCustomWebsiteMode] = useState(false);
  const [keywordsInput, setKeywordsInput] = useState('');
  const [secondaryText, setSecondaryText] = useState('');
  const [requireImage, setRequireImage] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Modals
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteMode, setDeleteMode] = useState<'selected' | 'all' | 'brand'>('selected');

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [pubSiteId, setPubSiteId] = useState(sites[0]?.id || '');
  const [pubCatId, setPubCatId] = useState('');
  const [pubPostStatus, setPubPostStatus] = useState<'publish' | 'draft'>('publish');
  const [pubTargetIds, setPubTargetIds] = useState<string[] | null>(null);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [schedSiteId, setSchedSiteId] = useState(sites[0]?.id || '');
  const [schedCatId, setSchedCatId] = useState('');

  useEffect(() => {
    setPubSiteId((prev) => resolveConnectedSiteId(sites, targetWebsite, prev));
    setSchedSiteId((prev) => resolveConnectedSiteId(sites, targetWebsite, prev));
  }, [sites, targetWebsite]);
  const [schedStartAt, setSchedStartAt] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [schedMode, setSchedMode] = useState<'stagger' | 'same'>('stagger');
  const [schedInterval, setSchedInterval] = useState(60);

  const [configRow, setConfigRow] = useState<BulkRowItem | null>(null);
  const [cfgTitle, setCfgTitle] = useState('');
  const [cfgSecKw, setCfgSecKw] = useState('');
  const [cfgMeta, setCfgMeta] = useState('');
  const [cfgOutline, setCfgOutline] = useState('');
  const [cfgWc, setCfgWc] = useState(1000);
  const [cfgLlm, setCfgLlm] = useState('auto');

  const loadBoard = useCallback(async () => {
    try {
      const res = await api<BulkBoardResponse>('/content-ai/bulk/board');
      setBoard(res);
      onBoardLoaded?.();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Không tải được danh sách viết hàng loạt');
    }
  }, [onBoardLoaded]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard, refreshSignal]);

  useEffect(() => {
    if (!pubSiteId && sites[0]?.id) setPubSiteId(sites[0].id);
    if (!schedSiteId && sites[0]?.id) setSchedSiteId(sites[0].id);
  }, [sites, pubSiteId, schedSiteId]);

  const allChecked = board.items.length > 0 && board.items.every((r) => selectedIds.includes(r.id));

  function toggleAll() {
    if (allChecked) setSelectedIds([]);
    else setSelectedIds(board.items.map((r) => r.id));
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function addKeywords(raw: string) {
    if (!raw.trim()) {
      setErrMsg('Nhập ít nhất 1 từ khóa.');
      return;
    }
    setErrMsg(null);
    setBusyMsg('Đang thêm từ khóa...');
    try {
      const res = await api<{ added: number }>('/content-ai/bulk/add-keywords', {
        method: 'POST',
        body: JSON.stringify({
          keywordsText: raw.trim(),
          importMode,
          targetWebsite: targetWebsite.trim() || undefined,
          brandName: brandName.trim() || undefined,
        }),
      });
      setKeywordsInput('');
      setSecondaryText('');
      setBusyMsg(`Đã thêm ${res.added} từ khóa vào bảng.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi thêm từ khóa');
      setBusyMsg(null);
    }
  }

  async function handleFileUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setErrMsg('Vui lòng chọn file .xlsx, .txt hoặc .csv trước.');
      return;
    }
    setErrMsg(null);
    setBusyMsg('Đang đọc file từ khóa...');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('importMode', importMode);
      if (targetWebsite.trim()) fd.append('targetWebsite', targetWebsite.trim());
      if (brandName.trim()) fd.append('brandName', brandName.trim());

      const token = getToken();
      const res = await fetch(`${getContentSeoApiBaseUrl()}/content-ai/bulk/import-file`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Import thất bại (${res.status})`);
      if (fileRef.current) fileRef.current.value = '';
      setBusyMsg(`Đã import ${data.added} từ khóa từ file ${file.name}.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi import file');
      setBusyMsg(null);
    }
  }

  async function handleFetchImages(allReady: boolean) {
    const ids = allReady ? undefined : selectedIds;
    if (!allReady && (!ids || ids.length === 0)) {
      setErrMsg('Hãy tích chọn ít nhất 1 bài viết trước khi lấy ảnh.');
      return;
    }
    setErrMsg(null);
    setBusyMsg('Đang tìm & chèn ảnh minh họa...');
    try {
      const res = await api<{ updated: number; checked: number }>('/content-ai/bulk/fetch-images', {
        method: 'POST',
        body: JSON.stringify(allReady ? { allReady: true } : { projectIds: ids }),
      });
      setBusyMsg(`Đã tự chèn ảnh cho ${res.updated}/${res.checked} bài viết.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi lấy ảnh tự động');
      setBusyMsg(null);
    }
  }

  async function handleConfirmDelete() {
    setErrMsg(null);
    try {
      const res = await api<{ deleted: number }>('/content-ai/bulk/delete', {
        method: 'POST',
        body: JSON.stringify({
          mode: deleteMode,
          projectIds: selectedIds,
          brandName: brandName.trim() || undefined,
        }),
      });
      setDeleteModalOpen(false);
      setSelectedIds([]);
      setBusyMsg(`Đã xóa ${res.deleted} từ khóa.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi xóa từ khóa');
    }
  }

  async function handleConfirmBulkPublish() {
    const siteId = pubSiteId || sites[0]?.id;
    if (!siteId) {
      setErrMsg('Chưa có website WordPress. Hãy thêm ở Cài đặt → Xuất bản.');
      return;
    }
    setPublishModalOpen(false);
    setBusyMsg('Đang xuất bản hàng loạt lên WordPress...');
    setErrMsg(null);
    try {
      const res = await api<{ total: number; succeeded: number; failed: number }>(
        '/content-ai/bulk/publish',
        {
          method: 'POST',
          body: JSON.stringify({
            projectIds: pubTargetIds ?? undefined,
            siteId,
            categoryId: pubCatId || undefined,
            postStatus: pubPostStatus,
            requireImage,
          }),
        },
      );
      setBusyMsg(
        `Hoàn tất xuất bản: ${res.succeeded}/${res.total} bài thành công${
          res.failed > 0 ? `, ${res.failed} bài lỗi/thiếu điều kiện` : ''
        }.`,
      );
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Xuất bản thất bại');
      setBusyMsg(null);
    }
  }

  async function handleConfirmSchedule() {
    const ids =
      selectedIds.length > 0
        ? selectedIds
        : board.items.filter((i) => i.actualWordCount > 50).map((i) => i.id);
    if (ids.length === 0) {
      setErrMsg('Chưa có bài đã viết để đặt lịch.');
      return;
    }
    const siteId = schedSiteId || sites[0]?.id;
    if (!siteId) {
      setErrMsg('Chưa có website WordPress để đặt lịch.');
      return;
    }
    setScheduleModalOpen(false);
    setBusyMsg('Đang lưu lịch đăng...');
    try {
      const res = await api<{ scheduled: number }>('/content-ai/bulk/schedule', {
        method: 'POST',
        body: JSON.stringify({
          projectIds: ids,
          siteId,
          categoryId: schedCatId || undefined,
          postStatus: 'publish',
          startAt: new Date(schedStartAt).toISOString(),
          mode: schedMode,
          intervalMinutes: schedInterval,
        }),
      });
      setBusyMsg(`Đã đặt lịch đăng ${res.scheduled} bài.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Đặt lịch thất bại');
      setBusyMsg(null);
    }
  }

  async function handleCancelSchedules() {
    if (selectedIds.length === 0) {
      setErrMsg('Tích chọn các bài cần hủy lịch.');
      return;
    }
    setErrMsg(null);
    setBusyMsg('Đang hủy lịch đăng...');
    try {
      const res = await api<{ cancelled: number }>('/content-ai/bulk/cancel-schedule', {
        method: 'POST',
        body: JSON.stringify({ projectIds: selectedIds }),
      });
      setBusyMsg(`Đã hủy ${res.cancelled} lịch đăng.`);
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Hủy lịch đăng thất bại');
      setBusyMsg(null);
    }
  }

  async function saveRowConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!configRow) return;
    setErrMsg(null);
    try {
      await api('/content-ai/projects', {
        method: 'POST',
        body: JSON.stringify({
          id: configRow.id,
          primaryKeyword: configRow.primaryKeyword,
          title: cfgTitle.trim() || configRow.primaryKeyword,
          secondaryKeywords: cfgSecKw.trim() || undefined,
          metaDescription: cfgMeta.trim() || undefined,
          outlineContent: cfgOutline || undefined,
          targetWordCount: cfgWc,
          llmProvider: cfgLlm,
          mode: 'bulk',
        }),
      });
      setConfigRow(null);
      setBusyMsg('Đã lưu cấu hình bài viết.');
      await loadBoard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Không thể lưu cấu hình bài viết');
    }
  }

  const pubCategories = sites.find((s) => s.id === pubSiteId)?.categoriesJson || [];
  const schedCategories = sites.find((s) => s.id === schedSiteId)?.categoriesJson || [];

  return (
    <div className="space-y-4">
      {/* Publish Center */}
      <section className="rounded-2xl border border-emerald-500/25 bg-[#072227]/90 p-5 shadow-lg">
        <div className="mb-3">
          <h3 className="text-base font-extrabold text-white">Publish Center</h3>
          <p className="text-xs text-slate-300">
            Tổng quan đăng bài WordPress — trạng thái đồng bộ từ server.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['Tổng số bài', board.stats.total, false],
            ['Sẵn sàng đăng', board.stats.ready, false],
            ['Thiếu ảnh', board.stats.missingImage, false],
            ['Đã đặt lịch', board.stats.scheduled, false],
            ['Đã đăng', board.stats.published, false],
            ['Lỗi', board.stats.error, true],
          ].map(([label, val, isErr]) => (
            <div
              key={String(label)}
              className="rounded-xl border border-white/15 bg-white p-3 text-slate-900 shadow-sm"
            >
              <div className="text-[11px] font-semibold text-slate-500">{label}</div>
              <div
                className={`mt-1 text-xl font-extrabold ${
                  isErr ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (selectedIds.length === 0) {
                setErrMsg('Hãy tích chọn bài viết cần đăng.');
                return;
              }
              setPubTargetIds(selectedIds);
              setPublishModalOpen(true);
            }}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            Đăng bài đã chọn
          </button>
          <button
            type="button"
            onClick={() => setScheduleModalOpen(true)}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            Đặt lịch bài đã chọn
          </button>
          <button
            type="button"
            onClick={() => {
              setPubTargetIds(null);
              setPublishModalOpen(true);
            }}
            className="rounded-xl bg-[#00e676] px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
          >
            Đăng tất cả
          </button>
          <button
            type="button"
            onClick={() => void handleCancelSchedules()}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            Hủy lịch đã chọn
          </button>
          <label className="ml-1 inline-flex items-center gap-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={requireImage}
              onChange={(e) => setRequireImage(e.target.checked)}
              className="h-4 w-4 accent-[#00e676]"
            />
            Bắt buộc có ảnh trước khi đăng
          </label>
        </div>
      </section>

      {busyMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-2.5 text-xs text-emerald-200">
          {busyMsg}
        </div>
      )}
      {errMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 text-xs text-rose-200">
          {errMsg}
        </div>
      )}
      {bulkWriting && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 p-3">
          <div className="mb-1 flex justify-between text-xs text-emerald-200">
            <span>{bulkMessage || 'Đang viết hàng loạt...'}</span>
            <strong>{bulkProgress}%</strong>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#00e676] transition-all"
              style={{ width: `${bulkProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Step 1: Import Mode Radio Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {[
          ['normal', 'Import danh sách từ khóa thường', 'Mỗi dòng / mỗi keyword = 1 bài viết'],
          [
            'clustered',
            'Import file từ khóa đã gom nhóm',
            'Mỗi cluster = 1 bài · từ khóa phụ vào cấu hình',
          ],
        ].map(([val, title, desc]) => {
          const active = importMode === val;
          return (
            <label
              key={val}
              onClick={() => setImportMode(val as 'normal' | 'clustered')}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                active
                  ? 'border-[#00e676]/70 bg-emerald-950/40'
                  : 'border-white/10 bg-[#0d1526]/95 hover:border-white/25'
              }`}
            >
              <input
                type="radio"
                name="bulkImportMode"
                checked={active}
                onChange={() => setImportMode(val as 'normal' | 'clustered')}
                className="mt-1 accent-[#00e676]"
              />
              <div>
                <div className="text-sm font-bold text-white">{title}</div>
                <div className="mt-0.5 text-xs text-slate-400">{desc}</div>
              </div>
            </label>
          );
        })}
      </div>

      {/* Upload file từ khóa */}
      <div
        id="bulkImportSection"
        className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-3"
      >
        <div>
          <h3 className="text-sm font-extrabold text-white">Upload file từ khóa</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Hỗ trợ <code>.xlsx</code>, <code>.txt</code>, <code>.csv</code> — tự điền keyword,
            title, meta, outline, loại content, số từ, URL đối thủ.
          </p>
        </div>
        <div className="rounded-xl border border-white/15 bg-[#080e1a] p-2.5">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.txt,.csv"
            data-theme-preserve
            className="block w-full rounded-lg bg-[#080e1a] text-xs text-slate-200 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-black hover:file:bg-slate-200 [&::file-selector-button]:!text-black [&::file-selector-button]:[-webkit-text-fill-color:#000000]"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleFileUpload()}
          className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
        >
          Tải file vào danh sách
        </button>
      </div>

      {/* Manual Keywords Textarea + Thêm */}
      <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          <textarea
            rows={4}
            value={keywordsInput}
            onChange={(e) => setKeywordsInput(e.target.value)}
            placeholder={`Mỗi dòng một từ khóa, hoặc phân tách bằng dấu phẩy / chấm phẩy.\nVí dụ:\nsửa máy tính quận 9\ncài win tại nhà`}
            className="min-w-0 flex-1 rounded-xl border border-white/20 bg-[#080e1a] p-3 font-mono text-xs text-white outline-none focus:border-[#00e676]"
          />
          <button
            type="button"
            onClick={() => void addKeywords(keywordsInput)}
            className="shrink-0 rounded-xl bg-[#00e676] px-6 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
          >
            Thêm
          </button>
        </div>

        <p className="text-xs text-slate-400">
          {board.items.length === 0
            ? 'Chưa có từ khóa trong danh sách.'
            : `Đang có ${board.items.length} từ khóa trong danh sách (${selectedIds.length} đã chọn).`}
        </p>

        <details className="text-xs text-slate-300">
          <summary className="cursor-pointer font-semibold hover:text-white">
            Dán text / import file phụ (tùy chọn)
          </summary>
          <div className="mt-2 space-y-2">
            <p className="text-[11px] text-slate-400">
              Định dạng từng dòng: <code>keyword | title | meta description | outline</code>
            </p>
            <textarea
              rows={3}
              value={secondaryText}
              onChange={(e) => setSecondaryText(e.target.value)}
              placeholder="dịch vụ seo | Bảng giá SEO 2026 | Mô tả chuẩn SEO..."
              className="w-full rounded-xl border border-white/15 bg-[#080e1a] p-2.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => void addKeywords(secondaryText)}
              className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
            >
              Import vào danh sách
            </button>
          </div>
        </details>
      </div>

      {/* Step 2: Setup Target website & Tên thương hiệu */}
      <div
        id="bulkPanelSetup"
        className="grid gap-3 rounded-2xl border border-white/10 bg-[#0d1526]/95 p-4 md:grid-cols-2"
      >
        {(() => {
          const matchedSite = sites.find(
            (s) => s.siteUrlNorm === normalizeSiteHostClient(targetWebsite),
          );
          const showCustomInput =
            sites.length === 0 ||
            customWebsiteMode ||
            (Boolean(targetWebsite.trim()) && !matchedSite);
          return (
            <div>
              <div className="mb-1.5 flex min-h-[24px] items-center justify-between gap-2">
                <label htmlFor="bulkTargetWebsite" className="text-xs font-semibold text-slate-300">
                  Target website{' '}
                  <span className="font-normal text-slate-400">
                    (đồng bộ Cài đặt · {sites.length} site)
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  {sites.length > 0 && showCustomInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomWebsiteMode(false);
                        if (!matchedSite && sites[0]) {
                          setTargetWebsite(sites[0].siteUrl);
                        }
                      }}
                      className="text-[11px] font-semibold text-emerald-300 hover:underline"
                    >
                      Chọn site
                    </button>
                  )}
                  <Link
                    href="/settings?tab=websites#publishing"
                    className="text-[11px] font-semibold text-sky-300 hover:underline"
                  >
                    Cài đặt site →
                  </Link>
                </div>
              </div>
              {!showCustomInput ? (
                <select
                  id="bulkTargetWebsite"
                  aria-label="Chọn website đã kết nối"
                  value={matchedSite?.siteUrl || ''}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setCustomWebsiteMode(true);
                      return;
                    }
                    setCustomWebsiteMode(false);
                    setTargetWebsite(e.target.value);
                  }}
                  className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                >
                  <option value="">— Chọn site đã kết nối tại Cài đặt —</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.siteUrl}>
                      {s.name} ({s.siteUrlNorm})
                    </option>
                  ))}
                  <option value="__custom__">+ Nhập URL website khác...</option>
                </select>
              ) : (
                <>
                  <input
                    id="bulkTargetWebsite"
                    list="bulkTargetSiteDatalist"
                    value={targetWebsite}
                    onChange={(e) => setTargetWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <datalist id="bulkTargetSiteDatalist">
                    {sites.map((s) => (
                      <option key={s.id} value={s.siteUrl} />
                    ))}
                  </datalist>
                </>
              )}
            </div>
          );
        })()}
        <div>
          <div className="mb-1.5 flex min-h-[24px] items-center">
            <label htmlFor="bulkBrandName" className="text-xs font-semibold text-slate-300">
              Tên thương hiệu
            </label>
          </div>
          <input
            id="bulkBrandName"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="VD: Công ty / thương hiệu"
            className="h-[42px] w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
          />
        </div>
        {knowledgeConfig && onChangeKnowledgeConfig && (
          <div className="md:col-span-2 grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="bulkKnowledgeMode"
                className="mb-1 block text-xs font-semibold text-slate-300"
              >
                Nguồn tri thức (KB / RAG)
              </label>
              <select
                id="bulkKnowledgeMode"
                value={knowledgeConfig.knowledgeMode}
                onChange={(e) =>
                  onChangeKnowledgeConfig({ knowledgeMode: e.target.value as KnowledgeMode })
                }
                className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none focus:border-[#00e676]"
              >
                <option value="all">Kết hợp SEO KB + RAG KB</option>
                <option value="seo_kb">Chỉ SEO Knowledge Base</option>
                <option value="rag_kb">Chỉ RAG Knowledge Base</option>
                <option value="none">Không dùng KB</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="bulkSeoKb"
                className="mb-1 block text-xs font-semibold text-slate-300"
              >
                SEO Knowledge Base
              </label>
              <select
                id="bulkSeoKb"
                value={knowledgeConfig.seoKbId}
                onChange={(e) => onChangeKnowledgeConfig({ seoKbId: e.target.value })}
                disabled={
                  knowledgeConfig.knowledgeMode === 'rag_kb' ||
                  knowledgeConfig.knowledgeMode === 'none'
                }
                className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none disabled:opacity-50 focus:border-[#00e676]"
              >
                <option value="">Tự động (KB mặc định)</option>
                {kbOptions.seoKnowledgeBases.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name} ({kb.documentCount} tài liệu)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="bulkRagKb"
                className="mb-1 block text-xs font-semibold text-slate-300"
              >
                RAG Knowledge Base
              </label>
              <select
                id="bulkRagKb"
                value={knowledgeConfig.ragKbId}
                onChange={(e) => onChangeKnowledgeConfig({ ragKbId: e.target.value })}
                disabled={
                  knowledgeConfig.knowledgeMode === 'seo_kb' ||
                  knowledgeConfig.knowledgeMode === 'none'
                }
                className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none disabled:opacity-50 focus:border-[#00e676]"
              >
                <option value="">Tự động (RAG mặc định)</option>
                {kbOptions.ragKnowledgeBases.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name} ({kb.documentCount} doc / {kb.sourceCount} nguồn)
                  </option>
                ))}
              </select>
            </div>
            {onChangeWritingSkillId && (
              <div>
                <div className="mb-1 flex items-center justify-between gap-1">
                  <label
                    htmlFor="bulkWritingSkill"
                    className="text-xs font-semibold text-slate-300"
                  >
                    Skill viết bài
                  </label>
                  {onOpenSkillsTab && (
                    <button
                      type="button"
                      onClick={onOpenSkillsTab}
                      className="text-[11px] font-semibold text-[#00e676] hover:underline"
                    >
                      Quản lý →
                    </button>
                  )}
                </div>
                <select
                  id="bulkWritingSkill"
                  value={writingSkillId}
                  onChange={(e) => onChangeWritingSkillId(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none focus:border-[#00e676]"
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
            )}
          </div>
        )}
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onStartBulkWrite(selectedIds)}
          disabled={bulkWriting}
          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-50"
        >
          Viết bài đã chọn
        </button>
        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          Xóa từ khóa
        </button>
        <button
          type="button"
          onClick={() => void handleFetchImages(false)}
          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          Tự lấy ảnh (đã chọn)
        </button>
        <button
          type="button"
          onClick={() => void handleFetchImages(true)}
          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          Tự lấy ảnh (tất cả)
        </button>
        <button
          type="button"
          onClick={() => setScheduleModalOpen(true)}
          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          Đặt lịch
        </button>
        <button
          type="button"
          onClick={() => {
            setPubTargetIds(null);
            setPublishModalOpen(true);
          }}
          className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
        >
          Đăng tất cả
        </button>
      </div>

      {/* Bulk Keywords Table — Green header matching Screenshot 2 */}
      <div
        id="caBulkStatusWrap"
        className="overflow-x-auto rounded-2xl border border-white/15 bg-white shadow-lg"
      >
        <table className="w-full min-w-[820px] border-collapse text-left text-xs text-slate-800">
          <thead>
            <tr className="bg-[#4b9445] text-[11px] font-extrabold uppercase text-white">
              <th className="w-10 px-3 py-3 text-center">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="Chọn tất cả từ khóa"
                  className="h-4 w-4 accent-[#00e676]"
                />
              </th>
              <th className="px-3 py-3">KEYWORD</th>
              <th className="px-3 py-3">TARGET WC</th>
              <th className="px-3 py-3">ACTUAL WC</th>
              <th className="px-3 py-3">SEO</th>
              <th className="px-3 py-3">LLM</th>
              <th className="px-3 py-3">PUBLISH</th>
              <th className="px-3 py-3">BADGE</th>
              <th className="px-3 py-3 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {board.items.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                  Chưa có từ khóa — thêm ở bước Import.
                </td>
              </tr>
            ) : (
              board.items.map((row) => {
                const checked = selectedIds.includes(row.id);
                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRow(row.id)}
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">{row.primaryKeyword}</div>
                      {row.title && row.title !== row.primaryKeyword && (
                        <div className="max-w-[220px] truncate text-[11px] text-slate-500">
                          {row.title}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold">{row.targetWordCount}</td>
                    <td className="px-3 py-2.5 font-semibold">{row.actualWordCount || 0}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          (row.seoScore ?? 0) >= 75
                            ? 'bg-emerald-100 text-emerald-700'
                            : row.seoScore
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {row.seoScore ?? '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{row.llmProvider}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          row.status === 'published'
                            ? 'bg-emerald-100 text-emerald-700'
                            : row.status === 'scheduled'
                              ? 'bg-sky-100 text-sky-700'
                              : row.status === 'ready'
                                ? 'bg-teal-100 text-teal-700'
                                : row.status === 'writing'
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : row.status === 'error'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.status}
                      </span>
                      {row.wpPostUrl && (
                        <a
                          href={row.wpPostUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-1 text-[10px] text-sky-600 underline"
                        >
                          Xem
                        </a>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {row.hasImage ? (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            Có ảnh
                          </span>
                        ) : (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            Thiếu ảnh
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfigRow(row);
                            setCfgTitle(row.title);
                            setCfgSecKw(row.secondaryKeywords || '');
                            setCfgMeta(row.metaDescription || '');
                            setCfgOutline(row.outlineContent || '');
                            setCfgWc(row.targetWordCount || 1000);
                            setCfgLlm(row.llmProvider || 'auto');
                          }}
                          className="rounded border border-slate-300 px-2 py-1 text-[11px] font-semibold hover:bg-slate-100"
                        >
                          Cấu hình
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInSingleEditor(row.id)}
                          className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          Sửa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Keywords Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-[94] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setDeleteModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-white">Xóa từ khóa</h3>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ['selected', 'Xóa từ khóa đã chọn', `${selectedIds.length} từ khóa đang được tích`],
                ['all', 'Xóa tất cả', `Toàn bộ ${board.items.length} từ khóa trong bảng`],
                [
                  'brand',
                  'Xóa từ khóa thương hiệu',
                  `Khớp với thương hiệu "${brandName || '...'}"`,
                ],
              ].map(([m, title, desc]) => (
                <label
                  key={m}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <input
                    type="radio"
                    checked={deleteMode === m}
                    onChange={() => setDeleteMode(m as 'selected' | 'all' | 'brand')}
                    className="mt-0.5 accent-[#00e676]"
                  />
                  <div>
                    <div className="font-bold text-white">{title}</div>
                    <div className="text-slate-400">{desc}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Publish Confirm Modal */}
      {publishModalOpen && (
        <div
          className="fixed inset-0 z-[94] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPublishModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-white">Xác nhận đăng bài hàng loạt</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Website xuất bản</label>
                <select
                  value={pubSiteId}
                  onChange={(e) => setPubSiteId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                >
                  <option value="">-- Chọn website --</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.siteUrlNorm}) [{(s.platform || 'wordpress').toUpperCase()}]
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Danh mục / Blog ID
                </label>
                <select
                  value={pubCatId}
                  onChange={(e) => setPubCatId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                >
                  <option value="">-- Mặc định --</option>
                  {pubCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Trạng thái</label>
                <select
                  value={pubPostStatus}
                  onChange={(e) => setPubPostStatus(e.target.value as 'publish' | 'draft')}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                >
                  <option value="publish">Đăng ngay (Publish)</option>
                  <option value="draft">Lưu nháp (Draft)</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmBulkPublish()}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Xác nhận đăng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Board Modal */}
      {scheduleModalOpen && (
        <div
          className="fixed inset-0 z-[94] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setScheduleModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-white">📅 Đặt lịch đăng hàng loạt</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Website xuất bản</label>
                <select
                  value={schedSiteId}
                  onChange={(e) => setSchedSiteId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                >
                  <option value="">-- Chọn website --</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.siteUrlNorm}) [{(s.platform || 'wordpress').toUpperCase()}]
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Danh mục / Blog ID
                </label>
                <select
                  value={schedCatId}
                  onChange={(e) => setSchedCatId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {schedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Bắt đầu từ</label>
                <input
                  type="datetime-local"
                  value={schedStartAt}
                  onChange={(e) => setSchedStartAt(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">Cách xếp giờ</label>
                  <select
                    value={schedMode}
                    onChange={(e) => setSchedMode(e.target.value as 'stagger' | 'same')}
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                  >
                    <option value="stagger">Cách đều giữa các bài</option>
                    <option value="same">Cùng một thời điểm</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">
                    Khoảng cách (phút)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={schedInterval}
                    onChange={(e) => setSchedInterval(Math.max(1, Number(e.target.value) || 60))}
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSchedule()}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Lưu lịch đăng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Row Config Modal */}
      {configRow && (
        <div
          className="fixed inset-0 z-[94] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setConfigRow(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-white">
              Cấu hình bài viết: {configRow.primaryKeyword}
            </h3>
            <form onSubmit={saveRowConfig} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Title</label>
                <input
                  value={cfgTitle}
                  onChange={(e) => setCfgTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Từ khóa phụ</label>
                <input
                  value={cfgSecKw}
                  onChange={(e) => setCfgSecKw(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Meta Description</label>
                <input
                  value={cfgMeta}
                  onChange={(e) => setCfgMeta(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Outline</label>
                <textarea
                  rows={4}
                  value={cfgOutline}
                  onChange={(e) => setCfgOutline(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] p-2.5 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">Số từ mục tiêu</label>
                  <input
                    type="number"
                    min={200}
                    step={50}
                    value={cfgWc}
                    onChange={(e) => setCfgWc(Math.max(200, Number(e.target.value) || 1000))}
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">LLM</label>
                  <select
                    value={cfgLlm}
                    onChange={(e) => setCfgLlm(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-white"
                  >
                    <option value="auto">Tự động</option>
                    <option value="openai">OpenAI GPT</option>
                    <option value="google_gemini">Google Gemini</option>
                    <option value="anthropic">Claude</option>
                    <option value="deepseek">DeepSeek</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigRow(null)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00e676] px-4 py-2 font-extrabold text-slate-950"
                >
                  Lưu cấu hình
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
