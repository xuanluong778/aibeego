'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/content-seo-api';
import { resolveConnectedSiteId } from './seo-score-local';
import type { ConnectedSiteItem, ContentAiProjectItem, SeoScoreResult } from './types';

export function InternalLinkModal({
  open,
  onClose,
  primaryKeyword,
  targetWebsite,
  content,
  topicalMapId,
  onApplyHtml,
}: {
  open: boolean;
  onClose: () => void;
  primaryKeyword: string;
  targetWebsite: string;
  content: string;
  topicalMapId?: string;
  onApplyHtml: (html: string) => void;
}) {
  const [tab, setTab] = useState<0 | 1 | 2 | 3>(0);
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<
    Array<{ id: string; title: string; url: string; anchor: string; score: number; source: string }>
  >([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customLinks, setCustomLinks] = useState<Array<{ url: string; anchor: string }>>([]);
  const [appliedLog, setAppliedLog] = useState<Array<{ anchor: string; url: string }>>([]);
  const [msg, setMsg] = useState<string | null>(null);

  if (!open) return null;

  async function findLinks() {
    if (!primaryKeyword.trim()) {
      setMsg('Nhập từ khóa chính trước để tìm link liên quan.');
      return;
    }
    setLoading(true);
    setMsg(null);
    try {
      const res = await api<{
        items: Array<{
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
          primaryKeyword,
          targetWebsite,
          content,
          topicalMapId: topicalMapId || undefined,
        }),
      });
      setCandidates(res.items || []);
      if ((res.items || []).length === 0) {
        setMsg(
          'Chưa tìm thấy bài viết đã xuất bản phù hợp. Bạn có thể thêm Custom link ở tab Tùy chỉnh.',
        );
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Không tải được gợi ý link');
    } finally {
      setLoading(false);
    }
  }

  async function applyLinks() {
    const picked = candidates
      .filter((c) => selectedIds.includes(c.id))
      .map((c) => ({ url: c.url, anchor: c.anchor }));
    const combined = [...picked, ...customLinks.filter((l) => l.url.trim() && l.anchor.trim())];
    if (combined.length === 0) {
      setMsg('Chọn ít nhất 1 link gợi ý hoặc thêm Custom link.');
      return;
    }
    const res = await api<{ content: string; applied: Array<{ anchor: string; url: string }> }>(
      '/content-ai/internal-links/apply',
      {
        method: 'POST',
        body: JSON.stringify({ content, links: combined }),
      },
    );
    onApplyHtml(res.content);
    setAppliedLog((prev) => [...prev, ...res.applied]);
    setTab(2);
    setMsg(`Đã chèn ${res.applied.length} liên kết vào bài viết.`);
  }

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0f172a] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-white">Internal Link</h2>
            <p className="text-xs text-slate-400">Gợi ý và chèn liên kết nội bộ vào bài viết.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-1 border-b border-white/10 px-5 pt-2">
          {['Gợi ý link', 'Tùy chỉnh', 'Đã chèn', 'Xem demo'].map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setTab(idx as 0 | 1 | 2 | 3)}
              className={`border-b-2 px-3 py-2 text-xs font-bold transition ${
                tab === idx
                  ? 'border-[#00e676] text-[#00e676]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {tab === 0 && (
            <>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Website: </span>
                    <strong className="text-white">{targetWebsite || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Từ khóa chính: </span>
                    <strong className="text-[#00e676]">{primaryKeyword || '—'}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void findLinks()}
                  disabled={loading}
                  className="mt-3 rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                >
                  {loading ? 'Đang tìm...' : 'Tìm link liên quan'}
                </button>
              </div>
              {msg && <p className="text-xs text-amber-300">{msg}</p>}
              <div className="space-y-2">
                {candidates.map((c) => {
                  const checked = selectedIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 hover:border-emerald-500/40"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            checked ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                          )
                        }
                        className="mt-1 accent-[#00e676]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white text-xs">{c.title}</span>
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {c.score}đ · {c.source}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-sky-300">{c.url}</div>
                        <div className="text-[11px] text-slate-400">Anchor gợi ý: {c.anchor}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </>
          )}

          {tab === 1 && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setCustomLinks((p) => [...p, { url: '', anchor: '' }])}
                className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300"
              >
                + Custom link
              </button>
              {customLinks.map((row, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    value={row.anchor}
                    onChange={(e) =>
                      setCustomLinks((p) =>
                        p.map((x, i) => (i === idx ? { ...x, anchor: e.target.value } : x)),
                      )
                    }
                    placeholder="Anchor text"
                    className="rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={row.url}
                    onChange={(e) =>
                      setCustomLinks((p) =>
                        p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)),
                      )
                    }
                    placeholder="https://example.com/bai-viet"
                    className="rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomLinks((p) => p.filter((_, i) => i !== idx))}
                    className="rounded-xl border border-rose-500/30 px-2.5 text-xs text-rose-300"
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 2 && (
            <div className="space-y-2">
              {appliedLog.length === 0 ? (
                <p className="text-xs text-slate-400">Chưa chèn link nào trong phiên này.</p>
              ) : (
                appliedLog.map((l, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs"
                  >
                    <div className="font-bold text-emerald-300">{l.anchor}</div>
                    <div className="truncate text-sky-300">{l.url}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 3 && (
            <div
              className="prose prose-sm max-w-none rounded-xl bg-white p-4 text-slate-900"
              dangerouslySetInnerHTML={{ __html: content || '<p>Chưa có nội dung bài viết.</p>' }}
            />
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => void applyLinks()}
            className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
          >
            Chèn link vào bài
          </button>
        </div>
      </div>
    </div>
  );
}

export function MediaModal({
  open,
  onClose,
  primaryKeyword,
  featuredImageUrl,
  onSetFeaturedImage,
  onInsertImage,
}: {
  open: boolean;
  onClose: () => void;
  primaryKeyword: string;
  featuredImageUrl?: string;
  onSetFeaturedImage?: (imgUrl: string) => void;
  onInsertImage: (imgUrl: string, alt: string) => void;
}) {
  const [source, setSource] = useState<'web' | 'upload'>('web');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [images, setImages] = useState<Array<{ title: string; url: string; thumbUrl: string }>>([]);
  const [customImgUrl, setCustomImgUrl] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  if (!open) return null;

  async function searchImages() {
    const q = (query || primaryKeyword).trim();
    if (!q) {
      setMsg('Nhập từ khóa tìm ảnh.');
      return;
    }
    setSearching(true);
    setMsg(null);
    try {
      const res = await api<{
        items: Array<{ title: string; url: string; thumbUrl: string }>;
      }>('/content-ai/web-images/search', {
        method: 'POST',
        body: JSON.stringify({ query: q, limit: 8 }),
      });
      setImages(res.items || []);
      if ((res.items || []).length === 0) {
        setMsg(
          'Không tìm thấy ảnh phù hợp hoặc mạng hạn chế — bạn có thể dán URL ảnh hoặc tải file lên.',
        );
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Lỗi tìm ảnh');
    } finally {
      setSearching(false);
    }
  }

  function handleFileUpload(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onInsertImage(reader.result, primaryKeyword || file.name);
        setMsg(`Đã chèn ảnh "${file.name}" vào bài viết.`);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0f172a] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-white">Ảnh minh họa</h2>
            <p className="text-xs text-slate-400">
              Tìm, tải lên và chèn ảnh trực tiếp vào bài viết.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSource('web')}
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                source === 'web'
                  ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300'
              }`}
            >
              Tìm ảnh web
            </button>
            <button
              type="button"
              onClick={() => setSource('upload')}
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                source === 'upload'
                  ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300'
              }`}
            >
              Upload / URL ảnh
            </button>
          </div>

          {source === 'web' ? (
            <div className="flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={primaryKeyword || 'Từ khóa tìm ảnh...'}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void searchImages()}
                disabled={searching}
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
              >
                {searching ? 'Đang tìm...' : 'Tìm ảnh'}
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Tải file ảnh từ máy
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
                  className="text-xs text-slate-300"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={customImgUrl}
                  onChange={(e) => setCustomImgUrl(e.target.value)}
                  placeholder="Hoặc dán URL ảnh https://..."
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customImgUrl.trim()) {
                      onInsertImage(customImgUrl.trim(), primaryKeyword || 'Hình minh họa');
                      if (!featuredImageUrl) onSetFeaturedImage?.(customImgUrl.trim());
                      setMsg('Đã chèn ảnh từ URL.');
                    }
                  }}
                  className="rounded-xl bg-[#00e676] px-3 py-2 text-xs font-bold text-slate-950"
                >
                  Chèn URL
                </button>
                {onSetFeaturedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      if (customImgUrl.trim()) {
                        onSetFeaturedImage(customImgUrl.trim());
                        setMsg('Đã đặt làm ảnh đại diện (Featured Image).');
                      }
                    }}
                    className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    Ảnh đại diện
                  </button>
                )}
              </div>
              {onSetFeaturedImage && featuredImageUrl && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-[11px] text-slate-300">
                  <span className="truncate">Ảnh đại diện: {featuredImageUrl}</span>
                  <button
                    type="button"
                    onClick={() => onSetFeaturedImage('')}
                    className="shrink-0 text-rose-300 hover:underline"
                  >
                    Bỏ chọn
                  </button>
                </div>
              )}
            </div>
          )}

          {msg && <p className="text-xs text-emerald-300">{msg}</p>}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.thumbUrl} alt={img.title} className="h-32 w-full object-cover" />
                <div className="p-2">
                  <div className="truncate text-[11px] text-slate-300">{img.title}</div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onInsertImage(img.url, primaryKeyword || img.title);
                        if (!featuredImageUrl) onSetFeaturedImage?.(img.url);
                        setMsg(`Đã chèn ảnh "${img.title}" vào cuối bài.`);
                      }}
                      className="flex-1 rounded-lg bg-[#00e676] py-1 text-[11px] font-bold text-slate-950"
                    >
                      + Chèn
                    </button>
                    {onSetFeaturedImage && (
                      <button
                        type="button"
                        onClick={() => {
                          onSetFeaturedImage(img.url);
                          setMsg(`Đã chọn "${img.title}" làm ảnh đại diện.`);
                        }}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                          featuredImageUrl === img.url
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-white/15 bg-white/10 text-amber-200 hover:bg-white/20'
                        }`}
                        title="Đặt làm Featured Image"
                      >
                        ★
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PublishModal({
  open,
  onClose,
  sites,
  targetWebsite,
  projectId,
  title,
  slug,
  content,
  metaDescription,
  featuredImageUrl,
  wpCategoryId,
  seoScore,
  onPublished,
}: {
  open: boolean;
  onClose: () => void;
  sites: ConnectedSiteItem[];
  targetWebsite?: string;
  projectId: string | null;
  title: string;
  slug: string;
  content: string;
  metaDescription: string;
  featuredImageUrl?: string;
  wpCategoryId: string;
  seoScore: number;
  onPublished: () => Promise<void>;
}) {
  const [siteId, setSiteId] = useState(() => resolveConnectedSiteId(sites, targetWebsite));
  const [categoryId, setCategoryId] = useState(wpCategoryId || '');
  const [postStatus, setPostStatus] = useState<'draft' | 'publish'>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [log, setLog] = useState('');
  const [fbPages, setFbPages] = useState<Array<{ id: string; pageId: string; pageName: string }>>(
    [],
  );
  const [fbPageId, setFbPageId] = useState('');
  const [fbDirectToken, setFbDirectToken] = useState('');
  const [fbCaption, setFbCaption] = useState('');
  const [fbLink, setFbLink] = useState('');
  const [fbPosting, setFbPosting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategoryId(wpCategoryId || '');
    setSiteId((prev) => resolveConnectedSiteId(sites, targetWebsite, prev));
    setLog('');
  }, [open, projectId, wpCategoryId, sites, targetWebsite]);

  useEffect(() => {
    if (!open) return;
    setFbCaption([title, metaDescription].filter(Boolean).join('\n\n'));
    api<{ pages: Array<{ id: string; pageId: string; pageName: string }> }>(
      '/chatbot-cskh/facebook/pages',
    )
      .then((res) => {
        const list = Array.isArray(res?.pages) ? res.pages : [];
        setFbPages(list);
        const firstId = list[0]?.id;
        if (firstId) setFbPageId((prev) => prev || firstId);
      })
      .catch(() => undefined);
  }, [open, title, metaDescription]);

  if (!open) return null;

  const selectedSite = sites.find((s) => s.id === (siteId || sites[0]?.id));
  const categories = selectedSite?.categoriesJson || [];

  async function submitPublish() {
    const targetSiteId = siteId || sites[0]?.id;
    if (!targetSiteId) {
      setLog('Chưa chọn website WordPress. Hãy thêm site ở Cài đặt → Xuất bản.');
      return;
    }
    if (!title.trim() || !content.trim()) {
      setLog('Tiêu đề và nội dung bài viết không được để trống.');
      return;
    }
    setPublishing(true);
    setLog('Đang gửi yêu cầu xuất bản lên WordPress...');
    try {
      const res = await api<{
        ok: boolean;
        message: string;
        wpPostId?: number;
        wpPostUrl?: string;
      }>('/content-ai/publish-wordpress', {
        method: 'POST',
        body: JSON.stringify({
          projectId: projectId || undefined,
          siteId: targetSiteId,
          title,
          slug,
          content,
          metaDescription,
          featuredImageUrl: featuredImageUrl?.trim() || undefined,
          categoryId: categoryId || undefined,
          postStatus,
          scheduledAt: scheduledAt || undefined,
        }),
      });
      setLog(`${res.message}${res.wpPostUrl ? `\nLink bài viết: ${res.wpPostUrl}` : ''}`);
      if (res.wpPostUrl) setFbLink(res.wpPostUrl);
      await onPublished();
    } catch (err) {
      setLog(err instanceof Error ? err.message : 'Xuất bản thất bại');
    } finally {
      setPublishing(false);
    }
  }

  async function submitFacebookShare() {
    if (!fbCaption.trim() && !fbLink.trim()) {
      setLog('Vui lòng nhập nội dung hoặc liên kết trước khi đăng lên Fanpage.');
      return;
    }
    if (!fbPageId && !fbDirectToken.trim()) {
      setLog('Vui lòng chọn Fanpage đã kết nối hoặc dán Page Access Token.');
      return;
    }
    setFbPosting(true);
    setLog('Đang đăng bài lên Facebook Fanpage...');
    try {
      const res = await api<{ pageName: string; postId: string; postUrl: string }>(
        '/chatbot-cskh/facebook/posts',
        {
          method: 'POST',
          body: JSON.stringify({
            ...(fbDirectToken.trim()
              ? { pageAccessToken: fbDirectToken.trim() }
              : { facebookPageId: fbPageId }),
            message: fbCaption.trim(),
            link: fbLink.trim() || undefined,
          }),
        },
      );
      setLog(`Đã đăng lên Fanpage "${res.pageName}"!\nLink Facebook: ${res.postUrl}`);
    } catch (err) {
      setLog(err instanceof Error ? err.message : 'Đăng lên Fanpage thất bại');
    } finally {
      setFbPosting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-white">Publish Center</h2>
            <p className="text-xs text-slate-400">
              SEO Score hiện tại: <strong className="text-[#00e676]">{seoScore}/100</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Website xuất bản
              </label>
              <select
                value={siteId || sites[0]?.id || ''}
                onChange={(e) => setSiteId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              >
                <option value="">— Chọn website đã kết nối —</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.siteUrlNorm}) [{(s.platform || 'wordpress').toUpperCase()}]
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                Quản lý site tại{' '}
                <Link href="/settings?tab=websites#publishing" className="text-sky-300 underline">
                  Cài đặt → Xuất bản
                </Link>
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Hẹn giờ đăng bài (tùy chọn)
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Danh mục / Blog ID
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              >
                <option value="">-- Mặc định theo cấu hình website --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Trạng thái đăng
              </label>
              <select
                value={postStatus}
                onChange={(e) => setPostStatus(e.target.value as 'draft' | 'publish')}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              >
                <option value="draft">Bản nháp (draft)</option>
                <option value="publish">Đăng ngay (publish)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Publish log</label>
            <textarea
              readOnly
              rows={3}
              value={log}
              placeholder="Trạng thái xuất bản sẽ hiển thị tại đây..."
              className="w-full rounded-xl border border-white/15 bg-[#080e1a] p-3 font-mono text-xs text-emerald-300"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => void submitPublish()}
              disabled={publishing}
              className="rounded-xl bg-[#00e676] px-5 py-2 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-50"
            >
              {publishing ? 'Đang đăng...' : scheduledAt ? 'Đặt lịch đăng' : 'Đăng bài'}
            </button>
          </div>

          <div className="mt-3 border-t border-white/10 pt-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-sky-300">
                Chia sẻ nhanh lên Facebook Fanpage (Token trực tiếp)
              </p>
              <Link href="/content?tab=channels" className="text-[11px] text-orange-300 underline">
                Quản lý Token Fanpage →
              </Link>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={fbPageId}
                onChange={(e) => setFbPageId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              >
                <option value="">— Chọn Fanpage đã lưu —</option>
                {fbPages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.pageName} ({p.pageId})
                  </option>
                ))}
              </select>
              <input
                type="password"
                value={fbDirectToken}
                onChange={(e) => setFbDirectToken(e.target.value)}
                placeholder="Hoặc dán Page Access Token trực tiếp..."
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <textarea
              rows={2}
              value={fbCaption}
              onChange={(e) => setFbCaption(e.target.value)}
              placeholder="Nội dung chia sẻ lên Fanpage..."
              className="w-full rounded-xl border border-white/15 bg-[#080e1a] p-2.5 text-xs text-white"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="url"
                value={fbLink}
                onChange={(e) => setFbLink(e.target.value)}
                placeholder="Link bài viết đính kèm (tùy chọn)..."
                className="min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                disabled={fbPosting}
                onClick={() => void submitFacebookShare()}
                className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50"
              >
                {fbPosting ? 'Đang đăng FB...' : 'Đăng lên Fanpage'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SeoScoreModal({
  open,
  onClose,
  seo,
  primaryKeyword,
  title,
  metaDescription,
  content,
  targetWordCount,
  llmProvider,
  writingSkillId,
  onApplyContent,
  onOpenPublish,
}: {
  open: boolean;
  onClose: () => void;
  seo: SeoScoreResult;
  primaryKeyword: string;
  title: string;
  metaDescription: string;
  content: string;
  targetWordCount?: number;
  llmProvider: string;
  writingSkillId?: string;
  onApplyContent: (html: string) => void;
  onOpenPublish: () => void;
}) {
  const [tab, setTab] = useState<'overview' | 'fix' | 'detail'>('overview');
  const [busy, setBusy] = useState(false);
  const [undoHtml, setUndoHtml] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  if (!open) return null;

  const dashOffset = 263.9 - (263.9 * Math.min(100, seo.score)) / 100;

  async function runAutofix(mode: 'severe' | 'optimize90') {
    if (!content.trim() || !primaryKeyword.trim()) {
      setMsg('Cần có Từ khóa chính và Nội dung trước khi AI tối ưu.');
      return;
    }
    setBusy(true);
    setMsg(null);
    setUndoHtml(content);
    try {
      const res = await api<{ content: string; beforeScore: number; afterScore: number }>(
        '/content-ai/seo-autofix',
        {
          method: 'POST',
          body: JSON.stringify({
            mode,
            primaryKeyword,
            title,
            metaDescription,
            content,
            targetWordCount,
            llmProvider,
            writingSkillId,
          }),
        },
      );
      onApplyContent(res.content);
      setMsg(`AI đã tối ưu SEO: ${res.beforeScore} → ${res.afterScore}/100`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'AI tối ưu thất bại');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-lg font-extrabold text-white">SEO Score</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center gap-5 py-4">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="#00e676"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray="263.9"
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-white">{seo.score}</span>
              <span className="text-[10px] text-slate-400">/ 100</span>
            </div>
          </div>
          <div>
            <div className="text-sm font-bold text-[#00e676]">{seo.grade}</div>
            <div className="mt-1 text-xs text-slate-400">
              {seo.stats.words} từ · {seo.stats.h2Count} H2 · {seo.stats.h3Count} H3 · Mật độ từ
              khóa {seo.stats.keywordDensityPct}%
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-white/10 pb-2">
          {[
            ['overview', 'Tổng quan'],
            ['fix', `Cần sửa (${seo.fixableIssues.length})`],
            ['detail', 'Chi tiết'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as 'overview' | 'fix' | 'detail')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === id
                  ? 'bg-[#00e676] text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {seo.checks
            .filter((c) => (tab === 'fix' ? !c.passed : true))
            .map((c) => (
              <div
                key={c.id}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${
                  c.passed
                    ? 'border-emerald-500/25 bg-emerald-500/10'
                    : c.severity === 'critical'
                      ? 'border-rose-500/35 bg-rose-500/10'
                      : 'border-amber-500/35 bg-amber-500/10'
                }`}
              >
                <div>
                  <div className="font-bold text-white">
                    {c.passed ? '✓' : '⚠'} {c.label}
                  </div>
                  <div className="mt-0.5 text-slate-300">{c.detail}</div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-white">
                  {c.points}/{c.maxPoints}
                </span>
              </div>
            ))}
        </div>

        {msg && <p className="mt-2 text-xs text-emerald-300">{msg}</p>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAutofix('severe')}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50"
            >
              {busy ? 'Đang sửa...' : 'AI sửa lỗi nghiêm trọng'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAutofix('optimize90')}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              AI tối ưu lên 90+
            </button>
            {undoHtml && (
              <button
                type="button"
                onClick={() => {
                  onApplyContent(undoHtml);
                  setUndoHtml(null);
                  setMsg('Đã hoàn tác nội dung.');
                }}
                className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300"
              >
                Hoàn tác
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPublish();
            }}
            className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
          >
            Đi tới Publish
          </button>
        </div>
      </div>
    </div>
  );
}

export function AllProjectsModal({
  open,
  onClose,
  projects,
  onLoadProject,
  onDeleteProject,
}: {
  open: boolean;
  onClose: () => void;
  projects: ContentAiProjectItem[];
  onLoadProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  if (!open) return null;
  const filtered = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.primaryKeyword.toLowerCase().includes(q) ||
      (p.targetWebsite || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-base font-extrabold text-white">Tất cả bài viết Content AI</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            ✕
          </button>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm kiếm theo tiêu đề, từ khóa hoặc website..."
          className="mt-3 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none focus:border-[#00e676]"
        />
        <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">Chưa có bài viết nào.</p>
          ) : (
            filtered.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-white">
                    {p.title || p.primaryKeyword}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Từ khóa: {p.primaryKeyword} · {p.actualWordCount} từ · SEO {p.seoScore ?? '—'} ·{' '}
                    <span className="text-emerald-300">{p.status}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadProject(p.id);
                      onClose();
                    }}
                    className="rounded-lg bg-[#00e676] px-3 py-1.5 text-xs font-bold text-slate-950"
                  >
                    Mở chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.id)}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
