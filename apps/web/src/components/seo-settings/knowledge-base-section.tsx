'use client';

import { useState } from 'react';
import { api } from '@/lib/content-seo-api';
import type { KnowledgeBaseItem, KnowledgeDocumentItem } from './types';

export function KnowledgeBaseSection({
  knowledgeBases,
  onReload,
}: {
  knowledgeBases: KnowledgeBaseItem[];
  onReload: () => Promise<void>;
}) {
  const [viewMode, setViewMode] = useState<'list' | 'guide'>(
    knowledgeBases.length > 0 ? 'list' : 'guide',
  );
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [editingKb, setEditingKb] = useState<KnowledgeBaseItem | null>(null);
  const [kbName, setKbName] = useState('');
  const [kbDesc, setKbDesc] = useState('');
  const [kbTone, setKbTone] = useState('chuyen_nghiep');
  const [kbBrandVoice, setKbBrandVoice] = useState('');

  const [importKb, setImportKb] = useState<KnowledgeBaseItem | null>(null);
  const [importTab, setImportTab] = useState<'paste' | 'file' | 'csv' | 'url'>('paste');
  const [importUrl, setImportUrl] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docText, setDocText] = useState('');
  const [importErr, setImportErr] = useState<string | null>(null);

  const [docsModalKb, setDocsModalKb] = useState<KnowledgeBaseItem | null>(null);
  const [docs, setDocs] = useState<KnowledgeDocumentItem[]>([]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchKbId, setSearchKbId] = useState(knowledgeBases[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; title: string; wordCount: number; snippet: string }>
  >([]);

  function openCreateKb() {
    setEditingKb(null);
    setKbName('');
    setKbDesc('');
    setKbTone('chuyen_nghiep');
    setKbBrandVoice('');
    setKbModalOpen(true);
  }

  function openEditKb(kb: KnowledgeBaseItem) {
    setEditingKb(kb);
    setKbName(kb.name);
    setKbDesc(kb.description ?? '');
    setKbTone(kb.tone || 'chuyen_nghiep');
    setKbBrandVoice(kb.brandVoice ?? '');
    setKbModalOpen(true);
  }

  const [actionErr, setActionErr] = useState<string | null>(null);

  /** Chạy một thao tác API và hiển thị lỗi cho người dùng thay vì nuốt lỗi. */
  async function runAction(fn: () => Promise<void>): Promise<boolean> {
    setActionErr(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Thao tác không thành công');
      return false;
    }
  }

  async function saveKb(e: React.FormEvent) {
    e.preventDefault();
    if (!kbName.trim()) return;
    const ok = await runAction(async () => {
      if (editingKb) {
        await api(`/seo-settings/knowledge-bases/${editingKb.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: kbName.trim(),
            description: kbDesc.trim(),
            tone: kbTone,
            brandVoice: kbBrandVoice.trim(),
          }),
        });
      } else {
        await api('/seo-settings/knowledge-bases', {
          method: 'POST',
          body: JSON.stringify({
            name: kbName.trim(),
            description: kbDesc.trim(),
            tone: kbTone,
            brandVoice: kbBrandVoice.trim(),
          }),
        });
      }
      await onReload();
    });
    if (!ok) return;
    setKbModalOpen(false);
    setViewMode('list');
  }

  async function deleteKb(kb: KnowledgeBaseItem) {
    if (
      !window.confirm(
        `Xóa Knowledge Base "${kb.name}" cùng toàn bộ ${kb._count?.documents ?? 0} tài liệu? Không thể hoàn tác.`,
      )
    ) {
      return;
    }
    await runAction(async () => {
      await api(`/seo-settings/knowledge-bases/${kb.id}`, { method: 'DELETE' });
      await onReload();
    });
  }

  async function cloneKb(kb: KnowledgeBaseItem) {
    await runAction(async () => {
      await api(`/seo-settings/knowledge-bases/${kb.id}/clone`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await onReload();
    });
  }

  async function setDefaultKb(kb: KnowledgeBaseItem) {
    await runAction(async () => {
      await api(`/seo-settings/knowledge-bases/${kb.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDefault: true }),
      });
      await onReload();
    });
  }

  async function openDocs(kb: KnowledgeBaseItem) {
    setDocsModalKb(kb);
    const items = await api<KnowledgeDocumentItem[]>(
      `/seo-settings/knowledge-bases/${kb.id}/documents`,
    );
    setDocs(items);
  }

  async function submitImport() {
    if (!importKb) return;
    setImportErr(null);
    if (importTab === 'url') {
      if (!importUrl.trim()) {
        setImportErr('Vui lòng nhập URL trang web cần thu thập.');
        return;
      }
      try {
        await api(`/seo-settings/knowledge-bases/${importKb.id}/import-url`, {
          method: 'POST',
          body: JSON.stringify({
            url: importUrl.trim(),
            ...(docTitle.trim() ? { title: docTitle.trim().slice(0, 300) } : {}),
          }),
        });
        await onReload();
      } catch (err) {
        setImportErr(err instanceof Error ? err.message : 'Thu thập URL không thành công');
        return;
      }
      setImportKb(null);
      setImportUrl('');
      setDocTitle('');
      setDocText('');
      setViewMode('list');
      return;
    }

    if (!docText.trim()) {
      setImportErr('Vui lòng nhập hoặc tải lên nội dung tài liệu.');
      return;
    }
    try {
      await api(`/seo-settings/knowledge-bases/${importKb.id}/import-text`, {
        method: 'POST',
        body: JSON.stringify({
          title: docTitle.trim().slice(0, 300) || 'Tài liệu Knowledge Base',
          contentText: docText.trim(),
          sourceType: importTab === 'paste' ? 'text' : importTab,
        }),
      });
      await onReload();
    } catch (err) {
      setImportErr(err instanceof Error ? err.message : 'Import không thành công');
      return;
    }
    setImportKb(null);
    setDocTitle('');
    setDocText('');
    setViewMode('list');
  }

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    const text = await file.text();
    if (!docTitle.trim()) setDocTitle(file.name);
    setDocText(text);
  }

  async function runSearch() {
    const targetId = searchKbId || knowledgeBases[0]?.id;
    if (!targetId || !searchQuery.trim()) return;
    const res = await api<{
      items: Array<{ id: string; title: string; wordCount: number; snippet: string }>;
    }>(`/seo-settings/knowledge-bases/${targetId}/search`, {
      method: 'POST',
      body: JSON.stringify({ query: searchQuery.trim() }),
    });
    setSearchResults(res.items || []);
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-white">Knowledge Base</h2>
          <p className="mt-1 text-sm text-slate-400">
            Một Knowledge Base dùng chung cho Content AI, Chatbot và toàn hệ thống.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'guide' ? 'list' : 'guide')}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            {viewMode === 'guide' ? 'Danh sách KB' : 'Hướng dẫn RAG'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchKbId(knowledgeBases[0]?.id ?? '');
              setSearchResults([]);
              setSearchOpen(true);
            }}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            Test Search
          </button>
          <button
            type="button"
            onClick={openCreateKb}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00e676] px-3.5 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
          >
            <span>+</span> Tạo KB
          </button>
        </div>
      </div>

      {actionErr && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300"
        >
          {actionErr}
        </div>
      )}

      {viewMode === 'guide' || knowledgeBases.length === 0 ? (
        <div className="mt-5 space-y-5">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-slate-900/60 p-5">
            <h3 className="text-base font-bold text-white">Knowledge Base &amp; RAG</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              RAG cho phép AI tra cứu dữ liệu nội bộ của bạn trước khi viết bài — giúp nội dung đúng
              sản phẩm, đúng bảng giá và nhất quán thương hiệu.
            </p>
            <button
              type="button"
              onClick={openCreateKb}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
            >
              <span>+</span> Tạo Knowledge Base đầu tiên →
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['1. Tạo Knowledge Base', 'Tạo KB cho dự án hoặc thương hiệu của bạn.'],
              ['2. Import tài liệu', 'Dán văn bản, upload .txt/.md/.html hoặc import CSV.'],
              ['3. Lưu trữ & Lập chỉ mục', 'Tài liệu được chuẩn hóa và sẵn sàng tra cứu.'],
              ['4. AI viết bài với RAG', 'AI tự tham khảo KB để viết bài chính xác.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-sm font-bold text-emerald-300">{title}</div>
                <p className="mt-1 text-xs text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {knowledgeBases.map((kb) => (
            <div
              key={kb.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-white">
                    {kb.name}
                    {kb.isDefault && (
                      <span className="ml-2 rounded bg-[#00e676] px-1.5 py-0.5 align-middle text-[10px] font-extrabold text-slate-950">
                        Mặc định
                      </span>
                    )}
                  </h3>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    {kb._count?.documents ?? 0} tài liệu
                  </span>
                </div>
                {kb.description && (
                  <p className="mt-1.5 text-xs text-slate-400">{kb.description}</p>
                )}
                {kb.brandVoice && (
                  <p className="mt-1 text-[11px] text-slate-500">Brand voice: {kb.brandVoice}</p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setImportKb(kb);
                    setImportTab('paste');
                    setDocTitle('');
                    setDocText('');
                    setImportErr(null);
                  }}
                  className="rounded-lg bg-[#00e676] px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110"
                >
                  + Import tài liệu
                </button>
                <button
                  type="button"
                  onClick={() => void openDocs(kb)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Xem tài liệu
                </button>
                <button
                  type="button"
                  onClick={() => openEditKb(kb)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => void cloneKb(kb)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Nhân bản
                </button>
                {!kb.isDefault && (
                  <button
                    type="button"
                    onClick={() => void setDefaultKb(kb)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void deleteKb(kb)}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {kbModalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setKbModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0f172a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white">
              {editingKb ? 'Sửa Knowledge Base' : 'Tạo Knowledge Base'}
            </h3>
            <form onSubmit={saveKb} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Tên KB *</label>
                <input
                  value={kbName}
                  onChange={(e) => setKbName(e.target.value)}
                  placeholder="VD: Thương hiệu chính"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Mô tả / Thương hiệu
                </label>
                <input
                  value={kbDesc}
                  onChange={(e) => setKbDesc(e.target.value)}
                  placeholder="Tên công ty / lĩnh vực"
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Giọng văn</label>
                <select
                  value={kbTone}
                  onChange={(e) => setKbTone(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                >
                  <option value="chuyen_nghiep">Chuyên nghiệp</option>
                  <option value="than_thien">Thân thiện, dễ hiểu</option>
                  <option value="chuyen_gia">Chuyên gia kỹ thuật</option>
                  <option value="ban_hang">Thuyết phục bán hàng</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Brand Voice
                </label>
                <input
                  value={kbBrandVoice}
                  onChange={(e) => setKbBrandVoice(e.target.value)}
                  placeholder="VD: xưng Chúng tôi - Bạn, ưu tiên số liệu thực tế"
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setKbModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {importKb && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setImportKb(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0f172a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white">Import tài liệu — {importKb.name}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['paste', 'Dán văn bản'],
                  ['file', 'Upload file'],
                  ['csv', 'CSV'],
                  ['url', 'Quét URL'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setImportTab(id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    importTab === id
                      ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Tiêu đề tài liệu
                </label>
                <input
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="VD: Bảng giá sản phẩm 2026"
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                />
              </div>

              {(importTab === 'file' || importTab === 'csv') && (
                <input
                  type="file"
                  accept={importTab === 'csv' ? '.csv' : '.txt,.md,.markdown,.html,.htm'}
                  onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-dashed border-white/20 bg-white/[0.02] p-3 text-xs text-slate-300"
                />
              )}

              {importTab === 'url' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    URL Website cần thu thập
                  </label>
                  <input
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="https://tenmien.com/bang-gia"
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Nội dung tài liệu
                  </label>
                  <textarea
                    rows={6}
                    value={docText}
                    onChange={(e) => setDocText(e.target.value)}
                    placeholder="Dán nội dung văn bản tại đây..."
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
              )}
              {importErr && <div className="text-xs text-rose-400">{importErr}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportKb(null)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={() => void submitImport()}
                  className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Import
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {docsModalKb && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDocsModalKb(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#0f172a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white">Tài liệu — {docsModalKb.name}</h3>
              <button
                type="button"
                onClick={() => setDocsModalKb(null)}
                className="text-slate-400 hover:text-white"
              >
                ×
              </button>
            </div>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {docs.length === 0 ? (
                <div className="text-sm text-slate-400">Chưa có tài liệu nào trong KB này.</div>
              ) : (
                docs.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{d.title}</div>
                      <div className="text-xs text-slate-400">
                        {d.wordCount} từ · {d.sourceType}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(
                          `/seo-settings/knowledge-bases/${docsModalKb.id}/documents/${d.id}`,
                          { method: 'DELETE' },
                        );
                        setDocs((prev) => prev.filter((x) => x.id !== d.id));
                        await onReload();
                      }}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300"
                    >
                      Xóa
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {searchOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0f172a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white">Test Search RAG</h3>
            <div className="mt-4 space-y-3">
              <select
                value={searchKbId}
                onChange={(e) => setSearchKbId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
              >
                {knowledgeBases.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name}
                  </option>
                ))}
              </select>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập từ khóa cần tra cứu..."
                className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
              />
              <div className="max-h-52 space-y-2 overflow-y-auto">
                {searchResults.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs"
                  >
                    <div className="font-bold text-emerald-300">{r.title}</div>
                    <div className="mt-1 text-slate-300">{r.snippet}</div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => void runSearch()}
                  className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Tìm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
