'use client';

import { useState } from 'react';
import { api } from '@/lib/content-seo-api';
import type { ApiKeyItem } from './types';

const PROVIDERS = [
  { id: 'google_gemini', label: 'Google Gemini', placeholder: 'AIza...' },
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
  { id: 'anthropic', label: 'Claude (Anthropic)', placeholder: 'sk-ant-...' },
  { id: 'deepseek', label: 'DeepSeek', placeholder: 'sk-...' },
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...' },
  { id: 'custom_openai', label: 'Custom OpenAI', placeholder: 'sk-...' },
  { id: 'fal_ai', label: 'fal.ai (ảnh)', placeholder: 'key-...' },
];

export function ApiKeysSection({
  apiKeys,
  onReload,
}: {
  apiKeys: ApiKeyItem[];
  onReload: () => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiKeyItem | null>(null);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('google_gemini');
  const [apiKey, setApiKey] = useState('');
  const [dailyLimit, setDailyLimit] = useState(1500);
  const [priority, setPriority] = useState(1);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rowStatus, setRowStatus] = useState<Record<string, string>>({});

  const totalKeys = apiKeys.length;
  const activeKeys = apiKeys.filter((k) => k.enabled && k.status === 'active').length;
  const errorKeys = apiKeys.filter((k) => k.status === 'error').length;

  function openAdd() {
    setEditing(null);
    setName('');
    setProvider('google_gemini');
    setApiKey('');
    setDailyLimit(1500);
    setPriority(1);
    setEnabled(true);
    setModalMsg(null);
    setModalOpen(true);
  }

  function openEdit(item: ApiKeyItem) {
    setEditing(item);
    setName(item.name);
    setProvider(item.provider);
    setApiKey('');
    setDailyLimit(item.dailyLimit ?? 1500);
    setPriority(item.priority);
    setEnabled(item.enabled);
    setModalMsg(null);
    setModalOpen(true);
  }

  async function handleTestInput() {
    if (!apiKey.trim()) {
      setModalMsg({ ok: false, text: 'Nhập API key trước khi kiểm tra.' });
      return;
    }
    setTesting(true);
    setModalMsg(null);
    try {
      const res = await api<{ ok: boolean; message: string }>('/seo-settings/api-keys/verify', {
        method: 'POST',
        body: JSON.stringify({ provider, apiKey: apiKey.trim() }),
      });
      setModalMsg({ ok: res.ok, text: res.message });
    } catch (err) {
      setModalMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi kiểm tra API key',
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setModalMsg({ ok: false, text: 'Vui lòng nhập tên API key.' });
      return;
    }
    if (!editing && !apiKey.trim()) {
      setModalMsg({ ok: false, text: 'Vui lòng nhập API key.' });
      return;
    }
    setSaving(true);
    setModalMsg(null);
    try {
      if (editing) {
        await api(`/seo-settings/api-keys/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: name.trim(),
            provider,
            dailyLimit,
            priority,
            enabled,
            ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          }),
        });
      } else {
        await api('/seo-settings/api-keys', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            provider,
            apiKey: apiKey.trim(),
            dailyLimit,
            priority,
            enabled,
          }),
        });
      }
      await onReload();
      setModalOpen(false);
    } catch (err) {
      setModalMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể lưu API key',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: ApiKeyItem) {
    try {
      await api(`/seo-settings/api-keys/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !item.enabled }),
      });
      await onReload();
    } catch (err) {
      setRowStatus((p) => ({
        ...p,
        [item.id]: err instanceof Error ? err.message : 'Không thể đổi trạng thái key',
      }));
    }
  }

  async function handleTestSaved(item: ApiKeyItem) {
    setRowStatus((p) => ({ ...p, [item.id]: 'Đang test...' }));
    try {
      const res = await api<{ ok: boolean; message: string }>(
        `/seo-settings/api-keys/${item.id}/test`,
        { method: 'POST' },
      );
      setRowStatus((p) => ({ ...p, [item.id]: res.message }));
      await onReload();
    } catch (err) {
      setRowStatus((p) => ({
        ...p,
        [item.id]: err instanceof Error ? err.message : 'Lỗi test key',
      }));
    }
  }

  async function handleDelete(item: ApiKeyItem) {
    if (!window.confirm(`Xóa API key "${item.name}"? Không thể hoàn tác.`)) return;
    try {
      await api(`/seo-settings/api-keys/${item.id}`, { method: 'DELETE' });
      await onReload();
    } catch (err) {
      setRowStatus((p) => ({
        ...p,
        [item.id]: err instanceof Error ? err.message : 'Không thể xóa API key',
      }));
    }
  }

  const selectedProviderMeta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0]!;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-white">API hệ thống</h2>
          <p className="mt-1 text-sm text-slate-400">
            Cấu hình khóa Google Gemini / OpenAI / Anthropic / DeepSeek để Content AI tự động chọn
            và rotation khi viết bài.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#00e676] px-4 py-2 text-sm font-bold text-slate-950 transition hover:brightness-110"
        >
          <span>+</span> Add key
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
          <div className="text-xs text-slate-400">Total keys</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{totalKeys}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
          <div className="text-xs text-emerald-300">Active keys</div>
          <div className="mt-1 text-2xl font-extrabold text-[#00e676]">{activeKeys}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
          <div className="text-xs text-slate-400">Daily quota pool</div>
          <div className="mt-1 text-2xl font-extrabold text-sky-300">
            {apiKeys.reduce((acc, k) => acc + (k.enabled ? (k.dailyLimit ?? 0) : 0), 0)}
          </div>
        </div>
        <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5">
          <div className="text-xs text-rose-300">Error keys</div>
          <div className="mt-1 text-2xl font-extrabold text-rose-400">{errorKeys}</div>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-white/10 bg-white/[0.04] text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Name / Provider</th>
              <th className="px-4 py-3">API key</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Daily limit</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Enabled</th>
              <th className="px-4 py-3 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {apiKeys.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                  Chưa có khóa nào — bấm <strong className="text-white">+ Add key</strong> để thêm
                  khóa đầu tiên.
                </td>
              </tr>
            ) : (
              apiKeys.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-white">{item.name}</div>
                    <div className="text-xs text-slate-400">{item.provider}</div>
                    {(rowStatus[item.id] || item.lastVerifyMessage) && (
                      <div className="mt-1 text-[11px] text-slate-400">
                        {rowStatus[item.id] || item.lastVerifyMessage}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{item.keyMasked}</td>
                  <td className="px-4 py-3 text-slate-200">{item.priority}</td>
                  <td className="px-4 py-3 text-slate-200">{item.dailyLimit ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                        item.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                        item.enabled ? 'bg-[#00e676]' : 'bg-slate-700'
                      }`}
                      aria-label="Toggle key"
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                          item.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleTestSaved(item)}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs text-slate-300">
        Khóa API được mã hóa AES-256-GCM trong bảng PostgreSQL{' '}
        <code className="text-emerald-300">seo_user_api_keys</code> trước khi lưu.
      </p>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white">
                {editing ? 'Cập nhật API key' : 'Add API key'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  API key name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Gemini Production"
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Provider <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        provider === p.id
                          ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  API key {!editing && <span className="text-rose-400">*</span>}
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={
                      editing
                        ? `Để trống nếu giữ key cũ (${editing.keyMasked})`
                        : selectedProviderMeta.placeholder
                    }
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleTestInput()}
                    disabled={testing}
                    className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                  >
                    {testing ? 'Testing...' : 'Test'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Daily limit
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Priority (1–10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={priority}
                    onChange={(e) =>
                      setPriority(Math.min(10, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-white">Enabled</div>
                  <div className="text-[11px] text-slate-400">Khóa này sẽ tham gia rotation</div>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#00e676]"
                />
              </label>

              {modalMsg && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    modalMsg.ok
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {modalMsg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : editing ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
