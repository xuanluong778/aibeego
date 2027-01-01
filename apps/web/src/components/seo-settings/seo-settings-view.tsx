'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, clearSession } from '@/lib/content-seo-api';
import { ApiKeysSection } from './api-keys-section';
import { KnowledgeBaseSection } from './knowledge-base-section';
import { PublishingSection } from './publishing-section';
import { WordPressPluginSection } from './wordpress-plugin-section';
import type { SeoSettingsBootstrap } from './types';

type SectionId =
  | 'account'
  | 'affiliate'
  | 'api-keys'
  | 'ai-provider'
  | 'ai-knowledge-base'
  | 'email-notifications'
  | 'publishing'
  | 'wordpress-plugin'
  | 'search-console'
  | 'system';

const SIDE_NAV: Array<{
  id: SectionId;
  ico: string;
  label: string;
  badge?: string;
}> = [
  { id: 'account', ico: '👤', label: 'Tài khoản' },
  { id: 'affiliate', ico: '🤝', label: 'Giới thiệu & Hoa hồng' },
  { id: 'api-keys', ico: '🔑', label: 'Khóa API' },
  { id: 'ai-provider', ico: '🤖', label: 'Nhà cung cấp AI' },
  { id: 'ai-knowledge-base', ico: '📚', label: 'AI Knowledge Base' },
  { id: 'email-notifications', ico: '✉️', label: 'Thông báo Email' },
  { id: 'publishing', ico: '🌐', label: 'Xuất bản' },
  { id: 'wordpress-plugin', ico: '🔌', label: 'WordPress Plugin' },
  { id: 'search-console', ico: 'G', label: 'Search Console', badge: 'PRO' },
  { id: 'system', ico: '⚙️', label: 'Hệ thống' },
];

const AI_PROVIDERS_LIST = [
  { id: 'auto', name: 'Tự động (Auto)', desc: 'Ưu tiên khóa cấu hình theo thứ tự ưu tiên' },
  { id: 'openai', name: 'OpenAI GPT', desc: 'GPT-4o / GPT-4o-mini' },
  { id: 'google_gemini', name: 'Google Gemini', desc: 'Gemini 2.5 Flash / Pro' },
  { id: 'anthropic', name: 'Anthropic Claude', desc: 'Claude Sonnet / Haiku' },
  { id: 'deepseek', name: 'DeepSeek', desc: 'DeepSeek Chat / Reasoner' },
  { id: 'openrouter', name: 'OpenRouter', desc: 'Multi-provider gateway' },
];

export function SeoSettingsView() {
  const router = useRouter();
  const [active, setActive] = useState<SectionId>('publishing');
  const [data, setData] = useState<SeoSettingsBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<{ msg: string; kind: 'ok' | 'error' } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddr, setEmailAddr] = useState('');
  const [emailDelay, setEmailDelay] = useState(120);

  const [sysSettings, setSysSettings] = useState({
    theme: 'dark',
    language: 'vi',
    launchOnStartup: false,
    batchSize: 5,
    maxRetries: 3,
    stuckTimeout: 30,
    defaultWordCount: 1000,
    autoSaveDraft: true,
    requireImageBeforePublish: false,
  });

  const [scPropertyUrl, setScPropertyUrl] = useState('');
  const [ga4MeasurementId, setGa4MeasurementId] = useState('');

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await api<SeoSettingsBootstrap>('/seo-settings/bootstrap');
      setData(res);
      setEmailEnabled(res.userSetting.emailNotifyEnabled ?? true);
      setEmailAddr(res.userSetting.emailNotifyAddress || res.user?.email || '');
      setEmailDelay(res.userSetting.emailNotifyDelaySeconds ?? 120);
      const sys = (res.userSetting.systemSettingsJson || {}) as Record<string, unknown>;
      setSysSettings({
        theme: String(sys.theme || 'dark'),
        language: String(sys.language || 'vi'),
        launchOnStartup: Boolean(sys.launchOnStartup),
        batchSize: Number(sys.batchSize ?? 5),
        maxRetries: Number(sys.maxRetries ?? 3),
        stuckTimeout: Number(sys.stuckTimeout ?? 30),
        defaultWordCount: Number(sys.defaultWordCount ?? 1000),
        autoSaveDraft: sys.autoSaveDraft !== false,
        requireImageBeforePublish: Boolean(sys.requireImageBeforePublish),
      });
      const sc = (res.userSetting.searchConsoleJson || {}) as Record<string, unknown>;
      setScPropertyUrl(String(sc.propertyUrl || ''));
      setGa4MeasurementId(String(sc.ga4MeasurementId || ''));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu Cài đặt');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => {
      const hash = window.location.hash.replace(/^#/, '') as SectionId;
      if (SIDE_NAV.some((item) => item.id === hash)) {
        setActive(hash);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  function selectSection(id: SectionId) {
    setActive(id);
    if (typeof window !== 'undefined') {
      const search = window.location.search || '?tab=websites';
      window.history.replaceState(null, '', `${window.location.pathname}${search}#${id}`);
    }
  }

  function showToast(msg: string, kind: 'ok' | 'error' = 'ok') {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setSaveToast({ msg, kind });
    toastTimer.current = setTimeout(() => setSaveToast(null), kind === 'error' ? 5000 : 2600);
  }

  /** Chạy thao tác lưu; lỗi từ API được hiển thị thay vì bị nuốt. */
  async function saveAction(fn: () => Promise<void>, okMsg: string) {
    try {
      await fn();
      await loadBootstrap();
      showToast(okMsg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu cấu hình', 'error');
      await loadBootstrap();
    }
  }

  async function savePreferences(patch: Record<string, unknown>, msg = 'Đã lưu cấu hình') {
    await saveAction(async () => {
      await api('/seo-settings/preferences', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    }, msg);
  }

  async function toggleMultiModel(next: boolean) {
    await saveAction(async () => {
      await api('/seo-settings/ai-provider', {
        method: 'PATCH',
        body: JSON.stringify({ pipelineMultiModel: next }),
      });
    }, 'Đã cập nhật Pipeline Multi-Model');
  }

  async function setDefaultProvider(providerId: string) {
    await saveAction(async () => {
      await api('/seo-settings/ai-provider', {
        method: 'PATCH',
        body: JSON.stringify({ defaultProvider: providerId }),
      });
    }, `Đã chọn nhà cung cấp AI: ${providerId}`);
  }

  function isProviderConfigured(providerId: string): boolean {
    if (!data) return false;
    if (providerId === 'auto') return true;
    const hasKey = data.apiKeys.some(
      (k) =>
        k.enabled &&
        (k.provider === providerId || (providerId === 'google_gemini' && k.provider === 'gemini')),
    );
    if (hasKey) return true;
    if (providerId === 'openai') return data.envProviders.openaiConfigured;
    if (providerId === 'google_gemini') return data.envProviders.geminiConfigured;
    if (providerId === 'anthropic') return data.envProviders.anthropicConfigured;
    if (providerId === 'deepseek') return data.envProviders.deepseekConfigured;
    return false;
  }

  const user = data?.user;
  const initials = (user?.name || user?.email || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto max-w-[1320px] pb-10">
      {saveToast && (
        <div
          role={saveToast.kind === 'error' ? 'alert' : 'status'}
          className={`fixed right-4 top-16 z-[100] max-w-[calc(100vw-2rem)] sm:max-w-sm rounded-xl border px-4 py-2.5 text-xs font-bold shadow-xl ${
            saveToast.kind === 'error'
              ? 'border-rose-400/50 bg-rose-950/95 text-rose-200'
              : 'border-emerald-400/50 bg-emerald-950/95 text-emerald-200'
          }`}
        >
          {saveToast.kind === 'error' ? '✕' : '✓'} {saveToast.msg}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          aria-label="Mục cài đặt"
          className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-4 lg:sticky lg:top-4"
        >
          <h1 className="text-lg font-extrabold text-[#00e676]">Cài đặt</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Cấu hình AI, khóa API, website xuất bản, Knowledge Base và tùy chọn Content AI.
          </p>
          <nav className="mt-4 flex flex-col gap-1">
            {SIDE_NAV.map((item) => {
              const isSelected = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                    isSelected
                      ? 'border-[#00e676]/60 bg-[#00e676]/12 text-[#00e676]'
                      : 'border-transparent text-slate-200 hover:border-[#00e676]/25 hover:bg-[#00e676]/5 hover:text-[#00e676]'
                  }`}
                >
                  <span className="w-5 text-center text-sm">{item.ico}</span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-gradient-to-r from-amber-500 to-orange-600 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 space-y-6">
          {loading && (
            <div className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 text-sm text-slate-400">
              Đang tải dữ liệu Cài đặt...
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
              {error}
            </div>
          )}

          {!loading && data && active === 'account' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6">
              <h2 className="text-lg font-extrabold text-white">Account</h2>
              <p className="mt-1 text-sm text-slate-400">
                Thông tin tài khoản và gói dịch vụ hiện tại trên SiteAuto.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-lg font-extrabold text-[#00e676]">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold text-white">
                    {user?.name || 'Thành viên SiteAuto'}
                  </div>
                  <div className="truncate text-sm text-slate-400">{user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearSession();
                    router.push('/login');
                  }}
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                >
                  Log out
                </button>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">Subscription Plan</h3>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-[#00e676]">
                    {user?.plan || 'FREE'} · {user?.subscriptionStatus || 'INACTIVE'}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#080e1a] p-3">
                    <div className="text-xs text-slate-400">Vai trò</div>
                    <div className="mt-1 font-semibold text-white">{user?.role}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#080e1a] p-3">
                    <div className="text-xs text-slate-400">Hết hạn</div>
                    <div className="mt-1 font-semibold text-white">
                      {user?.subscriptionEndsAt
                        ? new Date(user.subscriptionEndsAt).toLocaleDateString('vi-VN')
                        : user?.trialEndsAt
                          ? `Trial đến ${new Date(user.trialEndsAt).toLocaleDateString('vi-VN')}`
                          : 'Không giới hạn'}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                  <div>
                    <div className="text-sm font-bold text-white">Nâng cấp gói SiteAuto</div>
                    <div className="text-xs text-slate-300">
                      Mở rộng giới hạn website, Landing Page &amp; Content AI không giới hạn.
                    </div>
                  </div>
                  <Link
                    href="/dashboard/billing"
                    className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
                  >
                    Xem bảng giá
                  </Link>
                </div>
              </div>
            </section>
          )}

          {!loading && data && active === 'affiliate' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 text-center">
              <h2 className="text-lg font-extrabold text-white">Giới thiệu &amp; Hoa hồng</h2>
              <p className="mt-1 text-sm text-slate-400">
                Quản lý link giới thiệu, thống kê click và yêu cầu rút hoa hồng ngay trên hệ thống
                Affiliate của SiteAuto.
              </p>
              <Link
                href="/dashboard/affiliate"
                className="mt-5 inline-flex rounded-xl bg-[#00e676] px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-110"
              >
                Mở trang Giới thiệu &amp; Hoa hồng →
              </Link>
            </section>
          )}

          {!loading && data && active === 'api-keys' && (
            <ApiKeysSection apiKeys={data.apiKeys} onReload={loadBootstrap} />
          )}

          {!loading && data && active === 'ai-provider' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div>
                  <div className="text-sm font-bold text-white">Pipeline Multi-Model</div>
                  <div className="text-xs text-slate-400">
                    Cho phép mỗi bước (Outline, Viết bài, SEO Audit) sử dụng model phù hợp nhất.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleMultiModel(!data.providerPref.pipelineMultiModel)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    data.providerPref.pipelineMultiModel ? 'bg-[#00e676]' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      data.providerPref.pipelineMultiModel ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <h2 className="text-base font-extrabold text-white">Provider Mode</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {AI_PROVIDERS_LIST.map((p) => {
                    const isSelected = data.providerPref.defaultProvider === p.id;
                    const configured = isProviderConfigured(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => void setDefaultProvider(p.id)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          isSelected
                            ? 'border-[#00e676] bg-emerald-500/12'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">{p.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              configured
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-700/60 text-slate-400'
                            }`}
                          >
                            {configured ? 'Sẵn sàng' : 'Chưa cấu hình'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-400">{p.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Hệ thống ưu tiên khóa API bạn cấu hình trong mục{' '}
                <button
                  type="button"
                  onClick={() => selectSection('api-keys')}
                  className="text-sky-300 underline"
                >
                  Khóa API
                </button>
                , hoặc tự fallback sang khóa môi trường `.env` trên server.
              </p>
            </section>
          )}

          {!loading && data && active === 'ai-knowledge-base' && (
            <KnowledgeBaseSection knowledgeBases={data.knowledgeBases} onReload={loadBootstrap} />
          )}

          {!loading && data && active === 'email-notifications' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-white">Thông báo Email</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Nhận thông báo khi chiến dịch viết hàng loạt hoàn tất hoặc khi có lỗi xuất bản
                  WordPress.
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div>
                  <div className="text-sm font-bold text-white">Bật thông báo qua Email</div>
                  <div className="text-xs text-slate-400">
                    Gửi báo cáo tự động vào hòm thư nhận thông báo.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !emailEnabled;
                    setEmailEnabled(next);
                    void savePreferences({ emailNotifyEnabled: next });
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    emailEnabled ? 'bg-[#00e676]' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      emailEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Email nhận thông báo
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="email"
                    value={emailAddr}
                    onChange={(e) => setEmailAddr(e.target.value)}
                    className="min-w-[240px] flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <button
                    type="button"
                    onClick={() => void savePreferences({ emailNotifyAddress: emailAddr })}
                    className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    Lưu Email
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs font-semibold text-slate-300">
                  Thời gian chờ gom thông báo
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    [0, 'Ngay', '0 phút'],
                    [120, '2 phút', 'Mặc định'],
                    [300, '5 phút', 'Gom lô'],
                    [600, '10 phút', 'Tiết kiệm'],
                  ].map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setEmailDelay(Number(val));
                        void savePreferences({ emailNotifyDelaySeconds: Number(val) });
                      }}
                      className={`rounded-xl border p-3 text-left transition ${
                        emailDelay === Number(val)
                          ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                          : 'border-white/10 bg-[#080e1a] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-sm font-bold">{title}</div>
                      <div className="text-[11px] opacity-75">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {!loading && data && active === 'publishing' && (
            <PublishingSection
              sites={data.publishingSites}
              onReload={loadBootstrap}
              onOpenPluginTab={() => selectSection('wordpress-plugin')}
            />
          )}

          {!loading && data && active === 'wordpress-plugin' && (
            <WordPressPluginSection
              data={data}
              onReload={loadBootstrap}
              onOpenPublishing={() => selectSection('publishing')}
            />
          )}

          {!loading && data && active === 'search-console' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">Search Console</h2>
                <span className="rounded bg-gradient-to-r from-amber-500 to-orange-600 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                  PRO
                </span>
              </div>
              <p className="text-sm text-slate-400">
                Cấu hình Google Search Console Property và GA4 Measurement ID cho báo cáo SEO của
                Content AI.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Search Console Property URL
                  </label>
                  <input
                    value={scPropertyUrl}
                    onChange={(e) => setScPropertyUrl(e.target.value)}
                    placeholder="sc-domain:example.com hoặc https://example.com/"
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    GA4 Measurement ID
                  </label>
                  <input
                    value={ga4MeasurementId}
                    onChange={(e) => setGa4MeasurementId(e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void savePreferences({
                    searchConsoleJson: {
                      propertyUrl: scPropertyUrl.trim(),
                      ga4MeasurementId: ga4MeasurementId.trim(),
                    },
                  })
                }
                className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
              >
                Lưu Search Console
              </button>
            </section>
          )}

          {!loading && data && active === 'system' && (
            <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-white">System</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Cấu hình giao diện workspace Content AI, ngôn ngữ và tham số xử lý hàng loạt.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 text-xs font-semibold text-slate-300">Display language</div>
                <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                  {(
                    [
                      ['vi', 'Tiếng Việt', 'VI'],
                      ['en', 'English', 'EN'],
                    ] as const
                  ).map(([code, label, short]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSysSettings((p) => ({ ...p, language: code }))}
                      className={`rounded-xl border p-3 text-left ${
                        sysSettings.language === code
                          ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                          : 'border-white/10 bg-[#080e1a] text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-bold">{label}</div>
                      <div className="text-[11px] opacity-75">{short}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-3 text-sm font-bold text-white">Processing defaults</div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Số từ mặc định</label>
                    <input
                      type="number"
                      min={300}
                      max={10000}
                      step={50}
                      value={sysSettings.defaultWordCount}
                      onChange={(e) =>
                        setSysSettings((p) => ({
                          ...p,
                          defaultWordCount: Number(e.target.value) || 1000,
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Batch size</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={sysSettings.batchSize}
                      onChange={(e) =>
                        setSysSettings((p) => ({
                          ...p,
                          batchSize: Number(e.target.value) || 5,
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Max retries</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={sysSettings.maxRetries}
                      onChange={(e) =>
                        setSysSettings((p) => ({
                          ...p,
                          maxRetries:
                            e.target.value === '' ? 3 : Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      Stuck timeout (phút)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={sysSettings.stuckTimeout}
                      onChange={(e) =>
                        setSysSettings((p) => ({
                          ...p,
                          stuckTimeout: Number(e.target.value) || 30,
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={sysSettings.autoSaveDraft}
                      onChange={(e) =>
                        setSysSettings((p) => ({ ...p, autoSaveDraft: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#00e676]"
                    />
                    Tự động lưu nháp khi chỉnh sửa bài viết
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={sysSettings.requireImageBeforePublish}
                      onChange={(e) =>
                        setSysSettings((p) => ({
                          ...p,
                          requireImageBeforePublish: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#00e676]"
                    />
                    Bắt buộc có ảnh trước khi đăng WordPress
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void savePreferences({ systemSettingsJson: sysSettings })}
                className="rounded-xl bg-[#00e676] px-5 py-2.5 text-xs font-bold text-slate-950 hover:brightness-110"
              >
                Lưu cấu hình hệ thống
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
