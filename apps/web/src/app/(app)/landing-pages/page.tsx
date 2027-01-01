'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Globe2,
  HelpCircle,
  LayoutTemplate,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { ResponsiveTabBar, type ResponsiveTabItem } from '@/components/shared/responsive-tabs';
import { apiClient } from '@/lib/api-client';
import { useCurrentUser } from '@/hooks/use-auth';
import { useT } from '@/i18n/i18n-provider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLpSpaExperience } from '@/components/landing-pages/use-lp-spa-experience';
import { formatLandingPageDisplayName } from '@/components/landing-pages/landing-page-name-translator';

type Overview = {
  total: number;
  published: number;
  draft: number;
  archived: number;
  templates: number;
  recent: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    theme: string;
    updatedAt: string;
  }>;
  defaultSubdomainHint: string;
};

type StatCard = {
  key: string;
  label: string;
  value: number;
  href: string;
  hint: string;
  dotClass?: string;
  valueClass?: string;
};

const GUIDE_DISMISS_PREFIX = 'aibeego.lp.overview.guideDismissed:';

function statusMeta(status: string): { label: string; badgeClass: string } {
  if (status === 'PUBLISHED') {
    return {
      label: 'Đang chạy',
      badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (status === 'ARCHIVED') {
    return {
      label: 'Đã lưu trữ',
      badgeClass: 'border-white/15 bg-white/10 text-white/65',
    };
  }
  return {
    label: 'Bản nháp',
    badgeClass: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
  };
}

function formatSubdomainLabel(slug: string, hint: string, isPublished: boolean): string {
  if (!isPublished) {
    return `/${slug} · Chưa xuất bản`;
  }
  if (hint && hint.includes('{slug}')) {
    return hint.replace('{slug}', slug);
  }
  return `/p/${slug}`;
}

export default function LandingPagesOverviewPage() {
  const t = useT();
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const spaExperience = useLpSpaExperience(user?.organizationId);
  const canManageSpa = Boolean(
    user &&
    (user.role === 'OWNER' ||
      user.role === 'SUPER_ADMIN' ||
      user.permissions?.includes('settings.manage')),
  );
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [guideDismissed, setGuideDismissed] = useState(false);

  const guideKey = user?.organizationId ? `${GUIDE_DISMISS_PREFIX}${user.organizationId}` : null;

  useEffect(() => {
    if (!guideKey) return;
    try {
      setGuideDismissed(window.localStorage.getItem(guideKey) === '1');
    } catch {
      setGuideDismissed(false);
    }
  }, [guideKey]);

  const toggleGuideDismissed = (dismiss: boolean) => {
    setGuideDismissed(dismiss);
    if (!guideKey) return;
    try {
      if (dismiss) window.localStorage.setItem(guideKey, '1');
      else window.localStorage.removeItem(guideKey);
    } catch {
      /* ignore storage errors */
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);
    void apiClient<Overview>('/landing-pages/overview', { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setData({
          total: Number(res?.total) || 0,
          published: Number(res?.published) || 0,
          draft: Number(res?.draft) || 0,
          archived: Number(res?.archived) || 0,
          templates: Number(res?.templates) || 0,
          recent: Array.isArray(res?.recent) ? res.recent : [],
          defaultSubdomainHint: res?.defaultSubdomainHint || '',
        });
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'Error');
      });
    return () => controller.abort();
  }, [user?.organizationId]);

  const navItems: ResponsiveTabItem[] = useMemo(
    () => [
      { value: '/landing-pages', label: t('nav.landingOverview') },
      {
        value: '/landing-pages/pages',
        label: t('landingPages.myPages'),
        badge: data ? (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] tabular-nums">
            {data.total}
          </span>
        ) : undefined,
      },
      { value: '/landing-pages/templates', label: t('landingPages.templates') },
      { value: '/landing-pages/domain', label: 'Tên miền' },
      { value: '/landing-pages/analytics', label: 'Thống kê' },
    ],
    [data, t],
  );

  const stats: StatCard[] = data
    ? [
        {
          key: 'total',
          label: t('landingPages.statTotal'),
          value: data.total,
          href: '/landing-pages/pages',
          hint: t('landingPages.statTotalHint'),
        },
        {
          key: 'published',
          label: t('landingPages.statPublished'),
          value: data.published,
          href: '/landing-pages/pages?status=PUBLISHED',
          hint: t('landingPages.statPublishedHint'),
          dotClass: 'bg-emerald-400',
          valueClass: 'text-emerald-300',
        },
        {
          key: 'draft',
          label: t('landingPages.statDraft'),
          value: data.draft,
          href: '/landing-pages/pages?status=DRAFT',
          hint: t('landingPages.statDraftHint'),
          dotClass: 'bg-amber-400',
          valueClass: 'text-amber-200',
        },
        {
          key: 'templates',
          label: t('landingPages.statTemplates'),
          value: data.templates,
          href: '/landing-pages/templates',
          hint: t('landingPages.statTemplatesHint'),
        },
      ]
    : [];

  const handleCopyPublicLink = async (id: string, slug: string) => {
    const publicPath = `/p/${slug}`;
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${publicPath}` : publicPath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1500);
    } catch {
      /* clipboard permission denied */
    }
  };

  const recentRows = data ? data.recent.slice(0, 5) : [];
  const isNewUser = Boolean(data && data.total === 0);

  return (
    <div className="space-y-4 pb-24 sm:pb-10">
      <PageHeader title={t('landingPages.title')} description={t('landingPages.overviewDesc')}>
        <Button
          asChild
          className="w-full bg-[#F97316] font-semibold text-white shadow-sm hover:bg-[#EA580C] sm:w-auto"
        >
          <Link href="/landing-pages/create" className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" />
            <span>{t('landingPages.create')}</span>
          </Link>
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <ResponsiveTabBar
          variant="dark"
          ariaLabel={t('landingPages.title')}
          items={navItems}
          value="/landing-pages"
          onValueChange={(href) => router.push(href)}
        />

        {user?.organizationId ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
            data-lp-spa-experience-panel
            title="Khi bật, ưu tiên gợi ý mẫu ngành Spa lên đầu ở bước Tạo mới và Thư viện mẫu (không đổi trang đã lưu)."
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-white/80">Gợi ý mẫu Spa:</span>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[11px] font-medium',
                  spaExperience.enabled
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-white/5 text-white/75',
                )}
              >
                {spaExperience.loading
                  ? 'Đang kiểm tra…'
                  : spaExperience.enabled
                    ? 'Đang bật'
                    : 'Mặc định chuẩn'}
              </span>
              {spaExperience.error ? (
                <span className="text-[11px] text-red-300" role="alert">
                  {spaExperience.error}
                </span>
              ) : null}
            </div>
            {canManageSpa ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 shrink-0 border-white/15 bg-white/5 px-2.5 text-xs text-white/90 hover:bg-white/10"
                disabled={spaExperience.loading || spaExperience.saving}
                data-lp-spa-experience-toggle
                onClick={() =>
                  void spaExperience.setEnabled(!spaExperience.enabled).catch(() => {})
                }
              >
                {spaExperience.saving
                  ? 'Đang lưu…'
                  : spaExperience.enabled
                    ? 'Tắt gợi ý Spa'
                    : 'Bật gợi ý Spa'}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Onboarding guide: full 3-step cards for new users (0 pages), slim dismissible hint when pages exist */}
      {isNewUser ? (
        <section className="space-y-3">
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] p-4">
            <h2 className="text-sm font-semibold text-white">
              Làm thế nào để tạo trang bán hàng trong 3 bước?
            </h2>
            <div className="mt-3 grid gap-2.5 md:grid-cols-3">
              <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-black/20 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#F97316]/60 bg-[#F97316]/20 text-xs font-bold text-orange-200">
                  1
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">Chọn cách tạo trang</div>
                  <p className="mt-0.5 text-xs text-white/65">
                    Nhờ AI viết hộ trong 30 giây hoặc chọn ngay từ mẫu đẹp có sẵn.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-black/20 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#F97316]/60 bg-[#F97316]/20 text-xs font-bold text-orange-200">
                  2
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">Đổi chữ, ảnh &amp; giá</div>
                  <p className="mt-0.5 text-xs text-white/65">
                    Chỉnh sửa trực tiếp trên giao diện kéo thả và xem thử bản điện thoại.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-black/20 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#F97316]/60 bg-[#F97316]/20 text-xs font-bold text-orange-200">
                  3
                </span>
                <div>
                  <div className="text-xs font-semibold text-white">
                    Bấm Xuất bản &amp; gửi link
                  </div>
                  <p className="mt-0.5 text-xs text-white/65">
                    Nhận link chạy quảng cáo ngay hoặc gắn tên miền riêng của bạn.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#F97316]/45 bg-[#F97316]/[0.08] p-4">
              <div>
                <span className="inline-block rounded-full border border-[#F97316]/40 bg-[#F97316]/20 px-2 py-0.5 text-[11px] font-semibold text-orange-200">
                  Khuyên dùng cho người mới
                </span>
                <h3 className="mt-2 text-sm font-bold text-white">Tạo nhanh bằng AI</h3>
                <p className="mt-1 text-xs text-white/70">
                  Chỉ cần nhập tên sản phẩm/dịch vụ — AI tự viết nội dung &amp; dựng sẵn trang hoàn
                  chỉnh.
                </p>
              </div>
              <Button asChild className="w-full bg-[#F97316] text-white hover:bg-[#EA580C]">
                <Link href="/landing-pages/create">Bắt đầu với AI</Link>
              </Button>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div>
                <span className="inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Xem trước rồi sửa ngay
                </span>
                <h3 className="mt-2 text-sm font-bold text-white">Chọn từ thư viện mẫu</h3>
                <p className="mt-1 text-xs text-white/70">
                  Duyệt các mẫu Spa, Thẩm mỹ, Bất động sản, Khóa học… thích mẫu nào bấm dùng ngay.
                </p>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link href="/landing-pages/templates" className="inline-flex items-center gap-1.5">
                  <LayoutTemplate className="h-4 w-4" />
                  <span>Xem kho mẫu</span>
                </Link>
              </Button>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div>
                <span className="inline-block rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                  Nhanh nếu đã có web
                </span>
                <h3 className="mt-2 text-sm font-bold text-white">Tạo từ Link Website cũ</h3>
                <p className="mt-1 text-xs text-white/70">
                  Dán đường dẫn trang web hiện tại để hệ thống tự tóm tắt và dựng thành Landing
                  Page.
                </p>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link href="/landing-pages/create" className="inline-flex items-center gap-1.5">
                  <Globe2 className="h-4 w-4" />
                  <span>Tạo từ Website</span>
                </Link>
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {data && !isNewUser ? (
        !guideDismissed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/25 bg-sky-500/[0.08] px-3.5 py-2.5 text-xs text-sky-100">
            <span>
              <strong>Quy trình 3 bước:</strong> ① Tạo trang (AI / Mẫu) → ② Chỉnh sửa &amp; xem thử
              → ③ Bấm <strong>Xuất bản</strong> để lấy link gửi khách hoặc gắn tên miền riêng.
            </span>
            <button
              type="button"
              onClick={() => toggleGuideDismissed(true)}
              className="shrink-0 font-medium text-sky-200 underline hover:text-white"
            >
              Đã hiểu, ẩn
            </button>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => toggleGuideDismissed(false)}
              className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Xem lại hướng dẫn 3 bước</span>
            </button>
          </div>
        )
      ) : null}

      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      {!data && !error ? (
        <div
          className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
          data-lp-overview-stats-loading
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-[88px] animate-pulse rounded-lg border border-white/10 bg-white/5"
            />
          ))}
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4" data-lp-overview-stats>
            {stats.map((card) => (
              <Link
                key={card.key}
                href={card.href}
                data-lp-overview-stat={card.key}
                className={cn(
                  'group min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-3 transition sm:p-4',
                  'hover:border-[#F97316]/50 hover:bg-white/[0.06] focus-visible:outline-none',
                  'focus-visible:ring-2 focus-visible:ring-[#F97316]/60',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5 text-xs text-white/70">
                    {card.dotClass ? (
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', card.dotClass)} />
                    ) : null}
                    <span className="truncate">{card.label}</span>
                  </div>
                  <span className="hidden text-[10px] font-medium uppercase tracking-wide text-[#F97316]/80 opacity-0 transition group-hover:opacity-100 sm:inline">
                    {t('landingPages.statOpen')}
                  </span>
                </div>
                <div
                  className={cn(
                    'mt-1 text-xl font-semibold tabular-nums sm:text-2xl',
                    card.valueClass,
                  )}
                >
                  {card.value}
                </div>
                <div className="mt-1 truncate text-[11px] text-white/50">{card.hint}</div>
              </Link>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[hsl(var(--heading))]">
                {t('landingPages.recent')}
                {data.total > 0 ? ` (${recentRows.length}/${data.total})` : ''}
              </h2>
              {data.total > 0 ? (
                <Link
                  href="/landing-pages/pages"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  <span>Xem tất cả {data.total} trang</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>

            {recentRows.length > 0 ? (
              <ul className="space-y-2.5">
                {recentRows.map((p) => {
                  const displayName = formatLandingPageDisplayName(
                    p.name || t('landingPages.untitled'),
                  );
                  const st = statusMeta(p.status);
                  const isPublished = p.status === 'PUBLISHED';
                  const isCopied = copiedId === p.id;
                  const subline = formatSubdomainLabel(
                    p.slug,
                    data.defaultSubdomainHint,
                    isPublished,
                  );

                  return (
                    <li
                      key={p.id}
                      className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-white/20 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/landing-pages/builder/${p.id}`}
                            className="truncate text-sm font-semibold text-white hover:text-[#F97316]"
                            title={displayName}
                          >
                            {displayName}
                          </Link>
                          <span
                            className={cn(
                              'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                              st.badgeClass,
                            )}
                          >
                            {st.label}
                          </span>
                        </div>
                        <p className="truncate font-mono text-xs text-white/55">{subline}</p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-8 flex-1 border-[#F97316]/45 bg-[#F97316]/15 text-orange-100 hover:bg-[#F97316]/25 sm:flex-none"
                        >
                          <Link
                            href={`/landing-pages/builder/${p.id}`}
                            className="inline-flex items-center justify-center gap-1.5"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Chỉnh sửa</span>
                          </Link>
                        </Button>

                        {isPublished ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleCopyPublicLink(p.id, p.slug)}
                              className="h-8 flex-1 border-white/15 bg-white/5 text-white/90 hover:bg-white/10 sm:flex-none"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="mr-1 h-3.5 w-3.5 text-emerald-400" />
                                  <span>Đã copy</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="mr-1 h-3.5 w-3.5" />
                                  <span>Copy link</span>
                                </>
                              )}
                            </Button>

                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-8 border-white/15 bg-white/5 px-2.5 text-white/85 hover:bg-white/10"
                            >
                              <a
                                href={`/p/${p.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Mở trang ${displayName}`}
                                title="Xem trang công khai"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-center text-sm text-white/65">
                {t('landingPages.empty')}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
