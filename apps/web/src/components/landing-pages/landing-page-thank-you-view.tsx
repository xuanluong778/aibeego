'use client';

import { useState } from 'react';
import { ArrowLeft, Calendar, Check, Copy, ExternalLink, MapPin } from 'lucide-react';
import { normalizeThankYouCtaHref, type ResolvedThankYouViewModel } from '@marketingspa/shared';

export function LandingPageThankYouView({
  model,
  isPreview = false,
  compact = false,
  embedded = false,
  backHref,
  onBack,
  onCtaClick,
}: {
  model: ResolvedThankYouViewModel;
  isPreview?: boolean;
  compact?: boolean;
  embedded?: boolean;
  backHref?: string;
  onBack?: () => void;
  onCtaClick?: (href: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const safeHref = model.ctaUrl ? normalizeThankYouCtaHref(model.ctaUrl) : null;
  const isExternal = Boolean(safeHref && /^https?:\/\//i.test(safeHref));
  const t = model.tokens;

  async function handleCopy() {
    if (!safeHref) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(safeHref);
      } else if (typeof document !== 'undefined') {
        const el = document.createElement('textarea');
        el.value = safeHref;
        el.setAttribute('readonly', '1');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard deny */
    }
  }

  return (
    <div
      data-lp-thank-you-root="1"
      data-lp-public-root="1"
      data-theme-preserve="1"
      className={
        compact
          ? 'w-full rounded-xl bg-white p-3 text-slate-900 shadow-sm'
          : `${embedded ? 'min-h-full' : 'min-h-[100dvh]'} flex w-full flex-col items-center justify-center bg-slate-50 px-4 py-5 text-slate-900 sm:py-8`
      }
      style={{ backgroundColor: compact ? '#ffffff' : '#f8fafc', color: '#0f172a' }}
    >
      {isPreview ? (
        <div
          data-lp-thank-you-preview-banner="1"
          className="mb-3 w-full max-w-[440px] rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-950 md:w-[80%] md:max-w-none"
        >
          Bản xem trước Trang Cảm Ơn — chưa gửi Lead thật và không bắn Pixel
        </div>
      ) : null}

      <div
        data-lp-thank-you-card="1"
        className={
          compact
            ? 'w-full text-center'
            : 'w-full max-w-[440px] rounded-2xl border border-slate-200/90 bg-white px-5 py-6 text-center shadow-[0_12px_36px_-12px_rgba(15,23,42,0.12)] sm:px-7 sm:py-8 md:w-[80%] md:max-w-none md:px-12 md:py-10 lg:px-16 lg:py-12'
        }
        style={compact ? undefined : { backgroundColor: '#ffffff', color: '#0f172a' }}
      >
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full shadow-md"
          style={{ background: t.badgeBg, color: t.badgeFg }}
          aria-hidden="true"
        >
          <Check className="h-8 w-8 stroke-[3]" />
        </div>

        {model.brand ? (
          <p className="mt-2.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            {model.brand}
          </p>
        ) : null}

        <h1
          data-lp-thank-you-heading="1"
          className={
            compact
              ? 'mt-2 text-lg font-extrabold leading-tight tracking-tight text-slate-900 uppercase'
              : 'mt-2 text-[21px] font-extrabold leading-tight tracking-tight text-slate-900 uppercase sm:text-2xl md:mt-3 md:text-3xl'
          }
        >
          {model.heading}
        </h1>

        <div
          data-lp-thank-you-info-card="1"
          className="mt-4 rounded-2xl border px-4 py-4 text-center sm:px-5 sm:py-5 md:mx-auto md:mt-6 md:max-w-3xl md:px-8 md:py-6"
          style={{ background: t.cardBg, borderColor: t.cardBorder }}
        >
          {model.kicker ? (
            <p className="text-sm font-medium text-slate-700">{model.kicker}</p>
          ) : null}
          <p
            data-lp-thank-you-subject="1"
            className="mt-1 text-xl font-black leading-snug tracking-tight uppercase sm:text-[22px]"
            style={{ color: t.subjectColor }}
          >
            {model.subject}
          </p>

          {model.showMeta && (model.time || model.place) ? (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] font-medium text-slate-700">
              {model.time ? (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
                  <span>{model.time}</span>
                </span>
              ) : null}
              {model.place ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
                  <span>{model.place}</span>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-5">
          {model.stepTitle ? (
            <p
              className="text-base font-extrabold tracking-wide uppercase"
              style={{ color: t.accentColor }}
            >
              {model.stepTitle}
            </p>
          ) : null}
          {model.stepDesc ? (
            <p className="mt-1.5 text-sm leading-relaxed font-medium text-slate-700">
              {model.stepDesc}
            </p>
          ) : null}
        </div>

        {safeHref ? (
          <div className="mt-4 md:mx-auto md:mt-6 md:max-w-xl">
            <a
              data-lp-thank-you-cta="1"
              href={safeHref}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={() => onCtaClick?.(safeHref)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold tracking-wide uppercase shadow-sm transition hover:brightness-105 active:scale-[0.99] sm:text-[15px]"
              style={{ background: t.ctaBg, color: t.ctaFg }}
            >
              <span>{model.ctaLabel}</span>
              {isExternal ? <ExternalLink className="h-4 w-4 shrink-0" aria-hidden /> : null}
            </a>
            {model.hint ? (
              <p className="mt-2.5 text-xs italic leading-snug text-slate-500">{model.hint}</p>
            ) : null}
          </div>
        ) : null}

        {model.showAux ? (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-600">
            {safeHref ? (
              <button
                type="button"
                data-lp-thank-you-copy="1"
                onClick={() => {
                  void handleCopy();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{copied ? '✓ Đã sao chép link' : 'Sao chép link'}</span>
              </button>
            ) : null}

            {onBack ? (
              <button
                type="button"
                data-lp-thank-you-back="1"
                onClick={onBack}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-slate-600 underline-offset-2 transition hover:text-slate-900 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Quay lại trang</span>
              </button>
            ) : backHref ? (
              <a
                data-lp-thank-you-back="1"
                href={backHref}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-slate-600 underline-offset-2 transition hover:text-slate-900 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Quay lại trang</span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
