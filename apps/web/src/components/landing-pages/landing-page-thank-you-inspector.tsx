'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import {
  buildPresetThankYouConfig,
  LANDING_PAGE_THANK_YOU_PRESETS,
  LANDING_PAGE_THANK_YOU_THEMES,
  normalizeThankYouCtaHref,
  resolveEffectiveThankYouConfig,
  type LandingPageAfterSubmitMode,
  type LandingPageContactPublicConfig,
  type LandingPageLeadFormAfterSubmitConfig,
  type LandingPageSpec,
  type LandingPageThankYouConfig,
  type LandingPageThankYouTheme,
} from '@marketingspa/shared';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LandingPageThankYouView } from './landing-page-thank-you-view';

const MODE_OPTIONS: Array<{
  id: LandingPageAfterSubmitMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'thank_you_page',
    label: 'Trang Cảm ơn (/cam-on)',
    desc: 'Mặc định: chuyển sang Trang cảm ơn chuẩn Ads sau khi gửi Form',
  },
  {
    id: 'inline_thank_you',
    label: 'Mở ngay tại trang',
    desc: 'Hiện giao diện Cảm ơn ngay tại chỗ không đổi URL',
  },
  {
    id: 'inline',
    label: 'Chỉ báo chữ tại chỗ',
    desc: 'Giữ nguyên trang và chỉ hiện dòng cảm ơn nhỏ ở Form',
  },
];

export function LandingPageThankYouInspector({
  blockId,
  spec,
  value,
  contactConfig,
  pageName,
  scopeNote,
  onOpenCanvasEditor,
  hideMiniPreview = false,
  onChange,
}: {
  blockId: string;
  spec: LandingPageSpec;
  value?: LandingPageLeadFormAfterSubmitConfig;
  contactConfig?: LandingPageContactPublicConfig | null;
  pageName?: string;
  scopeNote?: string;
  onOpenCanvasEditor?: () => void;
  hideMiniPreview?: boolean;
  onChange: (next: LandingPageLeadFormAfterSubmitConfig) => void;
}) {
  const activeMode: LandingPageAfterSubmitMode = value?.mode ?? 'thank_you_page';
  const ty = value?.thankYou ?? {};
  const [ctaLabelDraft, setCtaLabelDraft] = useState(ty.ctaLabel || '');
  const [urlDraft, setUrlDraft] = useState(ty.ctaUrl || '');
  const [showMiniPreview, setShowMiniPreview] = useState(false);
  const ctaLabelInputRef = useRef<HTMLInputElement | null>(null);
  const ctaUrlInputRef = useRef<HTMLInputElement | null>(null);
  const ctaLabelFocusedRef = useRef(false);
  const ctaUrlFocusedRef = useRef(false);

  useEffect(() => {
    if (
      ctaLabelFocusedRef.current ||
      (typeof document !== 'undefined' && document.activeElement === ctaLabelInputRef.current)
    ) {
      return;
    }
    setCtaLabelDraft(ty.ctaLabel || '');
  }, [blockId, ty.ctaLabel]);

  useEffect(() => {
    if (
      ctaUrlFocusedRef.current ||
      (typeof document !== 'undefined' && document.activeElement === ctaUrlInputRef.current)
    ) {
      return;
    }
    setUrlDraft(ty.ctaUrl || '');
  }, [blockId, ty.ctaUrl]);

  const trimmedUrl = urlDraft.trim();
  const normalizedDraftHref = trimmedUrl ? normalizeThankYouCtaHref(trimmedUrl) : null;
  const urlInvalid = Boolean(trimmedUrl && !normalizedDraftHref);

  function setMode(mode: LandingPageAfterSubmitMode) {
    onChange({
      ...(value || {}),
      mode,
    });
  }

  function patchTy(partial: Partial<LandingPageThankYouConfig>) {
    onChange({
      ...(value || {}),
      mode: activeMode,
      thankYou: {
        ...ty,
        ...partial,
      },
    });
  }

  function applyPreset(presetConfig: LandingPageThankYouConfig) {
    onChange(
      buildPresetThankYouConfig(value, presetConfig, ty.ctaUrl || normalizedDraftHref || ''),
    );
  }

  const resolvedModel = resolveEffectiveThankYouConfig({
    spec: {
      ...spec,
      thankYouPage: { mode: activeMode, thankYou: ty },
      blocks: spec.blocks.map((b) =>
        b.id === blockId
          ? ({ ...b, afterSubmit: { mode: activeMode, thankYou: ty } } as typeof b)
          : b,
      ),
    },
    blockId,
    contactConfig,
    pageName,
  });

  return (
    <div
      className="space-y-2.5 rounded border border-emerald-500/30 bg-emerald-500/5 p-2.5"
      data-lp-thank-you-inspector="1"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase text-emerald-300">
          Sau khi điền Form
        </span>
        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
          {value?.mode ? 'Đã chọn' : 'Mặc định tự bật'}
        </span>
      </div>

      {scopeNote ? (
        <div
          data-lp-ty-scope-note="1"
          className="rounded border border-emerald-400/25 bg-emerald-500/10 px-2 py-1.5 text-[11px] font-medium text-emerald-100"
        >
          {scopeNote}
        </div>
      ) : null}

      {onOpenCanvasEditor ? (
        <button
          type="button"
          data-lp-ty-open-canvas="1"
          onClick={onOpenCanvasEditor}
          className="w-full rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30"
        >
          Mở giao diện Trang Cảm ơn để xem &amp; sửa ↗
        </button>
      ) : null}

      <div className="space-y-1">
        {MODE_OPTIONS.map((opt) => {
          const selected = activeMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-lp-ty-mode={opt.id}
              onClick={() => setMode(opt.id)}
              className={`w-full rounded border px-2 py-1.5 text-left transition ${
                selected
                  ? 'border-emerald-400 bg-emerald-500/20 text-white'
                  : 'border-white/10 bg-zinc-900/60 text-white/75 hover:border-white/25'
              }`}
            >
              <div className="text-xs font-semibold">{opt.label}</div>
              <div className="text-[10px] text-white/60">{opt.desc}</div>
            </button>
          );
        })}
      </div>

      {activeMode === 'inline' ? (
        <div
          data-lp-ty-inline-hint="1"
          className="rounded border border-amber-400/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-amber-100"
        >
          Đang chọn <strong>Chỉ báo chữ tại chỗ</strong>: Form sẽ hiện lời cảm ơn ngay trong khung
          Form (sửa ở mục &quot;Lời cảm ơn sau khi gửi&quot; của Form) và không mở trang /cam-on.
        </div>
      ) : null}

      {activeMode !== 'inline' ? (
        <div className="space-y-3 border-t border-white/15 pt-2.5">
          <div>
            <Label className="text-xs font-bold text-white/90">Chọn nhanh 1 chạm</Label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {LANDING_PAGE_THANK_YOU_PRESETS.map((p) => {
                const isActive =
                  (ty.subject || resolvedModel.subject) === p.config.subject &&
                  (ty.heading || resolvedModel.heading) === p.config.heading;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-lp-ty-preset={p.id}
                    onClick={() => applyPreset(p.config)}
                    title={p.description}
                    className={`min-h-[40px] rounded-lg border-2 px-1.5 py-1.5 text-xs font-bold leading-snug transition ${
                      isActive
                        ? 'border-emerald-300 bg-emerald-500 text-slate-950 shadow-sm'
                        : 'border-white/25 bg-zinc-900/80 text-white hover:border-emerald-400 hover:bg-emerald-950/60'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white/90">Bảng màu</span>
            <div className="flex items-center gap-2">
              {(Object.keys(LANDING_PAGE_THANK_YOU_THEMES) as LandingPageThankYouTheme[]).map(
                (themeId) => {
                  const th = LANDING_PAGE_THANK_YOU_THEMES[themeId];
                  const active = (ty.theme || 'crimson') === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      data-lp-ty-theme={themeId}
                      title={th.name}
                      onClick={() => patchTy({ theme: themeId })}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border-2 text-white transition ${
                        active
                          ? 'scale-110 border-white ring-2 ring-emerald-300'
                          : 'border-white/40 opacity-90 hover:scale-105 hover:opacity-100'
                      }`}
                      style={{ background: th.badgeBg }}
                      aria-label={th.name}
                    >
                      {active ? <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden /> : null}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-sky-400/40 bg-sky-500/10 p-2.5">
            <Label className="text-xs font-bold text-sky-100">Chữ trên nút CTA</Label>
            <Input
              ref={ctaLabelInputRef}
              data-lp-ty-input="ctaLabel"
              value={ctaLabelDraft}
              placeholder={resolvedModel.ctaLabel}
              onFocus={() => {
                ctaLabelFocusedRef.current = true;
              }}
              onBlur={() => {
                ctaLabelFocusedRef.current = false;
                setCtaLabelDraft(ty.ctaLabel || '');
              }}
              onChange={(e) => {
                const next = e.target.value;
                setCtaLabelDraft(next);
                patchTy({ ctaLabel: next });
              }}
            />
            <Label className="text-xs font-bold text-sky-100">
              Link gắn vào nút (Zalo / Web / SĐT)
            </Label>
            <Input
              ref={ctaUrlInputRef}
              data-lp-ty-input="ctaUrl"
              value={urlDraft}
              placeholder="VD: https://zalo.me/... hoặc 0909123456"
              onFocus={() => {
                ctaUrlFocusedRef.current = true;
              }}
              onBlur={() => {
                ctaUrlFocusedRef.current = false;
                const trimmed = urlDraft.trim();
                if (!trimmed) {
                  setUrlDraft('');
                  return;
                }
                const valid = normalizeThankYouCtaHref(trimmed);
                if (valid) setUrlDraft(valid);
              }}
              onChange={(e) => {
                const next = e.target.value;
                setUrlDraft(next);
                const t = next.trim();
                if (!t) {
                  patchTy({ ctaUrl: undefined });
                  return;
                }
                const valid = normalizeThankYouCtaHref(t);
                if (valid) patchTy({ ctaUrl: valid });
              }}
            />
            {urlInvalid ? (
              <p className="text-xs font-medium text-red-300" data-lp-ty-url-error="1">
                Link không hợp lệ hoặc không an toàn (chỉ nhận https://, zalo.me/..., m.me/... hoặc
                SĐT).
              </p>
            ) : !trimmedUrl && resolvedModel.ctaUrl ? (
              <p className="text-xs text-emerald-200">
                Đang tự lấy kênh liên hệ của trang: {resolvedModel.ctaUrl}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Tiêu đề xác nhận</Label>
            <Input
              data-lp-ty-input="heading"
              value={ty.heading ?? ''}
              placeholder={resolvedModel.heading}
              onChange={(e) => patchTy({ heading: e.target.value })}
            />
          </div>

          <div>
            <Label className="text-[11px]">Tên dịch vụ / chương trình</Label>
            <Input
              data-lp-ty-input="subject"
              value={ty.subject ?? ''}
              placeholder={resolvedModel.subject}
              onChange={(e) => patchTy({ subject: e.target.value })}
            />
          </div>

          <div>
            <Label className="text-[11px]">Mô tả ngắn (1–2 dòng)</Label>
            <textarea
              data-lp-ty-input="stepDesc"
              rows={2}
              value={ty.stepDesc ?? ''}
              placeholder={resolvedModel.stepDesc}
              onChange={(e) => patchTy({ stepDesc: e.target.value })}
              className="w-full rounded border border-white/15 bg-zinc-900 px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <Label className="text-[11px]">Thương hiệu</Label>
              <Input
                data-lp-ty-input="brand"
                value={ty.brand ?? ''}
                placeholder={resolvedModel.brand}
                onChange={(e) => patchTy({ brand: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-[11px]">Nhãn card</Label>
              <Input
                data-lp-ty-input="kicker"
                value={ty.kicker ?? ''}
                placeholder={resolvedModel.kicker}
                onChange={(e) => patchTy({ kicker: e.target.value })}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-white/95">
            <input
              type="checkbox"
              checked={ty.showMeta === true}
              onChange={(e) => patchTy({ showMeta: e.target.checked })}
            />
            Hiện dòng thời gian &amp; hình thức trên Card
          </label>

          {ty.showMeta === true ? (
            <div className="grid grid-cols-2 gap-1.5">
              <Input
                placeholder="VD: Chủ nhật 19h30"
                value={ty.time ?? ''}
                onChange={(e) => patchTy({ time: e.target.value })}
              />
              <Input
                placeholder="VD: Qua Zalo / Zoom"
                value={ty.place ?? ''}
                onChange={(e) => patchTy({ place: e.target.value })}
              />
            </div>
          ) : null}

          <div>
            <Label className="text-[11px]">Dòng nhấn (Bước tiếp theo)</Label>
            <Input
              data-lp-ty-input="stepTitle"
              value={ty.stepTitle ?? ''}
              placeholder={resolvedModel.stepTitle}
              onChange={(e) => patchTy({ stepTitle: e.target.value })}
            />
          </div>

          <div>
            <Label className="text-[11px]">Chú thích nhỏ dưới nút</Label>
            <Input
              data-lp-ty-input="hint"
              value={ty.hint ?? ''}
              placeholder={resolvedModel.hint}
              onChange={(e) => patchTy({ hint: e.target.value })}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-white/95">
            <input
              type="checkbox"
              checked={ty.showAux !== false}
              onChange={(e) => patchTy({ showAux: e.target.checked })}
            />
            Hiện nút Sao chép link &amp; Quay lại trang
          </label>

          {!hideMiniPreview ? (
            <>
              <button
                type="button"
                data-lp-ty-preview-toggle="1"
                onClick={() => setShowMiniPreview((v) => !v)}
                className="w-full rounded border border-white/15 bg-zinc-900 px-2 py-1.5 text-xs font-medium text-white/85 hover:border-emerald-400/50"
              >
                {showMiniPreview ? 'Ẩn xem trước' : 'Xem trước Trang Cảm Ơn'}
              </button>

              {showMiniPreview ? (
                <div
                  data-lp-ty-mini-preview="1"
                  className="overflow-hidden rounded-lg border border-white/15"
                >
                  <LandingPageThankYouView model={resolvedModel} compact />
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
