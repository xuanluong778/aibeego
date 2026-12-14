'use client';

import { useState } from 'react';
import { PluginStatusBadge } from './plugin-status-badge';
import { api, getContentSeoApiBaseUrl } from '@/lib/content-seo-api';
import type { PublishingSiteItem, SeoSettingsBootstrap } from './types';

type PairedWpSite = {
  connectionId: number;
  siteId: string;
  domain: string;
  seoPlugin?: string;
  pluginVersion?: string;
  pairedAt: string;
  revokedAt?: string;
  siteUrl?: string;
};

type PendingCode = {
  code: string;
  expiresAt: string;
  createdAt: string;
};

export function WordPressPluginSection({
  data,
  onReload,
  onOpenPublishing,
}: {
  data: SeoSettingsBootstrap;
  onReload: () => Promise<void>;
  onOpenPublishing: () => void;
}) {
  const pkg = data.wpPluginPackage ?? {
    version: '1.5.2',
    filename: 'maz-seo.zip',
    downloadUrl: '/api/v1/wordpress-plugin/download',
    apiDownloadUrl: '/api/v1/wordpress-plugin/download',
  };

  const wpSites: PublishingSiteItem[] = (data.publishingSites ?? []).filter(
    (s) => (s.platform || 'wordpress') === 'wordpress',
  );
  const wpCfg = (data.userSetting?.wpPluginConfigJson ?? {}) as {
    pairedSites?: PairedWpSite[];
    pendingCodes?: PendingCode[];
  };
  const pairedSites = (wpCfg.pairedSites ?? []).filter((p) => !p.revokedAt);
  const pendingCodes = wpCfg.pendingCodes ?? [];

  const [generatingCode, setGeneratingCode] = useState(false);
  const [latestCode, setLatestCode] = useState<{ code: string; expiresAt: string } | null>(
    pendingCodes[0] ? { code: pendingCodes[0].code, expiresAt: pendingCodes[0].expiresAt } : null,
  );
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const serverOrigin = getContentSeoApiBaseUrl().replace(/\/api\/v1\/?$/, '');

  async function handleGenerateCode() {
    setGeneratingCode(true);
    setFeedback(null);
    try {
      const res = await api<{ ok: boolean; code: string; expiresAt: string }>(
        '/wordpress-plugin/pairing-code',
        { method: 'POST' },
      );
      setLatestCode({ code: res.code, expiresAt: res.expiresAt });
      setFeedback({ ok: true, text: `Đã tạo mã ghép nối ${res.code} (hiệu lực 15 phút).` });
      await onReload();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể tạo mã ghép nối',
      });
    } finally {
      setGeneratingCode(false);
    }
  }

  async function handleRecheckSite(siteId: string) {
    setCheckingId(siteId);
    setFeedback(null);
    try {
      const res = await api<{ ok: boolean; message: string; pluginInstalled?: boolean }>(
        `/seo-settings/publishing-sites/${siteId}/verify`,
        { method: 'POST' },
      );
      setFeedback({ ok: res.ok, text: res.message });
      await onReload();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Kiểm tra plugin thất bại',
      });
    } finally {
      setCheckingId(null);
    }
  }

  async function revokePairing(siteId: string) {
    setCheckingId(siteId);
    setFeedback(null);
    try {
      await api(`/wordpress-plugin/connections/${siteId}/revoke`, { method: 'POST' });
      setFeedback({
        ok: true,
        text: 'Đã thu hồi khóa kết nối. Muốn dùng lại, hãy tạo mã ghép nối mới.',
      });
      await onReload();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thu hồi được kết nối.',
      });
    } finally {
      setCheckingId(null);
    }
  }

  function copyText(label: string, val: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(val);
      setCopied(label);
      setTimeout(() => setCopied(null), 1800);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-extrabold text-white">WordPress Plugin (MAZ SEO)</h2>
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-[#00e676]">
              Gói cài đặt · v{pkg.version}
            </span>
          </div>
          <a
            href={pkg.downloadUrl}
            download={pkg.filename}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 transition"
          >
            <span>⬇</span>
            <span>Tải plugin ({pkg.filename})</span>
          </a>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          Plugin <strong className="text-white">MAZ SEO</strong> (
          <code className="text-emerald-300">maz-seo</code>) đồng bộ trực tiếp chuẩn SEO (
          <strong className="text-emerald-300">Rank Math, Yoast SEO, All in One SEO</strong> hoặc{' '}
          <strong className="text-emerald-300">OpenGraph &amp; Schema JSON-LD</strong> tích hợp
          sẵn), tự tải ảnh đại diện về Media Library và tương thích trực tiếp với{' '}
          <strong className="text-white">Application Password</strong> &amp;{' '}
          <strong className="text-white">HMAC API v1</strong> của hệ thống.
        </p>
        <p className="text-xs leading-relaxed text-slate-400">
          Đang dùng plugin cũ (<code className="text-slate-300">seoauto-seo-helper</code> hoặc{' '}
          <code className="text-slate-300">siteauto-post</code>)? Chỉ cần cài và kích hoạt{' '}
          <strong className="text-slate-200">MAZ SEO</strong> — bản mới sẽ tự chuyển dữ liệu, giữ
          bài viết và tắt plugin cũ an toàn. Kết nối từ dịch vụ khác cần mã ghép nối mới.
        </p>

        <div
          className="rounded-xl border border-emerald-500/30 p-4 text-sm text-slate-200"
          aria-label="Hạn mức bài SEO"
        >
          <strong>
            {data.articleQuota?.admin
              ? 'Admin · Đầy đủ quyền, không giới hạn bài viết'
              : data.articleQuota?.allowed
                ? `${data.articleQuota.plan} · ${data.articleQuota.used}/${data.articleQuota.limit} bài SEO trong tháng`
                : 'Ghép nối và kích hoạt gói để dùng Content SEO'}
          </strong>
          <p className="mt-1 text-xs text-slate-400">
            Basic 30 · Pro 120 · VIP 500 bài/tháng. Dùng chung theo tổ chức; đặt lại đầu tháng theo
            giờ Việt Nam. Bài lỗi không tính, viết lại toàn bài tính một lượt.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Marketingautoaz.com: web chính · Aibeego.com: web test.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="font-bold text-white">1. Tải gói cài đặt ZIP</div>
            <p className="mt-1 text-slate-400">
              Bấm nút <strong className="text-slate-200">Tải plugin</strong> để tải file{' '}
              <code className="text-emerald-300">{pkg.filename}</code>.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="font-bold text-white">2. Upload vào WordPress</div>
            <p className="mt-1 text-slate-400">
              Vào{' '}
              <strong className="text-slate-200">
                WP Admin → Plugins → Add New → Upload Plugin
              </strong>
              , chọn file ZIP rồi bấm{' '}
              <strong className="text-slate-200">Install Now → Activate</strong>.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="font-bold text-white">3. Kết nối tự động</div>
            <p className="mt-1 text-slate-400">
              Quay lại mục <strong className="text-slate-200">Xuất bản → WordPress</strong> và bấm{' '}
              <strong className="text-slate-200">Kiểm tra &amp; Tải danh mục</strong> để nhận{' '}
              <span className="text-emerald-300 font-semibold">kết quả xác minh plugin</span>.
            </p>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">
              Trạng thái Plugin trên các site WordPress
            </h3>
            <p className="text-xs text-slate-400">
              Kiểm tra plugin <code className="text-slate-300">maz-seo</code> trên danh sách website
              đã kết nối.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPublishing}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            Quản lý site ở mục Xuất bản →
          </button>
        </div>

        {wpSites.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center text-xs text-slate-400">
            Chưa có website WordPress nào được kết nối. Hãy thêm site trong mục{' '}
            <button
              type="button"
              onClick={onOpenPublishing}
              className="font-bold text-[#00e676] hover:underline"
            >
              Xuất bản → WordPress
            </button>
            .
          </div>
        ) : (
          <div className="space-y-2.5">
            {wpSites.map((site) => (
              <div
                key={site.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{site.name}</span>
                    {site.status === 'connected' && (
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        ✓ Kết nối WordPress
                      </span>
                    )}
                    <PluginStatusBadge site={site} />
                  </div>
                  <div className="mt-0.5 truncate text-xs text-sky-300">{site.siteUrl}</div>
                </div>
                <button
                  type="button"
                  disabled={checkingId === site.id}
                  onClick={() => void handleRecheckSite(site.id)}
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  {checkingId === site.id ? 'Đang kiểm tra...' : 'Kiểm tra Plugin'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">
              Ghép nối nhanh bằng mã (SA-XXXX-XXXX)
            </h3>
            <p className="text-xs text-slate-400">
              Tùy chọn dùng trong WP Admin → MAZ SEO → Kết nối khi không muốn dùng Application
              Password.
            </p>
          </div>
          <button
            type="button"
            disabled={generatingCode}
            onClick={() => void handleGenerateCode()}
            className="rounded-xl bg-white/10 border border-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-50"
          >
            {generatingCode ? 'Đang tạo mã...' : '+ Tạo mã ghép nối'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-white/10 bg-[#080e1a] p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-slate-400">URL máy chủ MAZ SEO API</div>
              <div className="mt-1 truncate font-mono font-semibold text-sky-300">
                {serverOrigin}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText('api', serverOrigin)}
              className="shrink-0 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              {copied === 'api' ? 'Đã chép' : 'Copy'}
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080e1a] p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-slate-400">Mã ghép nối hiện tại</div>
              <div className="mt-1 font-mono font-bold text-sm text-[#00e676]">
                {latestCode ? latestCode.code : 'Chưa tạo mã'}
              </div>
            </div>
            {latestCode && (
              <button
                type="button"
                onClick={() => copyText('code', latestCode.code)}
                className="shrink-0 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
              >
                {copied === 'code' ? 'Đã chép' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        {pairedSites.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Site đã ghép nối qua HMAC ({pairedSites.length})
            </div>
            {pairedSites.map((ps) => (
              <div
                key={ps.siteId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-white">{ps.siteUrl || ps.domain}</span>
                <span className="text-emerald-300">
                  Đã ghép nối · chưa xác minh hoạt động
                  {ps.pluginVersion ? ` · v${ps.pluginVersion}` : ''}
                </span>
                <button
                  type="button"
                  disabled={checkingId === ps.siteId}
                  onClick={() => void revokePairing(ps.siteId)}
                  className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-rose-300 disabled:opacity-50"
                >
                  {checkingId === ps.siteId ? 'Đang thu hồi...' : 'Thu hồi kết nối'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
