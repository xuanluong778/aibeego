'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  Pencil,
} from 'lucide-react';
import {
  normalizeThankYouCtaHref,
  type LandingPageAfterSubmitMode,
  type LandingPageThankYouConfig,
  type ResolvedThankYouViewModel,
} from '@marketingspa/shared';

export type ThankYouEditableField =
  'brand' | 'heading' | 'kicker' | 'subject' | 'time' | 'place' | 'stepTitle' | 'stepDesc' | 'hint';

export type ThankYouCanvasInlineEditProps = {
  config: LandingPageThankYouConfig;
  activeMode: LandingPageAfterSubmitMode;
  onPatch: (partial: Partial<LandingPageThankYouConfig>) => void;
  onModeChange: (mode: LandingPageAfterSubmitMode) => void;
  fallbackInlineMessage?: string;
  deviceFrame?: 'mobile' | 'tablet';
  focusCtaNonce?: number;
};

function InlineTyText({
  enabled,
  field,
  value,
  draftValue,
  placeholder,
  multiline = false,
  className = '',
  style,
  activeField,
  setActiveField,
  onPatch,
}: {
  enabled: boolean;
  field: ThankYouEditableField;
  value: string;
  draftValue?: string;
  placeholder: string;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  activeField: ThankYouEditableField | null;
  setActiveField: (next: ThankYouEditableField | null) => void;
  onPatch: (partial: Partial<LandingPageThankYouConfig>) => void;
}) {
  const editing = enabled && activeField === field;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const display = (draftValue !== undefined ? draftValue : value) || value;
  const [localDraft, setLocalDraft] = useState(display || '');
  const wasEditingRef = useRef(false);

  useEffect(() => {
    if (editing && !wasEditingRef.current) {
      wasEditingRef.current = true;
      const seed = (draftValue !== undefined && draftValue !== '' ? draftValue : value) || '';
      setLocalDraft(seed);
      const el = inputRef.current;
      if (el) {
        el.focus();
        const end = seed.length;
        try {
          el.setSelectionRange(end, end);
        } catch {
          /* ignore */
        }
      }
    } else if (!editing) {
      wasEditingRef.current = false;
      setLocalDraft(display || '');
    }
  }, [display, draftValue, editing, value]);

  if (!enabled) {
    return <>{value}</>;
  }

  if (editing) {
    const sharedProps = {
      value: localDraft,
      placeholder,
      'data-lp-ty-inline-input': field,
      onMouseDown: (e: React.MouseEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        e.stopPropagation(),
      onPointerDown: (e: React.PointerEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        e.stopPropagation(),
      onClick: (e: React.MouseEvent<HTMLInputElement | HTMLTextAreaElement>) => e.stopPropagation(),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const next = e.target.value;
        setLocalDraft(next);
        onPatch({ [field]: next });
      },
      onBlur: () => setActiveField(null),
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === 'Escape' || (!multiline && e.key === 'Enter')) {
          e.preventDefault();
          setActiveField(null);
        }
      },
      className:
        'w-full rounded-lg border-2 border-emerald-600 bg-white px-3 py-1.5 text-center text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-emerald-500/25 ' +
        className,
      style: { ...style, backgroundColor: '#ffffff' },
    };

    return multiline ? (
      <textarea ref={inputRef as React.RefObject<HTMLTextAreaElement>} rows={2} {...sharedProps} />
    ) : (
      <input ref={inputRef as React.RefObject<HTMLInputElement>} type="text" {...sharedProps} />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="Bấm để sửa trực tiếp"
      data-lp-ty-inline-field={field}
      onClick={(e) => {
        e.stopPropagation();
        setActiveField(field);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveField(field);
        }
      }}
      className={
        'group/edit relative inline-flex cursor-text items-center justify-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-emerald-50/70 hover:outline hover:outline-1 hover:outline-dashed hover:outline-emerald-500/80 ' +
        (!display ? 'italic text-slate-400 ' : '') +
        className
      }
      style={style}
    >
      <span>{display || placeholder}</span>
      <Pencil
        className="h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover/edit:opacity-75"
        aria-hidden
      />
    </span>
  );
}

export function LandingPageThankYouView({
  model,
  isPreview = false,
  compact = false,
  embedded = false,
  backHref,
  onBack,
  onCtaClick,
  inlineEdit,
}: {
  model: ResolvedThankYouViewModel;
  isPreview?: boolean;
  compact?: boolean;
  embedded?: boolean;
  backHref?: string;
  onBack?: () => void;
  onCtaClick?: (href: string) => void;
  inlineEdit?: ThankYouCanvasInlineEditProps;
}) {
  const [copied, setCopied] = useState(false);
  const [activeField, setActiveField] = useState<ThankYouEditableField | null>(null);
  const [ctaEditorOpen, setCtaEditorOpen] = useState(Boolean(inlineEdit && !compact));
  const [ctaLabelDraft, setCtaLabelDraft] = useState(inlineEdit?.config.ctaLabel || '');
  const [ctaUrlDraft, setCtaUrlDraft] = useState(inlineEdit?.config.ctaUrl || '');
  const ctaLabelInputRef = useRef<HTMLInputElement | null>(null);
  const ctaUrlInputRef = useRef<HTMLInputElement | null>(null);
  const ctaLabelFocusedRef = useRef(false);
  const ctaUrlFocusedRef = useRef(false);
  const safeHref = model.ctaUrl ? normalizeThankYouCtaHref(model.ctaUrl) : null;
  const isExternal = Boolean(safeHref && /^https?:\/\//i.test(safeHref));
  const t = model.tokens;
  const canInlineEdit = Boolean(inlineEdit && !compact);
  const isInlineMode = Boolean(inlineEdit && inlineEdit.activeMode === 'inline');

  useEffect(() => {
    if (
      ctaLabelFocusedRef.current ||
      (typeof document !== 'undefined' && document.activeElement === ctaLabelInputRef.current)
    ) {
      return;
    }
    setCtaLabelDraft(inlineEdit?.config.ctaLabel || '');
  }, [inlineEdit?.config.ctaLabel]);

  useEffect(() => {
    if (
      ctaUrlFocusedRef.current ||
      (typeof document !== 'undefined' && document.activeElement === ctaUrlInputRef.current)
    ) {
      return;
    }
    setCtaUrlDraft(inlineEdit?.config.ctaUrl || '');
  }, [inlineEdit?.config.ctaUrl]);

  function openAndFocusCtaLabel() {
    setCtaEditorOpen(true);
    const el = ctaLabelInputRef.current;
    if (el) {
      el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      el.focus();
      return;
    }
    requestAnimationFrame(() => {
      const mounted = ctaLabelInputRef.current;
      if (!mounted) return;
      mounted.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      mounted.focus();
    });
  }

  useEffect(() => {
    if (inlineEdit?.focusCtaNonce) {
      openAndFocusCtaLabel();
    }
  }, [inlineEdit?.focusCtaNonce]);

  const trimmedCtaUrl = ctaUrlDraft.trim();
  const validDraftCtaUrl = trimmedCtaUrl ? normalizeThankYouCtaHref(trimmedCtaUrl) : null;
  const ctaUrlInvalid = Boolean(trimmedCtaUrl && !validDraftCtaUrl);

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

  const isDesktopEmbeddedEditor = Boolean(embedded && inlineEdit && !inlineEdit.deviceFrame);
  const embeddedHeightClass = !embedded
    ? 'min-h-[100dvh]'
    : inlineEdit?.deviceFrame === 'mobile'
      ? 'min-h-[844px] pt-12'
      : inlineEdit?.deviceFrame === 'tablet'
        ? 'min-h-[900px] pt-9'
        : isDesktopEmbeddedEditor
          ? 'min-h-full'
          : 'min-h-[calc(100dvh-9rem)]';

  return (
    <div
      data-lp-thank-you-root="1"
      data-lp-public-root="1"
      data-theme-preserve="1"
      className={
        compact
          ? 'w-full rounded-xl bg-white p-3 text-slate-900 shadow-sm'
          : isDesktopEmbeddedEditor
            ? `${embeddedHeightClass} flex w-full flex-col items-center justify-start bg-slate-50 px-4 py-4 text-slate-900 sm:py-5`
            : `${embeddedHeightClass} flex w-full flex-col items-center justify-center bg-slate-50 px-4 py-5 text-slate-900 sm:py-8`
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

      {isInlineMode && inlineEdit ? (
        <div
          data-lp-ty-inline-mode-preview="1"
          className="w-full max-w-[540px] rounded-2xl border border-amber-300 bg-white p-6 text-center shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Check className="h-6 w-6 stroke-[2.5]" />
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">
            Chế độ hiện tại: Chỉ báo chữ tại chỗ (Không chuyển /cam-on)
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Khi khách gửi bất kỳ Form nào trên trang, hệ thống giữ nguyên trang và hiện thông báo
            ngắn ngay trong Form:
          </p>
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
            {inlineEdit.fallbackInlineMessage ||
              'Cảm ơn bạn! Thông tin đăng ký của bạn đã được ghi nhận.'}
          </div>
          <button
            type="button"
            data-lp-ty-enable-page-btn="1"
            onClick={() => inlineEdit.onModeChange('thank_you_page')}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            Bật lại Trang Cảm ơn (/cam-on) để thiết kế giao diện đầy đủ
          </button>
        </div>
      ) : (
        <div
          data-lp-thank-you-card="1"
          className={
            compact
              ? 'w-full text-center'
              : embedded && !inlineEdit?.deviceFrame
                ? 'mx-auto w-full max-w-[780px] rounded-2xl border border-slate-200/90 bg-white px-6 py-7 text-center shadow-[0_12px_36px_-12px_rgba(15,23,42,0.12)] sm:px-10 sm:py-9'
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

          {model.brand || canInlineEdit ? (
            <div className="mt-2.5">
              <InlineTyText
                enabled={canInlineEdit}
                field="brand"
                value={model.brand}
                draftValue={inlineEdit?.config.brand}
                placeholder="Tên thương hiệu / Spa"
                className="text-xs font-bold tracking-wider text-slate-600 uppercase"
                activeField={activeField}
                setActiveField={setActiveField}
                onPatch={(partial) => inlineEdit?.onPatch(partial)}
              />
            </div>
          ) : null}

          <h1
            data-lp-thank-you-heading="1"
            className={
              compact
                ? 'mt-2 text-lg font-extrabold leading-tight tracking-tight text-slate-900 uppercase'
                : 'mt-2 text-[21px] font-extrabold leading-tight tracking-tight text-slate-900 uppercase sm:text-2xl md:mt-3 md:text-3xl'
            }
          >
            <InlineTyText
              enabled={canInlineEdit}
              field="heading"
              value={model.heading}
              draftValue={inlineEdit?.config.heading}
              placeholder="ĐÃ GHI NHẬN ĐĂNG KÝ THÀNH CÔNG!"
              multiline
              activeField={activeField}
              setActiveField={setActiveField}
              onPatch={(partial) => inlineEdit?.onPatch(partial)}
            />
          </h1>

          <div
            data-lp-thank-you-info-card="1"
            className="mt-4 rounded-2xl border px-4 py-4 text-center sm:px-5 sm:py-5 md:mx-auto md:mt-6 md:max-w-3xl md:px-8 md:py-6"
            style={{ background: t.cardBg, borderColor: t.cardBorder }}
          >
            {model.kicker || canInlineEdit ? (
              <p className="text-sm font-medium text-slate-700">
                <InlineTyText
                  enabled={canInlineEdit}
                  field="kicker"
                  value={model.kicker}
                  draftValue={inlineEdit?.config.kicker}
                  placeholder="Nội dung bạn đăng ký:"
                  activeField={activeField}
                  setActiveField={setActiveField}
                  onPatch={(partial) => inlineEdit?.onPatch(partial)}
                />
              </p>
            ) : null}

            <p
              data-lp-thank-you-subject="1"
              className="mt-1 text-xl font-black leading-snug tracking-tight uppercase sm:text-[22px]"
              style={{ color: t.subjectColor }}
            >
              <InlineTyText
                enabled={canInlineEdit}
                field="subject"
                value={model.subject}
                draftValue={inlineEdit?.config.subject}
                placeholder="Tên dịch vụ / chương trình"
                style={{ color: t.subjectColor }}
                activeField={activeField}
                setActiveField={setActiveField}
                onPatch={(partial) => inlineEdit?.onPatch(partial)}
              />
            </p>

            {model.showMeta || (canInlineEdit && inlineEdit?.config.showMeta === true) ? (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] font-medium text-slate-700">
                {model.time || canInlineEdit ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
                    <InlineTyText
                      enabled={canInlineEdit}
                      field="time"
                      value={model.time}
                      draftValue={inlineEdit?.config.time}
                      placeholder="VD: Chủ nhật 19h30"
                      className="text-[13px] font-medium text-slate-700"
                      activeField={activeField}
                      setActiveField={setActiveField}
                      onPatch={(partial) => inlineEdit?.onPatch(partial)}
                    />
                  </span>
                ) : null}
                {model.place || canInlineEdit ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
                    <InlineTyText
                      enabled={canInlineEdit}
                      field="place"
                      value={model.place}
                      draftValue={inlineEdit?.config.place}
                      placeholder="VD: Qua Zalo / Zoom"
                      className="text-[13px] font-medium text-slate-700"
                      activeField={activeField}
                      setActiveField={setActiveField}
                      onPatch={(partial) => inlineEdit?.onPatch(partial)}
                    />
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-5">
            {model.stepTitle || canInlineEdit ? (
              <div>
                <InlineTyText
                  enabled={canInlineEdit}
                  field="stepTitle"
                  value={model.stepTitle}
                  draftValue={inlineEdit?.config.stepTitle}
                  placeholder="CÒN 1 BƯỚC NỮA..."
                  className="text-base font-extrabold tracking-wide uppercase"
                  style={{ color: t.accentColor }}
                  activeField={activeField}
                  setActiveField={setActiveField}
                  onPatch={(partial) => inlineEdit?.onPatch(partial)}
                />
              </div>
            ) : null}
            {model.stepDesc || canInlineEdit ? (
              <div className="mt-1.5">
                <InlineTyText
                  enabled={canInlineEdit}
                  field="stepDesc"
                  value={model.stepDesc}
                  draftValue={inlineEdit?.config.stepDesc}
                  placeholder="Mô tả ngắn hướng dẫn bước tiếp theo cho khách hàng..."
                  multiline
                  className="text-sm leading-relaxed font-medium text-slate-700"
                  activeField={activeField}
                  setActiveField={setActiveField}
                  onPatch={(partial) => inlineEdit?.onPatch(partial)}
                />
              </div>
            ) : null}
          </div>

          {safeHref || canInlineEdit ? (
            <div className="mt-4 md:mx-auto md:mt-6 md:max-w-xl">
              {canInlineEdit ? (
                <button
                  type="button"
                  data-lp-thank-you-cta="1"
                  data-lp-ty-canvas-cta-btn="1"
                  onClick={(e) => {
                    e.stopPropagation();
                    openAndFocusCtaLabel();
                  }}
                  title="Bấm để focus & sửa chữ trên nút và gắn link Zalo / Web / SĐT"
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold tracking-wide uppercase shadow-sm transition hover:brightness-105 active:scale-[0.99] sm:text-base"
                  style={{
                    background: t.ctaBg,
                    color: t.ctaFg,
                    opacity: safeHref ? 1 : 0.78,
                  }}
                >
                  <span>{model.ctaLabel}</span>
                  <Link2 className="h-4 w-4 shrink-0" aria-hidden />
                </button>
              ) : (
                <a
                  data-lp-thank-you-cta="1"
                  href={safeHref!}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  onClick={() => onCtaClick?.(safeHref!)}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold tracking-wide uppercase shadow-sm transition hover:brightness-105 active:scale-[0.99] sm:text-base"
                  style={{ background: t.ctaBg, color: t.ctaFg }}
                >
                  <span>{model.ctaLabel}</span>
                  {isExternal ? <ExternalLink className="h-4 w-4 shrink-0" aria-hidden /> : null}
                </a>
              )}

              {canInlineEdit && !safeHref && !ctaEditorOpen ? (
                <p className="mt-2 text-xs font-semibold text-amber-700">
                  Chưa gắn link (Zalo / Web / SĐT) — bấm vào nút trên để thêm link ngay
                </p>
              ) : null}

              {canInlineEdit && ctaEditorOpen && inlineEdit ? (
                <div
                  data-lp-ty-canvas-cta-editor="1"
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 space-y-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50/90 p-4 text-left text-xs text-slate-900 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-emerald-950">
                      Chỉnh nút CTA &amp; Link đích trực tiếp
                    </span>
                    <button
                      type="button"
                      onClick={() => setCtaEditorOpen(false)}
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100"
                    >
                      Thu gọn
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="block text-xs font-bold text-slate-800">
                        Chữ trên nút CTA
                      </span>
                      <input
                        ref={ctaLabelInputRef}
                        type="text"
                        data-lp-ty-canvas-input="ctaLabel"
                        value={ctaLabelDraft}
                        placeholder={model.ctaLabel}
                        onFocus={() => {
                          ctaLabelFocusedRef.current = true;
                        }}
                        onBlur={() => {
                          ctaLabelFocusedRef.current = false;
                          setCtaLabelDraft(inlineEdit.config.ctaLabel || '');
                        }}
                        onChange={(e) => {
                          const next = e.target.value;
                          setCtaLabelDraft(next);
                          inlineEdit.onPatch({ ctaLabel: next });
                        }}
                        className="min-h-[42px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="block text-xs font-bold text-slate-800">
                        Link (https://, zalo.me/..., SĐT)
                      </span>
                      <input
                        ref={ctaUrlInputRef}
                        type="text"
                        data-lp-ty-canvas-input="ctaUrl"
                        value={ctaUrlDraft}
                        placeholder="VD: https://zalo.me/... hoặc 0909123456"
                        onFocus={() => {
                          ctaUrlFocusedRef.current = true;
                        }}
                        onBlur={() => {
                          ctaUrlFocusedRef.current = false;
                          const trimmed = ctaUrlDraft.trim();
                          if (!trimmed) {
                            setCtaUrlDraft('');
                            return;
                          }
                          const valid = normalizeThankYouCtaHref(trimmed);
                          if (valid) setCtaUrlDraft(valid);
                        }}
                        onChange={(e) => {
                          const next = e.target.value;
                          setCtaUrlDraft(next);
                          const tVal = next.trim();
                          if (!tVal) {
                            inlineEdit.onPatch({ ctaUrl: undefined });
                            return;
                          }
                          const valid = normalizeThankYouCtaHref(tVal);
                          if (valid) inlineEdit.onPatch({ ctaUrl: valid });
                        }}
                        className="min-h-[42px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </label>
                  </div>
                  {ctaUrlInvalid ? (
                    <p className="text-xs font-bold text-red-700" data-lp-ty-canvas-url-error="1">
                      Link không hợp lệ hoặc không an toàn (chỉ nhận https://, zalo.me/..., m.me/...
                      hoặc SĐT).
                    </p>
                  ) : safeHref ? (
                    <p className="text-xs font-medium text-emerald-900">
                      Link đang áp dụng: <span className="font-bold">{safeHref}</span>
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-amber-900">
                      Nếu để trống và trang chưa cấu hình Zalo ở Liên hệ nổi, nút CTA sẽ tự ẩn ở
                      trang thật.
                    </p>
                  )}
                </div>
              ) : null}

              {model.hint || canInlineEdit ? (
                <div className="mt-2.5">
                  <InlineTyText
                    enabled={canInlineEdit}
                    field="hint"
                    value={model.hint}
                    draftValue={inlineEdit?.config.hint}
                    placeholder="(Chú thích nhỏ dưới nút CTA)"
                    className="text-xs italic leading-snug text-slate-500"
                    activeField={activeField}
                    setActiveField={setActiveField}
                    onPatch={(partial) => inlineEdit?.onPatch(partial)}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {model.showAux ? (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-slate-200 pt-4 text-[13px] font-semibold text-slate-700">
              {safeHref ? (
                <button
                  type="button"
                  data-lp-thank-you-copy="1"
                  onClick={() => {
                    void handleCopy();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-4 py-1.5 text-[13px] font-bold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
                >
                  <Copy className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{copied ? '✓ Đã sao chép link' : 'Sao chép link'}</span>
                </button>
              ) : null}

              {onBack ? (
                <button
                  type="button"
                  data-lp-thank-you-back="1"
                  onClick={onBack}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-1.5 text-[13px] font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
                  <span>Quay lại trang</span>
                </button>
              ) : backHref ? (
                <a
                  data-lp-thank-you-back="1"
                  href={backHref}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-1.5 text-[13px] font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
                  <span>Quay lại trang</span>
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
