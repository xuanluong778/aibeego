'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/content-seo-api';
import { AutoUpdateEditorModal, type CauSnapshotItem } from './auto-update-editor-modal';
import type {
  ConnectedSiteItem,
  PublishingCategory,
  SeoScoreResult,
  WritingSkillSummary,
} from './types';

type CauTab = 'select' | 'ai' | 'preview' | 'publish' | 'history';

type ScannedPost = {
  wpPostId: number;
  title: string;
  url: string;
  slug: string;
  status: string;
  modified: string;
  wordCount: number;
  seoScore: number;
};

export function AutoUpdatePanel({
  sites,
  onReloadSites,
  writingSkills = [],
  defaultSkillId = null,
  onOpenSkillsTab,
}: {
  sites: ConnectedSiteItem[];
  onReloadSites: () => Promise<void>;
  writingSkills?: WritingSkillSummary[];
  defaultSkillId?: string | null;
  onOpenSkillsTab?: () => void;
}) {
  const [tab, setTab] = useState<CauTab>('select');

  // Synchronized WordPress site from Cài đặt → Xuất bản
  const [selectedSiteId, setSelectedSiteId] = useState(sites[0]?.id || '');

  // Scan Posts card
  const [scanCategories, setScanCategories] = useState<PublishingCategory[]>([]);
  const [scanCategoryId, setScanCategoryId] = useState('');
  const [scanSearch, setScanSearch] = useState('');
  const [scanStatus, setScanStatus] = useState('all');
  const [scanScoreFilter, setScanScoreFilter] = useState('all');
  const [scanPage, setScanPage] = useState(1);
  const [scanBusy, setScanBusy] = useState(false);
  const [scannedPosts, setScannedPosts] = useState<ScannedPost[]>([]);
  const [scanMsg, setScanMsg] = useState<string | null>(null);

  // Fetch URL + Snapshot workflow
  const [postUrl, setPostUrl] = useState('');
  const [fetchBusy, setFetchBusy] = useState(false);
  const [fetchingPostId, setFetchingPostId] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<CauSnapshotItem | null>(null);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [seoBefore, setSeoBefore] = useState<SeoScoreResult | null>(null);
  const [seoAfter, setSeoAfter] = useState<SeoScoreResult | null>(null);

  // AI Đề xuất
  const [aiKeyword, setAiKeyword] = useState('');
  const [aiFocus, setAiFocus] = useState(
    'Tối ưu Title, Meta Description, cấu trúc H2/H3 và mở rộng chiều sâu nội dung',
  );
  const [aiSkillId, setAiSkillId] = useState<string>(defaultSkillId || 'none');
  const [aiBusy, setAiBusy] = useState(false);

  // Publish & History
  const [pubBusy, setPubBusy] = useState(false);
  const [pubMsg, setPubMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<CauSnapshotItem[]>([]);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    const resolvedSiteId =
      selectedSiteId && sites.some((s) => s.id === selectedSiteId)
        ? selectedSiteId
        : sites[0]?.id || '';
    if (resolvedSiteId !== selectedSiteId) {
      setSelectedSiteId(resolvedSiteId);
      setScanCategoryId('');
    }
    const activeSite = sites.find((s) => s.id === resolvedSiteId);
    setScanCategories(activeSite?.categoriesJson || []);
  }, [sites, selectedSiteId]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api<{ items: CauSnapshotItem[] }>('/content-ai/auto-update/history');
      setHistory(res.items || []);
    } catch {
      // ignore initial history load failure
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function handleLoadCategories() {
    const sid = selectedSiteId || sites[0]?.id || '';
    if (!sid) {
      setScanMsg('Chưa có website được kết nối. Hãy thêm site tại Cài đặt → Xuất bản.');
      return;
    }
    setScanBusy(true);
    try {
      const res = await api<{ ok: boolean; message: string; categories: PublishingCategory[] }>(
        `/seo-settings/publishing-sites/${sid}/verify`,
        { method: 'POST' },
      );
      setScanCategories(res.categories || []);
      setScanMsg(res.message);
      await onReloadSites();
    } catch (err) {
      setScanMsg(err instanceof Error ? err.message : 'Lỗi tải danh mục');
    } finally {
      setScanBusy(false);
    }
  }

  async function handleScanPosts(nextPage = 1, append = false) {
    const sid = selectedSiteId || sites[0]?.id || '';
    if (!sid) {
      setScanMsg('Chưa có website được kết nối. Hãy thêm site tại Cài đặt → Xuất bản.');
      return;
    }
    setScanBusy(true);
    setErrMsg(null);
    try {
      const res = await api<{ total: number; items: ScannedPost[] }>(
        '/content-ai/auto-update/scan-posts',
        {
          method: 'POST',
          body: JSON.stringify({
            siteId: sid,
            categoryId: scanCategoryId || undefined,
            search: scanSearch.trim() || undefined,
            status: scanStatus,
            scoreFilter: scanScoreFilter,
            page: nextPage,
          }),
        },
      );
      setScanPage(nextPage);
      setScannedPosts((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
      setScanMsg(`Tìm thấy ${res.items?.length ?? 0} bài viết (tổng ${res.total}).`);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi quét bài viết WordPress');
    } finally {
      setScanBusy(false);
    }
  }

  async function handleFetchUrl(overrideUrl?: string, wpPostId?: number) {
    const target = (overrideUrl || postUrl).trim();
    if (!target) {
      setErrMsg('Vui lòng nhập URL bài viết / trang cần cập nhật.');
      return;
    }
    setFetchBusy(true);
    setFetchingPostId(wpPostId ?? null);
    setErrMsg(null);
    try {
      const res = await api<{
        snapshot: CauSnapshotItem;
        seoBefore: SeoScoreResult;
      }>('/content-ai/auto-update/fetch-url', {
        method: 'POST',
        body: JSON.stringify({
          siteId: selectedSiteId || sites[0]?.id || undefined,
          postUrl: target,
          wpPostId,
        }),
      });
      setPostUrl(target);
      setSnapshot(res.snapshot);
      setSeoBefore(res.seoBefore);
      setSeoAfter(null);
      setAiKeyword(res.snapshot.title.split(/\s+/).slice(0, 5).join(' '));
      await loadHistory();
      setEditorModalOpen(true);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Không lấy được nội dung bài viết');
    } finally {
      setFetchBusy(false);
      setFetchingPostId(null);
    }
  }

  async function handleGenerateAi() {
    if (!snapshot) {
      setErrMsg('Vui lòng chọn hoặc lấy nội dung bài viết trước.');
      return;
    }
    if (!aiKeyword.trim()) {
      setErrMsg('Nhập Từ khóa chính trước khi tạo đề xuất AI.');
      return;
    }
    setAiBusy(true);
    setErrMsg(null);
    try {
      const res = await api<{
        snapshot: CauSnapshotItem;
        seoBefore: SeoScoreResult;
        seoAfter: SeoScoreResult;
      }>('/content-ai/auto-update/generate', {
        method: 'POST',
        body: JSON.stringify({
          snapshotId: snapshot.id,
          primaryKeyword: aiKeyword.trim(),
          focus: aiFocus.trim() || undefined,
          knowledgeMode: 'seo_kb',
          writingSkillId: aiSkillId,
        }),
      });
      setSnapshot(res.snapshot);
      setSeoBefore(res.seoBefore);
      setSeoAfter(res.seoAfter);
      await loadHistory();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'AI đề xuất thất bại');
    } finally {
      setAiBusy(false);
    }
  }

  async function handlePublish(mode: 'draft' | 'publish') {
    if (!snapshot) return;
    setPubBusy(true);
    setErrMsg(null);
    setPubMsg(null);
    try {
      const res = await api<{ message: string; wpPostUrl?: string; snapshot: CauSnapshotItem }>(
        '/content-ai/auto-update/publish',
        {
          method: 'POST',
          body: JSON.stringify({ snapshotId: snapshot.id, mode }),
        },
      );
      setSnapshot(res.snapshot);
      setPubMsg(`${res.message}${res.wpPostUrl ? ` — ${res.wpPostUrl}` : ''}`);
      await loadHistory();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Publish thất bại');
    } finally {
      setPubBusy(false);
    }
  }

  async function handleRestore(snapId: string) {
    setErrMsg(null);
    try {
      const res = await api<{ message: string }>('/content-ai/auto-update/restore', {
        method: 'POST',
        body: JSON.stringify({ snapshotId: snapId }),
      });
      setPubMsg(res.message);
      await loadHistory();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Khôi phục thất bại');
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5">
        <h2 className="text-lg font-extrabold text-[#00e676]">Content Auto Update</h2>
        <p className="mt-1 text-xs text-slate-400">
          Kết nối WordPress · lấy bài theo URL · AI đề xuất SEO · backup · publish/lưu nháp.
        </p>

        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Auto Update">
          {(
            [
              ['select', 'Chọn bài'],
              ['ai', 'AI đề xuất'],
              ['preview', 'Xem trước'],
              ['publish', 'Publish'],
              ['history', 'Lịch sử'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                tab === id
                  ? 'bg-[#00e676] text-slate-950'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {errMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 text-xs text-rose-200">
          {errMsg}
        </div>
      )}
      {pubMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-2.5 text-xs text-emerald-200">
          {pubMsg}
        </div>
      )}

      {tab === 'select' && (
        <div className="space-y-4">
          {/* Card 1: Quét bài viết website (đồng bộ trực tiếp từ Cài đặt → Xuất bản) */}
          <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">Quét bài viết website</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Website được đồng bộ tự động từ{' '}
                  <Link href="/settings?tab=websites#publishing" className="text-sky-400 underline">
                    Cài đặt → Xuất bản
                  </Link>{' '}
                  ({sites.length} site đã kết nối) — không cần nhập lại thông tin đăng nhập.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onReloadSites()}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Đồng bộ site
                </button>
                <Link
                  href="/settings?tab=websites#publishing"
                  className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  Quản lý website →
                </Link>
              </div>
            </div>

            {sites.length === 0 && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                Chưa có website WordPress nào được thêm. Vào{' '}
                <Link
                  href="/settings?tab=websites#publishing"
                  className="font-bold text-white underline"
                >
                  Cài đặt → Xuất bản
                </Link>{' '}
                để thêm 1 lần — tất cả các tab Content AI sẽ tự đồng bộ.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#00e676] text-[11px] font-bold text-slate-950">
                  1
                </span>
                Chọn website
              </span>
              <span className="h-px w-6 bg-white/20" />
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[11px] font-bold text-white">
                  2
                </span>
                Chọn phạm vi quét
              </span>
              <span className="h-px w-6 bg-white/20" />
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[11px] font-bold text-white">
                  3
                </span>
                Quét bài viết
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Website (Bước 1)</label>
                <select
                  value={selectedSiteId}
                  onChange={(e) => {
                    setSelectedSiteId(e.target.value);
                    setScanCategoryId('');
                    setScannedPosts([]);
                    setScanMsg(null);
                  }}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                >
                  <option value="">— Chọn website —</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.siteUrlNorm})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Lọc theo danh mục (Bước 2)
                </label>
                <select
                  value={scanCategoryId}
                  onChange={(e) => setScanCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                >
                  <option value="">Tất cả danh mục</option>
                  {scanCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void handleLoadCategories()}
                disabled={scanBusy}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Tải danh mục
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Tìm kiếm (Bước 3)</label>
                <input
                  value={scanSearch}
                  onChange={(e) => setScanSearch(e.target.value)}
                  placeholder="Tiêu đề, URL hoặc slug..."
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Trạng thái bài viết</label>
                <select
                  value={scanStatus}
                  onChange={(e) => setScanStatus(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="publish">Đã xuất bản</option>
                  <option value="draft">Nháp</option>
                  <option value="private">Riêng tư</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Điểm SEO</label>
                <select
                  value={scanScoreFilter}
                  onChange={(e) => setScanScoreFilter(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                >
                  <option value="all">Tất cả</option>
                  <option value="very_weak">0–20: Rất yếu</option>
                  <option value="urgent">20–50: Cần sửa gấp</option>
                  <option value="optimize">50–80: Nên tối ưu</option>
                  <option value="good">80–100: Đã ổn</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleScanPosts(1, false)}
                disabled={scanBusy}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                {scanBusy ? 'Đang quét...' : 'Quét bài viết'}
              </button>
              <button
                type="button"
                onClick={() => void handleScanPosts(1, false)}
                disabled={scanBusy}
                className="rounded-xl bg-[#00e676]/90 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Làm mới dữ liệu
              </button>
            </div>

            {scanMsg && <p className="text-xs text-slate-300">{scanMsg}</p>}

            {scannedPosts.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-white/10 bg-white/5 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">STT</th>
                      <th className="px-3 py-2.5">Tiêu đề</th>
                      <th className="px-3 py-2.5">URL</th>
                      <th className="px-3 py-2.5">Trạng thái</th>
                      <th className="px-3 py-2.5">SEO</th>
                      <th className="px-3 py-2.5 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {scannedPosts.map((p, idx) => (
                      <tr key={p.wpPostId} className="hover:bg-white/[0.02]">
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2 font-semibold text-white">{p.title}</td>
                        <td className="max-w-[200px] truncate px-3 py-2 text-sky-300">{p.url}</td>
                        <td className="px-3 py-2">{p.status}</td>
                        <td className="px-3 py-2 font-bold text-[#00e676]">{p.seoScore}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            disabled={fetchBusy}
                            onClick={() => void handleFetchUrl(p.url, p.wpPostId)}
                            className="rounded-lg bg-[#00e676] px-2.5 py-1 text-[11px] font-bold text-slate-950 disabled:opacity-60"
                          >
                            {fetchBusy && fetchingPostId === p.wpPostId ? 'Đang tải...' : 'Sửa SEO'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {scannedPosts.length >= 20 && (
              <button
                type="button"
                onClick={() => void handleScanPosts(scanPage + 1, true)}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300"
              >
                Tải thêm
              </button>
            )}
          </div>

          {/* Card 3: Chọn bài cần cập nhật */}
          <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-white">Chọn bài cần cập nhật</h3>
            <div>
              <label className="mb-1 block text-xs text-slate-300">URL bài viết / trang</label>
              <input
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://example.com/blog/bai-viet"
                className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleFetchUrl()}
              disabled={fetchBusy}
              className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
            >
              {fetchBusy ? 'Đang tải...' : 'Lấy nội dung từ WordPress'}
            </button>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-4">
          <h3 className="text-base font-extrabold text-white">AI đề xuất chỉnh sửa SEO</h3>
          {!snapshot ? (
            <p className="text-xs text-slate-400">
              Vui lòng chọn hoặc lấy bài viết ở tab <strong>Chọn bài</strong> trước.
            </p>
          ) : (
            <>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs">
                <div className="font-bold text-white">{snapshot.title}</div>
                <div className="mt-1 text-slate-400">{snapshot.postUrl}</div>
                {seoBefore && (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 px-3 py-1 text-emerald-300">
                    <span>SEO Core trước:</span>
                    <strong className="text-base">{seoBefore.score}/100</strong>
                    {seoAfter && (
                      <span>
                        → Sau AI:{' '}
                        <strong className="text-base text-[#00e676]">{seoAfter.score}/100</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Từ khóa chính
                  </label>
                  <input
                    value={aiKeyword}
                    onChange={(e) => setAiKeyword(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Trọng tâm tối ưu
                  </label>
                  <input
                    value={aiFocus}
                    onChange={(e) => setAiFocus(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label
                      htmlFor="cauWritingSkill"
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
                    id="cauWritingSkill"
                    value={aiSkillId}
                    onChange={(e) => setAiSkillId(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white"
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
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditorModalOpen(true)}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-extrabold text-[#00e676]"
                >
                  Mở trình sửa SEO
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateAi()}
                  disabled={aiBusy}
                  className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
                >
                  {aiBusy ? 'AI đang tối ưu...' : 'Tạo đề xuất AI'}
                </button>
                {snapshot.updatedHtml && (
                  <button
                    type="button"
                    onClick={() => setTab('preview')}
                    className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white"
                  >
                    Xem trước bản mới →
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'preview' && (
        <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-white">
              So sánh bản cũ (Backup) / bản mới
            </h3>
            {snapshot?.updatedHtml && (
              <button
                type="button"
                onClick={() => setTab('publish')}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Đi tới Publish →
              </button>
            )}
          </div>
          {!snapshot ? (
            <p className="text-xs text-slate-400">Chưa có snapshot nào được chọn.</p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 text-xs font-bold text-slate-300">
                  Bản gốc (SEO {snapshot.seoScoreBefore ?? '—'}/100)
                </div>
                <div
                  className="prose prose-sm max-h-[460px] max-w-none overflow-y-auto rounded-lg bg-white p-4 text-slate-900"
                  dangerouslySetInnerHTML={{ __html: snapshot.originalHtml }}
                />
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-4">
                <div className="mb-2 text-xs font-bold text-[#00e676]">
                  Bản AI tối ưu (SEO {snapshot.seoScoreAfter ?? '—'}/100)
                </div>
                <div
                  className="prose prose-sm max-h-[460px] max-w-none overflow-y-auto rounded-lg bg-white p-4 text-slate-900"
                  dangerouslySetInnerHTML={{
                    __html:
                      snapshot.updatedHtml || '<p>Bấm "Tạo đề xuất AI" để sinh bản nâng cấp.</p>',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'publish' && (
        <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-4">
          <h3 className="text-base font-extrabold text-white">
            Publish bản cập nhật lên WordPress
          </h3>
          {!snapshot || !snapshot.updatedHtml ? (
            <p className="text-xs text-slate-400">
              Cần hoàn tất bước <strong>Chọn bài</strong> và <strong>AI đề xuất</strong> trước khi
              publish.
            </p>
          ) : (
            <>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                Backup bản gốc đã được lưu an toàn trong PostgreSQL (`{snapshot.id}`). Nếu cần hoàn
                tác, bạn có thể khôi phục bất kỳ lúc nào tại tab <strong>Lịch sử</strong>.
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pubBusy}
                  onClick={() => void handlePublish('draft')}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white"
                >
                  Lưu nháp WordPress
                </button>
                <button
                  type="button"
                  disabled={pubBusy}
                  onClick={() => void handlePublish('publish')}
                  className="rounded-xl bg-[#00e676] px-5 py-2 text-xs font-extrabold text-slate-950"
                >
                  {pubBusy ? 'Đang cập nhật...' : 'Publish live'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white">Lịch sử cập nhật &amp; Backup</h3>
            <button
              type="button"
              onClick={() => void loadHistory()}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200"
            >
              Làm mới
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-400">Chưa có lịch sử.</p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-white">{item.title}</div>
                    <div className="truncate text-sky-300">{item.postUrl}</div>
                    <div className="mt-0.5 text-slate-400">
                      SEO: {item.seoScoreBefore ?? '—'} → {item.seoScoreAfter ?? '—'} · Trạng thái:{' '}
                      <strong className="text-emerald-300">{item.status}</strong>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSnapshot(item);
                        setSeoBefore(item.metaJson?.seoBefore ?? null);
                        setSeoAfter(item.metaJson?.seoAfter ?? null);
                        setAiKeyword(
                          item.metaJson?.primaryKeyword ||
                            item.title.split(/\s+/).slice(0, 5).join(' '),
                        );
                        setEditorModalOpen(true);
                      }}
                      className="rounded-lg bg-[#00e676] px-3 py-1.5 font-bold text-slate-950"
                    >
                      Mở sửa SEO
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSnapshot(item);
                        setTab('preview');
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white"
                    >
                      Xem diff
                    </button>
                    {item.wpPostId && (
                      <button
                        type="button"
                        onClick={() => void handleRestore(item.id)}
                        className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-semibold text-amber-200"
                      >
                        Khôi phục bản gốc
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AutoUpdateEditorModal
        open={editorModalOpen}
        snapshot={snapshot}
        writingSkills={writingSkills}
        defaultSkillId={defaultSkillId}
        onClose={() => setEditorModalOpen(false)}
        onSnapshotUpdated={(updated) => {
          setSnapshot(updated);
          if (updated.metaJson?.seoBefore) {
            setSeoBefore(updated.metaJson.seoBefore);
          }
          if (updated.metaJson?.seoAfter) {
            setSeoAfter(updated.metaJson.seoAfter);
          } else if (updated.seoScoreAfter != null) {
            setSeoAfter((prev) => (prev ? { ...prev, score: updated.seoScoreAfter! } : prev));
          }
        }}
        onHistoryRefresh={loadHistory}
        allHistory={history}
        onSelectSnapshot={(item) => {
          setSnapshot(item);
          setSeoBefore(item.metaJson?.seoBefore ?? null);
          setSeoAfter(item.metaJson?.seoAfter ?? null);
        }}
      />
    </div>
  );
}
