'use client';

import { useEffect, useState } from 'react';
import {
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
  onChange,
}: {
  blockId: string;
  spec: LandingPageSpec;
  value?: LandingPageLeadFormAfterSubmitConfig;
  contactConfig?: LandingPageContactPublicConfig | null;
  pageName?: string;
  onChange: (next: LandingPageLeadFormAfterSubmitConfig) => void;
}) {
  const activeMode: LandingPageAfterSubmitMode = value?.mode ?? 'thank_you_page';
  const ty = value?.thankYou ?? {};
  const [urlDraft, setUrlDraft] = useState(ty.ctaUrl || '');
  const [showMiniPreview, setShowMiniPreview] = useState(false);

  useEffect(() => {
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
    const keptUrl = ty.ctaUrl || normalizedDraftHref || '';
    onChange({
      mode: activeMode === 'inline' ? 'thank_you_page' : activeMode,
      thankYou: {
        ...presetConfig,
        ...(keptUrl ? { ctaUrl: keptUrl } : {}),
      },
    });
  }

  const resolvedModel = resolveEffectiveThankYouConfig({
    spec: {
      ...spec,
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

      {activeMode !== 'inline' ? (
        <div className="space-y-2 border-t border-white/10 pt-2">
          <div>
            <Label className="text-[11px] text-white/70">Chọn nhanh 1 chạm</Label>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {LANDING_PAGE_THANK_YOU_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-lp-ty-preset={p.id}
                  onClick={() => applyPreset(p.config)}
                  title={p.description}
                  className="rounded border border-white/15 bg-zinc-900/70 px-1.5 py-1 text-[10px] font-medium text-white/85 hover:border-emerald-400/60 hover:text-white"
                >
                  {p.label}
                </button>
              ))}
            </div>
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

          <div>
            <Label className="text-[11px]">Tên dịch vụ / chương trình</Label>
            <Input
              data-lp-ty-input="subject"
              value={ty.subject ?? ''}
              placeholder={resolvedModel.subject}
              onChange={(e) => patchTy({ subject: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-[11px] text-white/80">
            <input
              type="checkbox"
              checked={ty.showMeta === true}
              onChange={(e) => patchTy({ showMeta: e.target.checked })}
            />
            Hiện dòng thời gian & hình thức trên Card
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

          <div className="space-y-1.5 rounded border border-sky-500/30 bg-sky-500/5 p-2">
            <Label className="text-[11px] font-semibold text-sky-200">Chữ trên nút CTA</Label>
            <Input
              data-lp-ty-input="ctaLabel"
              value={ty.ctaLabel ?? ''}
              placeholder={resolvedModel.ctaLabel}
              onChange={(e) => patchTy({ ctaLabel: e.target.value })}
            />
            <Label className="text-[11px] font-semibold text-sky-200">
              Link gắn vào nút (Zalo / Web / SĐT)
            </Label>
            <Input
              data-lp-ty-input="ctaUrl"
              value={urlDraft}
              placeholder="VD: https://zalo.me/... hoặc 0909123456"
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
              <p className="text-[10px] font-medium text-red-300" data-lp-ty-url-error="1">
                Link không hợp lệ hoặc không an toàn (chỉ nhận https://, zalo.me/..., m.me/... hoặc
                SĐT).
              </p>
            ) : !trimmedUrl && resolvedModel.ctaUrl ? (
              <p className="text-[10px] text-emerald-300/90">
                Đang tự lấy kênh liên hệ của trang: {resolvedModel.ctaUrl}
              </p>
            ) : null}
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

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-white/75">Bảng màu</span>
            <div className="flex items-center gap-1.5">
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
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        active ? 'scale-110 border-white' : 'border-white/25 opacity-75'
                      }`}
                      style={{ background: th.badgeBg }}
                      aria-label={th.name}
                    />
                  );
                },
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-[11px] text-white/80">
            <input
              type="checkbox"
              checked={ty.showAux !== false}
              onChange={(e) => patchTy({ showAux: e.target.checked })}
            />
            Hiện nút Sao chép link & Quay lại trang
          </label>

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
        </div>
      ) : null}
    </div>
  );
}
