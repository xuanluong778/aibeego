'use client';

import { useEffect, useState } from 'react';
import {
  applySimpleEditPatch,
  extractSimpleEditModel,
  validateSimplePricePair,
  type LandingPageSpec,
  type SimpleEditDraftModel,
  type SimpleEditPatchInput,
} from '@marketingspa/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LandingPageImageField } from './landing-page-image-field';

type Props = {
  pageId: string;
  spec: LandingPageSpec;
  saving: boolean;
  publishing: boolean;
  saveConflict: boolean;
  saveFailed: boolean;
  saveMessage: string;
  canWrite: boolean;
  onApplyAndSave: (
    nextSpec: LandingPageSpec,
  ) => Promise<{ ok: boolean; error?: string; conflict?: boolean }>;
  onRetrySave: () => Promise<{ ok: boolean; error?: string; conflict?: boolean }>;
  onSwitchAdvanced: () => void;
};

/**
 * Simple manual editor for non-technical Spa owners (`C04` / `SP1-EDIT01..08`).
 * Allows safe edits to text, service names, VND prices, hero photo/alt, and CTA copy
 * while blocking Row/Column, CRM, tracking, and locked-section mutations.
 */
export function LandingPageSimpleEditor({
  pageId,
  spec,
  saving,
  publishing,
  saveConflict,
  saveFailed,
  saveMessage,
  canWrite,
  onApplyAndSave,
  onRetrySave,
  onSwitchAdvanced,
}: Props) {
  const [draft, setDraft] = useState<SimpleEditDraftModel>(() => extractSimpleEditModel(spec));
  const [dirty, setDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    // Preserve uncommitted typed values across transient save failures; re-sync when clean spec arrives.
    if (!dirty && !saveFailed) {
      setDraft(extractSimpleEditModel(spec));
      setFieldErrors({});
      setLocalError(null);
    }
  }, [spec, dirty, saveFailed]);

  function updateDraft(updater: (prev: SimpleEditDraftModel) => SimpleEditDraftModel) {
    setDirty(true);
    setLocalError(null);
    setDraft(updater);
  }

  function validateLivePrices(model: SimpleEditDraftModel): Record<string, string> {
    const nextErrs: Record<string, string> = {};
    for (const p of model.plans) {
      if (p.locked) continue;
      try {
        validateSimplePricePair(p.originalPrice, p.price);
      } catch (e) {
        nextErrs[`plan:${p.planId}`] = e instanceof Error ? e.message : 'Giá không hợp lệ';
      }
    }
    return nextErrs;
  }

  async function handleSave() {
    if (!canWrite) {
      setLocalError('Tài khoản chỉ có quyền xem, không được sửa nội dung.');
      return;
    }
    if (saveConflict) {
      setLocalError('Bản nháp đang có xung đột phiên bản — hãy tải bản mới nhất trước.');
      return;
    }
    const priceErrors = validateLivePrices(draft);
    const unlockedPatch: SimpleEditPatchInput = {
      plans: draft.plans.filter((p) => !p.locked),
      features: draft.features.filter((f) => !f.locked),
    };
    if (!draft.heroLocked && draft.heroBlockId) {
      unlockedPatch.heroBlockId = draft.heroBlockId;
      unlockedPatch.heroHeadline = draft.heroHeadline;
      unlockedPatch.heroSubheadline = draft.heroSubheadline;
      unlockedPatch.heroBody = draft.heroBody;
      unlockedPatch.heroCtaLabel = draft.heroCtaLabel;
      unlockedPatch.heroCtaUrl = draft.heroCtaUrl;
      unlockedPatch.heroImageUrl = draft.heroImageUrl;
      unlockedPatch.heroImageAlt = draft.heroImageAlt;
    }
    if (!draft.ctaLocked && draft.ctaBlockId) {
      unlockedPatch.ctaBlockId = draft.ctaBlockId;
      unlockedPatch.ctaHeadline = draft.ctaHeadline;
      unlockedPatch.ctaLabel = draft.ctaLabel;
      unlockedPatch.ctaUrl = draft.ctaUrl;
    }
    if (!draft.leadFormLocked && draft.leadFormBlockId) {
      unlockedPatch.leadFormBlockId = draft.leadFormBlockId;
      unlockedPatch.leadFormHeadline = draft.leadFormHeadline;
      unlockedPatch.leadFormSubheadline = draft.leadFormSubheadline;
      unlockedPatch.leadFormSubmitLabel = draft.leadFormSubmitLabel;
    }
    if (!draft.footerLocked && draft.footerBlockId) {
      unlockedPatch.footerBlockId = draft.footerBlockId;
      unlockedPatch.footerBody = draft.footerBody;
    }
    const res = applySimpleEditPatch(spec, unlockedPatch);
    if (!res.ok) {
      setFieldErrors({ ...res.errors, ...priceErrors });
      setLocalError(Object.values(res.errors)[0] || 'Vui lòng kiểm tra dữ liệu đã nhập.');
      return;
    }
    setFieldErrors({});
    setLocalError(null);
    const persisted = await onApplyAndSave(res.spec);
    if (persisted.ok) {
      setDirty(false);
    } else {
      setDirty(true);
      setLocalError(persisted.error || 'Lưu thất bại — nội dung bạn nhập vẫn được giữ lại.');
    }
  }

  function handleCancel() {
    setDraft(extractSimpleEditModel(spec));
    setDirty(false);
    setFieldErrors({});
    setLocalError(null);
  }

  const busy = saving || publishing;
  const formDisabled = busy || !canWrite;

  return (
    <aside
      data-lp-simple-editor="1"
      className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0A3D30] text-white shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5">
        <div>
          <h2 className="text-sm font-semibold">Sửa nội dung đơn giản</h2>
          <p className="text-[11px] text-white/65">
            Chỉnh tên, mô tả, giá VNĐ, ảnh và nút kêu gọi.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 shrink-0 border-white/20 bg-transparent px-2 text-[11px] text-white hover:bg-white/10"
          data-lp-simple-switch-advanced
          onClick={onSwitchAdvanced}
        >
          Nâng cao
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3 text-xs">
        {!canWrite ? (
          <p
            className="rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-amber-100"
            role="alert"
            data-lp-simple-readonly
          >
            Bạn đang ở chế độ chỉ xem (thiếu quyền chỉnh sửa).
          </p>
        ) : null}

        {localError || saveFailed ? (
          <div
            className="space-y-2 rounded-lg border border-red-400/50 bg-red-950/70 p-2.5 text-red-100"
            role="alert"
            data-lp-simple-save-error="1"
          >
            <p>{localError || saveMessage || 'Lưu chưa thành công — dữ liệu nhập vẫn còn.'}</p>
            {saveFailed && !saveConflict ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                className="h-7 border-red-300/40 bg-red-900/40 text-xs text-white hover:bg-red-800/60"
                data-lp-simple-retry="1"
                onClick={() =>
                  void onRetrySave().then((r) => {
                    if (r.ok) {
                      setDirty(false);
                      setLocalError(null);
                    }
                  })
                }
                style={{ minHeight: 44 }}
              >
                Thử lại lưu
              </Button>
            ) : null}
          </div>
        ) : null}

        {draft.heroBlockId ? (
          <section
            className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5"
            data-lp-simple-section="hero"
            data-lp-simple-locked={draft.heroLocked ? '1' : '0'}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold uppercase tracking-wide text-white/80">
                Thông tin chính &amp; ảnh
              </span>
              {draft.heroLocked ? (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  Đã khóa
                </span>
              ) : null}
            </div>
            <div>
              <Label htmlFor="lp-simple-hero-headline" className="text-[11px] text-white/80">
                Tên Spa / Tiêu đề chính
              </Label>
              <Input
                id="lp-simple-hero-headline"
                data-lp-simple-hero-headline
                value={draft.heroHeadline}
                disabled={formDisabled || draft.heroLocked}
                onChange={(e) => updateDraft((p) => ({ ...p, heroHeadline: e.target.value }))}
                className="mt-1 h-8 bg-black/20 text-xs text-white"
              />
            </div>
            <div>
              <Label htmlFor="lp-simple-hero-sub" className="text-[11px] text-white/80">
                Mô tả ngắn
              </Label>
              <textarea
                id="lp-simple-hero-sub"
                data-lp-simple-hero-subheadline
                rows={2}
                value={draft.heroSubheadline}
                disabled={formDisabled || draft.heroLocked}
                onChange={(e) => updateDraft((p) => ({ ...p, heroSubheadline: e.target.value }))}
                className="mt-1 w-full rounded-md border border-white/15 bg-black/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <Label htmlFor="lp-simple-hero-body" className="text-[11px] text-white/80">
                Hotline / Điểm nổi bật
              </Label>
              <Input
                id="lp-simple-hero-body"
                data-lp-simple-hero-body
                value={draft.heroBody}
                disabled={formDisabled || draft.heroLocked}
                onChange={(e) => updateDraft((p) => ({ ...p, heroBody: e.target.value }))}
                className="mt-1 h-8 bg-black/20 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="lp-simple-hero-cta" className="text-[11px] text-white/80">
                  Chữ nút CTA
                </Label>
                <Input
                  id="lp-simple-hero-cta"
                  data-lp-simple-hero-cta
                  value={draft.heroCtaLabel}
                  disabled={formDisabled || draft.heroLocked}
                  onChange={(e) => updateDraft((p) => ({ ...p, heroCtaLabel: e.target.value }))}
                  className="mt-1 h-8 bg-black/20 text-xs text-white"
                />
              </div>
              <div>
                <Label htmlFor="lp-simple-hero-cta-url" className="text-[11px] text-white/80">
                  Đích CTA
                </Label>
                <Input
                  id="lp-simple-hero-cta-url"
                  data-lp-simple-hero-cta-url
                  value={draft.heroCtaUrl}
                  disabled={formDisabled || draft.heroLocked}
                  onChange={(e) => updateDraft((p) => ({ ...p, heroCtaUrl: e.target.value }))}
                  className="mt-1 h-8 bg-black/20 text-xs text-white"
                />
                {fieldErrors.heroCtaUrl ? (
                  <p className="mt-1 text-[11px] text-red-300" role="alert">
                    {fieldErrors.heroCtaUrl}
                  </p>
                ) : null}
              </div>
            </div>
            <LandingPageImageField
              pageId={pageId}
              label="Ảnh đại diện / dịch vụ"
              imageUrl={draft.heroImageUrl}
              imageStyle={{ alt: draft.heroImageAlt, fit: 'cover' }}
              disabled={formDisabled || draft.heroLocked}
              onChange={({ imageUrl, imageStyle }) =>
                updateDraft((p) => ({
                  ...p,
                  heroImageUrl: imageUrl,
                  heroImageAlt: imageStyle?.alt ?? p.heroImageAlt,
                }))
              }
            />
          </section>
        ) : null}

        {draft.plans.length ? (
          <section
            className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5"
            data-lp-simple-section="pricing"
          >
            <div className="font-semibold uppercase tracking-wide text-white/80">
              Bảng giá dịch vụ (VNĐ)
            </div>
            {draft.plans.map((plan) => {
              let previewLabel = '';
              let livePriceErr = fieldErrors[`plan:${plan.planId}`] || '';
              if (!livePriceErr) {
                try {
                  const pair = validateSimplePricePair(plan.originalPrice, plan.price);
                  previewLabel = [pair.originalLabel, pair.priceLabel].filter(Boolean).join(' → ');
                } catch (e) {
                  livePriceErr = e instanceof Error ? e.message : 'Giá không hợp lệ';
                }
              }
              return (
                <div
                  key={plan.planId}
                  className="space-y-2 rounded border border-white/10 bg-black/15 p-2"
                  data-lp-simple-plan={plan.planId}
                  data-lp-simple-locked={plan.locked ? '1' : '0'}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor={`lp-plan-name-${plan.planId}`}
                      className="text-[11px] text-white/80"
                    >
                      Tên gói / dịch vụ
                    </Label>
                    {plan.locked ? (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                        Đã khóa
                      </span>
                    ) : null}
                  </div>
                  <Input
                    id={`lp-plan-name-${plan.planId}`}
                    data-lp-simple-plan-name={plan.planId}
                    value={plan.name}
                    disabled={formDisabled || plan.locked}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateDraft((p) => ({
                        ...p,
                        plans: p.plans.map((x) =>
                          x.planId === plan.planId ? { ...x, name: val } : x,
                        ),
                      }));
                    }}
                    className="h-8 bg-black/20 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label
                        htmlFor={`lp-plan-orig-${plan.planId}`}
                        className="text-[11px] text-white/80"
                      >
                        Giá gốc (VNĐ)
                      </Label>
                      <Input
                        id={`lp-plan-orig-${plan.planId}`}
                        data-lp-simple-plan-original={plan.planId}
                        value={plan.originalPrice}
                        disabled={formDisabled || plan.locked}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFieldErrors((fe) => {
                            const next = { ...fe };
                            delete next[`plan:${plan.planId}`];
                            return next;
                          });
                          updateDraft((p) => ({
                            ...p,
                            plans: p.plans.map((x) =>
                              x.planId === plan.planId ? { ...x, originalPrice: val } : x,
                            ),
                          }));
                        }}
                        className="mt-1 h-8 bg-black/20 text-xs text-white"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor={`lp-plan-sale-${plan.planId}`}
                        className="text-[11px] text-white/80"
                      >
                        Giá ưu đãi (VNĐ)
                      </Label>
                      <Input
                        id={`lp-plan-sale-${plan.planId}`}
                        data-lp-simple-plan-price={plan.planId}
                        value={plan.price}
                        disabled={formDisabled || plan.locked}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFieldErrors((fe) => {
                            const next = { ...fe };
                            delete next[`plan:${plan.planId}`];
                            return next;
                          });
                          updateDraft((p) => ({
                            ...p,
                            plans: p.plans.map((x) =>
                              x.planId === plan.planId ? { ...x, price: val } : x,
                            ),
                          }));
                        }}
                        className="mt-1 h-8 bg-black/20 text-xs text-white"
                      />
                    </div>
                  </div>
                  {livePriceErr ? (
                    <p
                      className="text-[11px] text-red-300"
                      role="alert"
                      data-lp-simple-price-error={plan.planId}
                    >
                      {livePriceErr}
                    </p>
                  ) : previewLabel ? (
                    <p
                      className="text-[11px] text-emerald-200/90"
                      data-lp-simple-price-preview={plan.planId}
                    >
                      Hiển thị: {previewLabel}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </section>
        ) : null}

        {draft.features.length ? (
          <section
            className="space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-2.5"
            data-lp-simple-section="features"
          >
            <div className="font-semibold uppercase tracking-wide text-white/80">
              Danh sách dịch vụ nổi bật
            </div>
            {draft.features.map((feat) => (
              <div
                key={feat.itemId}
                className="space-y-1.5 rounded border border-white/10 bg-black/15 p-2"
                data-lp-simple-feature={feat.itemId}
                data-lp-simple-locked={feat.locked ? '1' : '0'}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-white/75">Dịch vụ</span>
                  {feat.locked ? (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                      Đã khóa
                    </span>
                  ) : null}
                </div>
                <Input
                  data-lp-simple-feature-title={feat.itemId}
                  value={feat.title}
                  disabled={formDisabled || feat.locked}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateDraft((p) => ({
                      ...p,
                      features: p.features.map((x) =>
                        x.itemId === feat.itemId ? { ...x, title: val } : x,
                      ),
                    }));
                  }}
                  className="h-8 bg-black/20 text-xs text-white"
                />
                <Input
                  data-lp-simple-feature-desc={feat.itemId}
                  value={feat.description}
                  disabled={formDisabled || feat.locked}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateDraft((p) => ({
                      ...p,
                      features: p.features.map((x) =>
                        x.itemId === feat.itemId ? { ...x, description: val } : x,
                      ),
                    }));
                  }}
                  className="h-8 bg-black/20 text-xs text-white"
                />
              </div>
            ))}
          </section>
        ) : null}

        {draft.leadFormBlockId ? (
          <section
            className="space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-2.5"
            data-lp-simple-section="lead-form"
            data-lp-simple-locked={draft.leadFormLocked ? '1' : '0'}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wide text-white/80">
                Tiêu đề Form &amp; nút gửi
              </span>
              {draft.leadFormLocked ? (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  Đã khóa
                </span>
              ) : null}
            </div>
            <Input
              data-lp-simple-form-headline
              value={draft.leadFormHeadline}
              disabled={formDisabled || draft.leadFormLocked}
              onChange={(e) => updateDraft((p) => ({ ...p, leadFormHeadline: e.target.value }))}
              placeholder="Tiêu đề Form đặt lịch"
              className="h-8 bg-black/20 text-xs text-white"
            />
            <Input
              data-lp-simple-form-submit
              value={draft.leadFormSubmitLabel}
              disabled={formDisabled || draft.leadFormLocked}
              onChange={(e) => updateDraft((p) => ({ ...p, leadFormSubmitLabel: e.target.value }))}
              placeholder="Nhãn nút gửi Form"
              className="h-8 bg-black/20 text-xs text-white"
            />
          </section>
        ) : null}
      </div>

      <div
        className="flex items-center gap-2 border-t border-white/10 bg-black/20 px-3 py-2.5"
        data-lp-simple-actions
      >
        <Button
          type="button"
          size="sm"
          className="min-h-[44px] flex-1 bg-[#F97316] text-xs font-semibold text-white hover:bg-[#ea6c0c]"
          disabled={formDisabled}
          data-lp-simple-save="1"
          onClick={() => void handleSave()}
        >
          {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-[44px] min-w-[68px] border-white/20 bg-transparent text-xs text-white hover:bg-white/10"
          disabled={busy || !dirty}
          data-lp-simple-cancel="1"
          onClick={handleCancel}
        >
          Hủy
        </Button>
      </div>
    </aside>
  );
}
