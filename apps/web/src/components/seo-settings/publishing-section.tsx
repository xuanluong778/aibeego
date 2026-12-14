'use client';

import { PluginStatusBadge } from './plugin-status-badge';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/content-seo-api';
import type { PublishingSiteItem } from './types';

const PLATFORMS = [
  {
    id: 'wordpress',
    label: 'WordPress',
    desc: 'Kết nối website WordPress bằng Application Password hoặc MAZ SEO Plugin để đăng bài và đồng bộ SEO tự động.',
  },
  {
    id: 'haravan',
    label: 'Haravan',
    desc: 'Kết nối cửa hàng Haravan bằng API Access Token & Blog ID (quyền com.read_contents, com.write_contents).',
  },
  {
    id: 'shopify',
    label: 'Shopify',
    desc: 'Kết nối cửa hàng Shopify Admin API (read_content, write_content) để tải Blog và đăng bài tự động.',
  },
  {
    id: 'sapo',
    label: 'Sapo',
    desc: 'Kết nối cửa hàng Sapo bằng API Access Token & Blog ID để đồng bộ Blog và đăng bài tự động.',
  },
  {
    id: 'webflow',
    label: 'Webflow',
    desc: 'Kết nối Webflow CMS Data API v2 bằng API Token (cms:read, cms:write) và Collection ID.',
  },
  {
    id: 'wix',
    label: 'Wix',
    desc: 'Kết nối Wix Blog API bằng Site ID và API Key / Access Token.',
  },
  {
    id: 'webcake',
    label: 'Webcake',
    desc: 'Kết nối cửa hàng Webcake Storecake bằng API Key / Access Token.',
  },
  {
    id: 'other',
    label: 'Website khác',
    desc: 'Lưu URL website để quản lý và cấu hình thông tin tích hợp tùy chọn.',
  },
];

type PlatformFieldMeta = {
  urlLabel: string;
  urlPlaceholder: string;
  namePlaceholder: string;
  secondaryLabel: string;
  secondaryPlaceholder: string;
  secondaryRequired?: boolean;
  secondaryNumeric?: boolean;
  credentialLabel: string;
  credentialPlaceholder: string;
  credentialRequired: boolean;
  testButtonLabel: string;
  verifyCardButtonLabel: string;
  secondaryBadgePrefix?: string;
  hintTitle: string;
  hintItems: string[];
  apiEndpointNote?: string;
};

const PLATFORM_FIELDS: Record<string, PlatformFieldMeta> = {
  wordpress: {
    urlLabel: 'Website URL *',
    urlPlaceholder: 'https://your-site.com',
    namePlaceholder: 'VD: Website Chính',
    secondaryLabel: 'Tên đăng nhập (WP user)',
    secondaryPlaceholder: 'WordPress username',
    credentialLabel: 'Application Password',
    credentialPlaceholder: 'Tạo trong WP → Users → Profile → Application Passwords',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối',
    verifyCardButtonLabel: 'Kiểm tra & Tải danh mục',
    hintTitle: 'Chuẩn bị kết nối WordPress:',
    hintItems: [
      'Website URL (bật Permalink chuẩn và mở WordPress REST API).',
      'Username tài khoản WordPress có quyền đăng bài.',
      'Application Password (tạo tại WP Admin → Users → Profile → Application Passwords).',
    ],
  },
  haravan: {
    urlLabel: 'Tên miền cửa hàng Haravan *',
    urlPlaceholder: 'https://ten-cua-hang.myharavan.com',
    namePlaceholder: 'VD: Cửa hàng Haravan',
    secondaryLabel: 'Blog ID (ID danh mục blog cần đăng)',
    secondaryPlaceholder: 'VD: 1000123456 (để trống để tự tải danh sách Blog)',
    secondaryNumeric: true,
    credentialLabel: 'API Access Token',
    credentialPlaceholder: 'Nhập Haravan API Access Token (Bearer)',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối & Tải Blog',
    verifyCardButtonLabel: 'Kiểm tra & Tải Blog',
    secondaryBadgePrefix: 'Blog ID',
    hintTitle: 'Chuẩn bị kết nối Haravan bằng API:',
    hintItems: [
      'Tên miền cửa hàng Haravan (VD: https://shop.myharavan.com hoặc tên miền riêng).',
      'API Access Token có quyền đọc & ghi nội dung: com.read_contents, com.write_contents.',
      'Blog ID (ID danh mục blog cần đăng — để trống để tự tải danh sách Blog từ API).',
    ],
    apiEndpointNote: 'POST https://apis.haravan.com/web/blogs/{blog_id}/articles.json',
  },
  shopify: {
    urlLabel: 'Tên miền cửa hàng Shopify *',
    urlPlaceholder: 'https://your-store.myshopify.com',
    namePlaceholder: 'VD: Shopify Store',
    secondaryLabel: 'Blog ID mặc định (tùy chọn)',
    secondaryPlaceholder: 'VD: 82123456789 (để trống để tự tải danh sách Blog)',
    secondaryNumeric: true,
    credentialLabel: 'Admin API Access Token',
    credentialPlaceholder: 'Nhập Shopify Admin API Access Token (shpat_...)',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối & Tải Blog',
    verifyCardButtonLabel: 'Kiểm tra & Tải Blog',
    secondaryBadgePrefix: 'Blog ID',
    hintTitle: 'Chuẩn bị kết nối Shopify Admin API:',
    hintItems: [
      'Tên miền cửa hàng Shopify (dạng https://your-store.myshopify.com).',
      'Admin API Access Token (shpat_...) có quyền read_content, write_content.',
      'Blog ID mặc định (tùy chọn — để trống để tự tải danh sách Blog).',
    ],
    apiEndpointNote: 'POST https://{shop}/admin/api/2024-10/blogs/{blog_id}/articles.json',
  },
  sapo: {
    urlLabel: 'Tên miền cửa hàng Sapo *',
    urlPlaceholder: 'https://your-store.mysapo.net',
    namePlaceholder: 'VD: Cửa hàng Sapo',
    secondaryLabel: 'Blog ID (ID danh mục blog cần đăng)',
    secondaryPlaceholder: 'VD: 123456 (để trống để tự tải danh sách Blog)',
    secondaryNumeric: true,
    credentialLabel: 'API Access Token (X-Sapo-Access-Token)',
    credentialPlaceholder: 'Nhập Sapo API Access Token',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối & Tải Blog',
    verifyCardButtonLabel: 'Kiểm tra & Tải Blog',
    secondaryBadgePrefix: 'Blog ID',
    hintTitle: 'Chuẩn bị kết nối Sapo bằng API:',
    hintItems: [
      'Tên miền cửa hàng Sapo (VD: https://your-store.mysapo.net).',
      'API Access Token có quyền đọc và ghi nội dung (read_content, write_content).',
      'Blog ID (tùy chọn — để trống để tự tải danh sách Blog).',
    ],
    apiEndpointNote: 'POST https://{shop}/admin/blogs/{blog_id}/articles.json',
  },
  webflow: {
    urlLabel: 'Website URL *',
    urlPlaceholder: 'https://your-site.webflow.io',
    namePlaceholder: 'VD: Webflow Blog',
    secondaryLabel: 'Collection ID (CMS Blog) *',
    secondaryPlaceholder: 'VD: 65f1a2b3c4d5e6f7a8b9c0d1',
    secondaryRequired: true,
    credentialLabel: 'Webflow API Token (Bearer)',
    credentialPlaceholder: 'Nhập Webflow Site API Token (cms:read, cms:write)',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối CMS',
    verifyCardButtonLabel: 'Kiểm tra kết nối CMS',
    secondaryBadgePrefix: 'Collection',
    hintTitle: 'Chuẩn bị kết nối Webflow CMS API v2:',
    hintItems: [
      'Website URL của dự án Webflow.',
      'Collection ID của Blog Collection cần đăng bài.',
      'Webflow API Token có quyền cms:read và cms:write.',
    ],
    apiEndpointNote: 'POST https://api.webflow.com/v2/collections/{collection_id}/items',
  },
  wix: {
    urlLabel: 'Website URL *',
    urlPlaceholder: 'https://your-site.wixsite.com/blog',
    namePlaceholder: 'VD: Wix Blog',
    secondaryLabel: 'Wix Site ID *',
    secondaryPlaceholder: 'Nhập Wix Site ID (wix-site-id)',
    secondaryRequired: true,
    credentialLabel: 'Wix API Key / Access Token',
    credentialPlaceholder: 'Nhập Wix API Key (header Authorization)',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối Wix',
    verifyCardButtonLabel: 'Kiểm tra & Tải danh mục',
    secondaryBadgePrefix: 'Site ID',
    hintTitle: 'Chuẩn bị kết nối Wix Blog API:',
    hintItems: [
      'Website URL của trang Wix.',
      'Wix Site ID (tìm trong Wix Dashboard URL hoặc API Keys settings).',
      'Wix API Key / Access Token có quyền Wix Blog.',
    ],
    apiEndpointNote: 'POST https://www.wixapis.com/blog/v3/draft-posts',
  },
  webcake: {
    urlLabel: 'Website URL / Storecake Domain *',
    urlPlaceholder: 'https://your-shop.webcake.io',
    namePlaceholder: 'VD: Webcake Store',
    secondaryLabel: 'Site ID / Blog ID (tùy chọn)',
    secondaryPlaceholder: 'Nhập Site ID hoặc Blog ID (nếu có)',
    credentialLabel: 'API Key / Access Token',
    credentialPlaceholder: 'Nhập Webcake Storecake API Key / Access Token',
    credentialRequired: true,
    testButtonLabel: 'Kiểm tra kết nối',
    verifyCardButtonLabel: 'Kiểm tra kết nối',
    secondaryBadgePrefix: 'ID',
    hintTitle: 'Chuẩn bị kết nối Webcake:',
    hintItems: [
      'URL website hoặc tên miền Storecake Webcake.',
      'API Key / Access Token lấy từ trang quản trị Webcake.',
      'Site ID / Blog ID (tùy chọn).',
    ],
  },
  other: {
    urlLabel: 'Website URL *',
    urlPlaceholder: 'https://your-site.com',
    namePlaceholder: 'VD: Website Công ty',
    secondaryLabel: 'Endpoint API / Ghi chú tích hợp (tùy chọn)',
    secondaryPlaceholder: 'VD: https://api.your-site.com/articles (không bắt buộc)',
    credentialLabel: 'API Key / Token (tùy chọn)',
    credentialPlaceholder: 'Để trống nếu chỉ lưu URL để đăng thủ công',
    credentialRequired: false,
    testButtonLabel: 'Kiểm tra URL',
    verifyCardButtonLabel: 'Kiểm tra URL',
    hintTitle: 'Lưu website nền tảng khác:',
    hintItems: [
      'Nhập Tên gợi nhớ và Website URL để đồng bộ danh sách website mục tiêu.',
      'API Key / Endpoint là tùy chọn (không bắt buộc nếu xuất bản thủ công).',
    ],
  },
};

const SITE_SYNC_STORAGE_KEY = 'siteauto_publishing_sites_sync';
const SITE_SYNC_CHANNEL = 'siteauto_publishing_sites';

function notifyPublishingSitesChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SITE_SYNC_STORAGE_KEY, String(Date.now()));
    window.dispatchEvent(new Event('siteauto:publishing-sites-updated'));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SITE_SYNC_CHANNEL);
      ch.postMessage({ updatedAt: Date.now() });
      ch.close();
    }
  } catch {
    /* ignore */
  }
}

export function PublishingSection({
  sites,
  onReload,
  onOpenPluginTab,
}: {
  sites: PublishingSiteItem[];
  onReload: () => Promise<void>;
  onOpenPluginTab?: () => void;
}) {
  const [platformTab, setPlatformTab] = useState('wordpress');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PublishingSiteItem | null>(null);
  const [name, setName] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [username, setUsername] = useState('');
  const [credential, setCredential] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [siteMsg, setSiteMsg] = useState<Record<string, string>>({});
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [modalOpen]);

  function trapDialogKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]',
      ) ?? [],
    );
    const first = items[0],
      last = items.at(-1);
    if (
      e.shiftKey &&
      (document.activeElement === first || document.activeElement === dialogRef.current)
    ) {
      e.preventDefault();
      last?.focus();
    } else if (
      !e.shiftKey &&
      (document.activeElement === last || document.activeElement === dialogRef.current)
    ) {
      e.preventDefault();
      first?.focus();
    }
  }

  const activePlatformMeta = PLATFORMS.find((p) => p.id === platformTab) ?? PLATFORMS[0]!;
  const activeFields = PLATFORM_FIELDS[platformTab] ?? PLATFORM_FIELDS.wordpress!;
  const filteredSites = sites.filter((s) => (s.platform || 'wordpress') === platformTab);

  function openAdd() {
    setEditing(null);
    setName('');
    setSiteUrl('');
    setUsername('');
    setCredential('');
    setTestFeedback(null);
    setShowPass(false);
    setModalOpen(true);
  }

  function openEdit(site: PublishingSiteItem) {
    setEditing(site);
    setPlatformTab(site.platform || 'wordpress');
    setName(site.name);
    setSiteUrl(site.siteUrl);
    setUsername(site.username ?? '');
    setCredential('');
    setTestFeedback(null);
    setShowPass(false);
    setModalOpen(true);
  }

  async function handleTestConnection() {
    if (!siteUrl.trim()) {
      setTestFeedback({
        ok: false,
        text: `Nhập ${activeFields.urlLabel.replace(/\s*\*$/, '')} trước khi kiểm tra.`,
      });
      return;
    }
    if (activeFields.secondaryRequired && !username.trim()) {
      setTestFeedback({
        ok: false,
        text: `Vui lòng nhập ${activeFields.secondaryLabel.replace(/\s*\*$/, '')}.`,
      });
      return;
    }
    if (activeFields.secondaryNumeric && username.trim() && !/^\d+$/.test(username.trim())) {
      setTestFeedback({
        ok: false,
        text: 'Blog ID phải là chuỗi số (VD: 1000123456) hoặc để trống để tự tải.',
      });
      return;
    }
    if (
      activeFields.credentialRequired &&
      !editing &&
      !credential.trim() &&
      platformTab !== 'wordpress'
    ) {
      setTestFeedback({
        ok: false,
        text: `Vui lòng nhập ${activeFields.credentialLabel} trước khi kiểm tra kết nối.`,
      });
      return;
    }
    setTesting(true);
    setTestFeedback(null);
    try {
      const res = await api<{ ok: boolean; message: string }>(
        '/seo-settings/publishing-sites/test-connection',
        {
          method: 'POST',
          body: JSON.stringify({
            platform: platformTab,
            siteUrl: siteUrl.trim(),
            username: username.trim() || undefined,
            credential: credential.trim() || undefined,
          }),
        },
      );
      setTestFeedback({ ok: res.ok, text: res.message });
    } catch (err) {
      setTestFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi kết nối',
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !siteUrl.trim()) {
      setTestFeedback({
        ok: false,
        text: `Tên gợi nhớ và ${activeFields.urlLabel.replace(/\s*\*$/, '')} là bắt buộc.`,
      });
      return;
    }
    if (activeFields.secondaryRequired && !username.trim()) {
      setTestFeedback({
        ok: false,
        text: `Vui lòng nhập ${activeFields.secondaryLabel.replace(/\s*\*$/, '')}.`,
      });
      return;
    }
    if (activeFields.secondaryNumeric && username.trim() && !/^\d+$/.test(username.trim())) {
      setTestFeedback({
        ok: false,
        text: 'Blog ID phải là chuỗi số (VD: 1000123456) hoặc để trống để tự tải.',
      });
      return;
    }
    if (activeFields.credentialRequired && !editing && !credential.trim()) {
      setTestFeedback({
        ok: false,
        text: `Vui lòng nhập ${activeFields.credentialLabel}.`,
      });
      return;
    }
    setSaving(true);
    try {
      let saved: PublishingSiteItem;
      if (editing) {
        saved = await api<PublishingSiteItem>(`/seo-settings/publishing-sites/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: name.trim(),
            platform: platformTab,
            siteUrl: siteUrl.trim(),
            username: username.trim(),
            ...(credential.trim() ? { credential: credential.trim() } : {}),
          }),
        });
      } else {
        saved = await api<PublishingSiteItem>('/seo-settings/publishing-sites', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            platform: platformTab,
            siteUrl: siteUrl.trim(),
            username: username.trim() || undefined,
            ...(credential.trim() ? { credential: credential.trim() } : {}),
          }),
        });
      }
      setEditing(saved);
      setCredential('');
      setShowPass(false);
      setTestFeedback({ ok: true, text: 'Đã lưu website. Bấm dấu X khi bạn muốn đóng popup.' });
      try {
        await onReload();
      } catch {
        setTestFeedback({
          ok: true,
          text: 'Đã lưu website. Danh sách chưa tải lại được; bạn có thể đóng bằng dấu X và tải lại trang.',
        });
      }
      notifyPublishingSitesChanged();
    } catch (err) {
      setTestFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể lưu website',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleVerifySaved(site: PublishingSiteItem) {
    setSiteMsg((p) => ({ ...p, [site.id]: 'Đang kiểm tra kết nối...' }));
    try {
      const res = await api<{ ok: boolean; message: string }>(
        `/seo-settings/publishing-sites/${site.id}/verify`,
        { method: 'POST' },
      );
      setSiteMsg((p) => ({ ...p, [site.id]: res.message }));
      await onReload();
      notifyPublishingSitesChanged();
    } catch (err) {
      setSiteMsg((p) => ({
        ...p,
        [site.id]: err instanceof Error ? err.message : 'Kiểm tra thất bại',
      }));
    }
  }

  async function handleDelete(site: PublishingSiteItem) {
    if (
      !window.confirm(
        `Ngắt kết nối và xóa website "${site.name}"? Lịch đăng bài liên quan sẽ bị gỡ site.`,
      )
    ) {
      return;
    }
    try {
      await api(`/seo-settings/publishing-sites/${site.id}`, { method: 'DELETE' });
      await onReload();
      notifyPublishingSitesChanged();
    } catch (err) {
      setSiteMsg((p) => ({
        ...p,
        [site.id]: err instanceof Error ? err.message : 'Không thể xóa website',
      }));
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0d1526]/90 p-6">
      <div>
        <h2 className="text-lg font-extrabold text-white">Publishing platforms</h2>
        <p className="mt-1 text-sm text-slate-400">
          Quản lý kết nối tới các website để Content AI đăng bài, đồng bộ danh mục và Auto Update tự
          động.
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-white">Quản lý website đa nền tảng</h3>
            <p className="mt-0.5 text-xs text-slate-300">
              WordPress hỗ trợ đăng bài và đồng bộ danh mục. Các website khác có thể lưu URL để quản
              lý.
            </p>
          </div>
          <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
            {sites.length} website đã lưu
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {PLATFORMS.map((p) => {
          const cnt = sites.filter((s) => (s.platform || 'wordpress') === p.id).length;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlatformTab(p.id)}
              aria-pressed={platformTab === p.id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                platformTab === p.id
                  ? 'border-[#00e676] bg-emerald-500/15 text-[#00e676]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
              }`}
            >
              <span>{p.label}</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{cnt}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">{activePlatformMeta.label}</h3>
          <p className="text-xs text-slate-400">{activePlatformMeta.desc}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
        >
          <span aria-hidden="true">+</span> Thêm website
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {platformTab === 'wordpress' &&
          (filteredSites.length === 0 || filteredSites.some((s) => !s.pluginInstalled)) && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4 space-y-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300 text-sm font-bold">
                  ⚠
                </span>
                <div className="min-w-0 space-y-2 text-xs">
                  <div className="text-sm font-bold text-amber-300">
                    Chưa cài Plugin MAZ SEO (maz-seo)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Một số site WordPress chưa cài plugin{' '}
                    <strong className="text-white">MAZ SEO</strong> (
                    <code className="text-emerald-300">maz-seo</code>) — plugin sẽ tự tối ưu SEO
                    (OpenGraph, Schema, RankMath/Yoast/AIOSEO sync) và đồng bộ ảnh đại diện cho bài
                    đăng từ <strong className="text-white">Content SEO</strong>.
                  </p>
                  <div className="space-y-1 text-slate-300">
                    <div className="font-semibold text-white">Cài đặt:</div>
                    <ol className="list-decimal list-inside space-y-0.5 text-slate-300">
                      <li>
                        Tải file plugin{' '}
                        <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">
                          maz-seo.zip
                        </code>
                        .
                      </li>
                      <li>
                        Vào{' '}
                        <strong className="text-white">
                          WordPress Admin → Plugins → Add New → Upload Plugin
                        </strong>
                        .
                      </li>
                      <li>
                        Chọn file zip rồi bấm{' '}
                        <strong className="text-white">Install Now → Activate</strong>.
                      </li>
                    </ol>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href="/api/v1/wordpress-plugin/download"
                      download="maz-seo.zip"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 transition"
                    >
                      <span>⬇</span>
                      <span>Tải plugin (maz-seo.zip)</span>
                    </a>
                    {onOpenPluginTab && (
                      <button
                        type="button"
                        onClick={onOpenPluginTab}
                        className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Cấu hình &amp; Ghép nối →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

        {filteredSites.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center text-sm text-slate-400">
            Chưa có site {activePlatformMeta.label} nào — bấm{' '}
            <strong className="text-white">+ Thêm website</strong> để thêm website đầu tiên.
          </div>
        ) : (
          filteredSites.map((site) => (
            <div
              key={site.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      site.status === 'connected' ? 'bg-[#00e676]' : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-bold text-white">{site.name}</span>
                  {site.status === 'connected' && (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#00e676]">
                      ✓ Verified
                    </span>
                  )}
                  {site.username && activeFields.secondaryBadgePrefix && (
                    <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                      {activeFields.secondaryBadgePrefix}: {site.username}
                    </span>
                  )}
                  {platformTab === 'wordpress' && <PluginStatusBadge site={site} />}
                  <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                    {site.platform}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs text-sky-300">{site.siteUrl}</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {siteMsg[site.id] ||
                    site.lastTestMessage ||
                    `${Array.isArray(site.categoriesJson) ? site.categoriesJson.length : 0} danh mục`}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleVerifySaved(site)}
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  {activeFields.verifyCardButtonLabel}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(site)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(site)}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div
          data-publishing-backdrop
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="publishing-dialog-title"
            tabIndex={-1}
            onKeyDownCapture={trapDialogKey}
            style={{ maxHeight: '90dvh', overflowY: 'auto' }}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-[#0f172a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 id="publishing-dialog-title" className="text-base font-bold text-white">
                {editing ? 'Sửa website' : 'Thêm website'}
              </h3>
              <button
                type="button"
                aria-label="Đóng popup"
                disabled={saving || testing}
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="publishing-platform"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Nền tảng website
                </label>
                <select
                  id="publishing-platform"
                  value={platformTab}
                  disabled={Boolean(editing) || saving || testing}
                  onChange={(e) => {
                    setPlatformTab(e.target.value);
                    setCredential('');
                    setUsername('');
                    setShowPass(false);
                    setTestFeedback(null);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <div className="mt-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-[11px] text-slate-300 space-y-1">
                  <div className="font-semibold text-emerald-300">{activeFields.hintTitle}</div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                    {activeFields.hintItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {activeFields.apiEndpointNote && (
                    <div className="pt-1 font-mono text-[10px] text-sky-300 break-all">
                      API: {activeFields.apiEndpointNote}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="publishing-name"
                    className="mb-1 block text-xs font-semibold text-slate-300"
                  >
                    Tên gợi nhớ *
                  </label>
                  <input
                    id="publishing-name"
                    disabled={saving || testing}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={activeFields.namePlaceholder}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="publishing-url"
                    className="mb-1 block text-xs font-semibold text-slate-300"
                  >
                    {activeFields.urlLabel}
                  </label>
                  <input
                    id="publishing-url"
                    disabled={saving || testing}
                    inputMode="url"
                    value={siteUrl}
                    onChange={(e) => setSiteUrl(e.target.value)}
                    placeholder={activeFields.urlPlaceholder}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="publishing-username"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  {activeFields.secondaryLabel}
                </label>
                <input
                  id="publishing-username"
                  disabled={saving || testing}
                  autoComplete="off"
                  inputMode={activeFields.secondaryNumeric ? 'numeric' : 'text'}
                  required={Boolean(activeFields.secondaryRequired)}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={activeFields.secondaryPlaceholder}
                  className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                />
              </div>

              <div>
                <label
                  htmlFor="publishing-credential"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  {activeFields.credentialLabel}{' '}
                  {activeFields.credentialRequired && !editing && (
                    <span className="text-rose-400">*</span>
                  )}
                </label>
                <div className="flex gap-2">
                  <input
                    id="publishing-credential"
                    disabled={saving || testing}
                    autoComplete="new-password"
                    type={showPass ? 'text' : 'password'}
                    required={activeFields.credentialRequired && !editing}
                    value={credential}
                    onChange={(e) => setCredential(e.target.value)}
                    placeholder={
                      editing
                        ? 'Để trống nếu giữ token / mật khẩu cũ'
                        : activeFields.credentialPlaceholder
                    }
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="rounded-xl border border-white/15 px-3 text-xs text-slate-300 hover:bg-white/10"
                  >
                    {showPass ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </div>

              {testFeedback && (
                <div
                  role="status"
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    testFeedback.ok
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {testFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => void handleTestConnection()}
                  disabled={testing || saving}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  {testing ? 'Đang kiểm tra...' : activeFields.testButtonLabel}
                </button>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving || testing}
                    className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
