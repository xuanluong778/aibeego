import type {
  LandingPageBlock,
  LandingPagePricingPlan,
  LandingPageSpec,
} from './landing-page-types';

const SAFE_CTA_URL_RE = /^(#[\w-]+|\/[^\s]*|https?:\/\/[^\s]+|tel:[+\d\s().-]+)$/i;
const VND_INPUT_RE = /^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+)$/;
const VND_MAX = 999_999_999_999_999;

export function parseSimpleEditVnd(raw?: string | number | null): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 0 || raw > VND_MAX) {
      throw new Error('Giá VNĐ phải là số nguyên không âm (tối đa 999.999.999.999.999).');
    }
    return raw;
  }
  const trimmed = raw
    .trim()
    .replace(/\u00a0/g, ' ')
    .replace(/\s*(?:₫|đ|vnđ|vnd|đồng)$/i, '')
    .trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('-')) {
    throw new Error('Giá không được là số âm.');
  }
  if (!VND_INPUT_RE.test(trimmed)) {
    throw new Error('Giá không hợp lệ — nhập số nguyên VNĐ (ví dụ 399000 hoặc 0).');
  }
  const amount = Number(trimmed.replace(/[., ]/g, ''));
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > VND_MAX) {
    throw new Error('Giá VNĐ phải là số nguyên không âm hợp lệ.');
  }
  return amount;
}

export function formatSimpleEditVnd(amount: number): string {
  const safe = Math.max(0, Math.floor(amount));
  return `${safe.toLocaleString('vi-VN')}đ`;
}

export type SimplePricePairResult = {
  originalAmount: number | null;
  saleAmount: number | null;
  originalLabel?: string;
  priceLabel?: string;
  percentLabel?: string;
};

export function validateSimplePricePair(
  originalRaw?: string | number | null,
  saleRaw?: string | number | null,
): SimplePricePairResult {
  const originalAmount = parseSimpleEditVnd(originalRaw);
  const saleAmount = parseSimpleEditVnd(saleRaw);
  if (originalAmount !== null && saleAmount !== null && saleAmount > originalAmount) {
    throw new Error(
      `Giá ưu đãi (${formatSimpleEditVnd(saleAmount)}) không được lớn hơn giá gốc (${formatSimpleEditVnd(originalAmount)}).`,
    );
  }
  if (originalAmount === null && saleAmount === null) {
    return { originalAmount: null, saleAmount: null };
  }
  const current = saleAmount !== null ? saleAmount : originalAmount!;
  const originalLabel =
    originalAmount !== null && saleAmount !== null && originalAmount > saleAmount
      ? formatSimpleEditVnd(originalAmount)
      : undefined;
  let percentLabel: string | undefined;
  if (
    originalAmount !== null &&
    saleAmount !== null &&
    originalAmount > saleAmount &&
    originalAmount > 0
  ) {
    const pct =
      Number((BigInt(originalAmount - saleAmount) * 10000n) / BigInt(originalAmount)) / 100;
    percentLabel = `${pct.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
  }
  return {
    originalAmount,
    saleAmount,
    originalLabel,
    priceLabel: formatSimpleEditVnd(current),
    percentLabel,
  };
}

export function sanitizeSimplePlainText(value: string, maxLen = 500): string {
  // Keep TAB/LF/CR and Unicode; remove the same C0/DEL set as before.
  const cleaned = value.replace(/[^\t\n\r\u0020-\u007e\u0080-\uffff]/g, '').trim();
  return cleaned.slice(0, maxLen);
}

export function validateSimpleCtaUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '#lead-form';
  if (!SAFE_CTA_URL_RE.test(trimmed)) {
    throw new Error(
      'Đích nút CTA không hợp lệ (chỉ dùng #lead-form, /duong-dan hoặc https://...).',
    );
  }
  return trimmed.slice(0, 500);
}

export function isSimpleBlockLocked(spec: LandingPageSpec, block: LandingPageBlock): boolean {
  const elLocks = spec.meta?.elementLocked || {};
  const byId = new Map(spec.blocks.map((b) => [b.id, b]));
  const seen = new Set<string>();
  let cur: LandingPageBlock | undefined = block;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    if (cur.locked === true || elLocks[cur.id] === true || elLocks[`section:${cur.id}`] === true) {
      return true;
    }
    const parentId: string | undefined = cur.sectionPlacement?.sectionId;
    cur = parentId ? byId.get(parentId) : undefined;
  }
  return false;
}

export type SimplePricingPlanDraft = {
  blockId: string;
  planId: string;
  locked: boolean;
  name: string;
  originalPrice: string;
  price: string;
};

export type SimpleFeatureItemDraft = {
  blockId: string;
  itemId: string;
  locked: boolean;
  title: string;
  description: string;
};

export type SimpleEditDraftModel = {
  brandHeadline: string;
  heroBlockId: string | null;
  heroLocked: boolean;
  heroHeadline: string;
  heroSubheadline: string;
  heroBody: string;
  heroCtaLabel: string;
  heroCtaUrl: string;
  heroImageUrl: string | null;
  heroImageAlt: string;
  ctaBlockId: string | null;
  ctaLocked: boolean;
  ctaHeadline: string;
  ctaLabel: string;
  ctaUrl: string;
  leadFormBlockId: string | null;
  leadFormLocked: boolean;
  leadFormHeadline: string;
  leadFormSubheadline: string;
  leadFormSubmitLabel: string;
  footerBlockId: string | null;
  footerLocked: boolean;
  footerBody: string;
  plans: SimplePricingPlanDraft[];
  features: SimpleFeatureItemDraft[];
};

function rawAmountString(formatted?: string | null): string {
  if (!formatted) return '';
  try {
    const parsed = parseSimpleEditVnd(formatted);
    return parsed === null ? '' : String(parsed);
  } catch {
    return formatted;
  }
}

export function extractSimpleEditModel(spec: LandingPageSpec): SimpleEditDraftModel {
  const header = spec.blocks.find((b) => b.type === 'Header' && b.enabled);
  const hero = spec.blocks.find((b) => b.type === 'Hero' && b.enabled);
  const cta = spec.blocks.find((b) => b.type === 'CTA' && b.enabled);
  const leadForm = spec.blocks.find((b) => b.type === 'LeadForm' && b.enabled);
  const footer = spec.blocks.find((b) => b.type === 'Footer' && b.enabled);

  const plans: SimplePricingPlanDraft[] = [];
  const features: SimpleFeatureItemDraft[] = [];
  for (const b of spec.blocks) {
    if (!b.enabled) continue;
    const locked = isSimpleBlockLocked(spec, b);
    if (b.type === 'Pricing') {
      for (const p of b.plans) {
        plans.push({
          blockId: b.id,
          planId: p.id,
          locked,
          name: p.name || '',
          originalPrice: rawAmountString(p.originalPrice),
          price: rawAmountString(p.price),
        });
      }
    } else if (b.type === 'Features') {
      for (const it of b.items.slice(0, 6)) {
        features.push({
          blockId: b.id,
          itemId: it.id,
          locked,
          title: it.title || '',
          description: it.description || '',
        });
      }
    }
  }

  return {
    brandHeadline: header && 'headline' in header ? header.headline || '' : '',
    heroBlockId: hero?.id || null,
    heroLocked: hero ? isSimpleBlockLocked(spec, hero) : false,
    heroHeadline: hero && 'headline' in hero ? hero.headline || '' : '',
    heroSubheadline: hero && 'subheadline' in hero ? hero.subheadline || '' : '',
    heroBody: hero && 'body' in hero ? hero.body || '' : '',
    heroCtaLabel: hero && 'ctaLabel' in hero ? hero.ctaLabel || '' : '',
    heroCtaUrl: hero && 'ctaUrl' in hero ? hero.ctaUrl || '#lead-form' : '#lead-form',
    heroImageUrl: hero && 'imageUrl' in hero ? (hero.imageUrl ?? null) : null,
    heroImageAlt: hero && 'imageStyle' in hero ? hero.imageStyle?.alt || '' : '',
    ctaBlockId: cta?.id || null,
    ctaLocked: cta ? isSimpleBlockLocked(spec, cta) : false,
    ctaHeadline: cta && 'headline' in cta ? cta.headline || '' : '',
    ctaLabel: cta && 'ctaLabel' in cta ? cta.ctaLabel || '' : '',
    ctaUrl: cta && 'ctaUrl' in cta ? cta.ctaUrl || '#lead-form' : '#lead-form',
    leadFormBlockId: leadForm?.id || null,
    leadFormLocked: leadForm ? isSimpleBlockLocked(spec, leadForm) : false,
    leadFormHeadline: leadForm && 'headline' in leadForm ? leadForm.headline || '' : '',
    leadFormSubheadline: leadForm && 'subheadline' in leadForm ? leadForm.subheadline || '' : '',
    leadFormSubmitLabel: leadForm && 'submitLabel' in leadForm ? leadForm.submitLabel || '' : '',
    footerBlockId: footer?.id || null,
    footerLocked: footer ? isSimpleBlockLocked(spec, footer) : false,
    footerBody: footer && 'body' in footer ? footer.body || '' : '',
    plans,
    features,
  };
}

export type SimpleEditPatchInput = Partial<SimpleEditDraftModel>;

export function applySimpleEditPatch(
  spec: LandingPageSpec,
  patch: SimpleEditPatchInput,
): { ok: true; spec: LandingPageSpec } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const next = structuredClone(spec);
  const byId = new Map(next.blocks.map((b) => [b.id, b]));

  if (
    patch.heroBlockId ||
    patch.heroHeadline !== undefined ||
    patch.heroSubheadline !== undefined ||
    patch.heroCtaLabel !== undefined ||
    patch.heroImageUrl !== undefined ||
    patch.heroImageAlt !== undefined
  ) {
    const hero = patch.heroBlockId
      ? byId.get(patch.heroBlockId)
      : next.blocks.find((b) => b.type === 'Hero' && b.enabled);
    if (hero && hero.type === 'Hero') {
      if (isSimpleBlockLocked(spec, hero)) {
        errors.hero = 'Phần đầu trang đang bị khóa, không thể chỉnh sửa.';
      } else {
        if (patch.heroHeadline !== undefined)
          hero.headline = sanitizeSimplePlainText(patch.heroHeadline, 180);
        if (patch.heroSubheadline !== undefined)
          hero.subheadline = sanitizeSimplePlainText(patch.heroSubheadline, 400);
        if (patch.heroBody !== undefined) hero.body = sanitizeSimplePlainText(patch.heroBody, 400);
        if (patch.heroCtaLabel !== undefined)
          hero.ctaLabel = sanitizeSimplePlainText(patch.heroCtaLabel, 80);
        if (patch.heroCtaUrl !== undefined) {
          try {
            hero.ctaUrl = validateSimpleCtaUrl(patch.heroCtaUrl);
          } catch (e) {
            errors.heroCtaUrl = e instanceof Error ? e.message : 'URL CTA không hợp lệ';
          }
        }
        if (patch.heroImageUrl !== undefined) hero.imageUrl = patch.heroImageUrl;
        if (patch.heroImageAlt !== undefined) {
          hero.imageStyle = {
            ...(hero.imageStyle || {}),
            alt: sanitizeSimplePlainText(patch.heroImageAlt, 160),
          };
        }
      }
    }
  }

  if (Array.isArray(patch.plans)) {
    for (const pPatch of patch.plans) {
      const blk = byId.get(pPatch.blockId);
      if (!blk || blk.type !== 'Pricing') continue;
      if (isSimpleBlockLocked(spec, blk)) {
        errors[`plan:${pPatch.planId}`] = 'Bảng giá đang bị khóa, không thể chỉnh sửa.';
        continue;
      }
      const plan = blk.plans.find((x) => x.id === pPatch.planId) as
        LandingPagePricingPlan | undefined;
      if (!plan) continue;
      try {
        const pair = validateSimplePricePair(pPatch.originalPrice, pPatch.price);
        plan.name = sanitizeSimplePlainText(pPatch.name, 120) || plan.name;
        if (
          pair.originalAmount !== null &&
          (pair.saleAmount === null || pair.originalAmount > pair.saleAmount)
        ) {
          plan.originalPrice = formatSimpleEditVnd(pair.originalAmount);
        } else {
          delete plan.originalPrice;
        }
        if (pair.priceLabel !== undefined) {
          plan.price = pair.priceLabel;
        }
      } catch (e) {
        errors[`plan:${pPatch.planId}`] = e instanceof Error ? e.message : 'Giá không hợp lệ';
      }
    }
  }

  if (Array.isArray(patch.features)) {
    for (const fPatch of patch.features) {
      const blk = byId.get(fPatch.blockId);
      if (!blk || blk.type !== 'Features') continue;
      if (isSimpleBlockLocked(spec, blk)) {
        errors[`feature:${fPatch.itemId}`] = 'Khối dịch vụ đang bị khóa, không thể chỉnh sửa.';
        continue;
      }
      const item = blk.items.find((x) => x.id === fPatch.itemId);
      if (!item) continue;
      item.title = sanitizeSimplePlainText(fPatch.title, 160);
      item.description = sanitizeSimplePlainText(fPatch.description, 400);
    }
  }

  if (
    patch.ctaBlockId &&
    (patch.ctaHeadline !== undefined || patch.ctaLabel !== undefined || patch.ctaUrl !== undefined)
  ) {
    const cta = byId.get(patch.ctaBlockId);
    if (cta && cta.type === 'CTA') {
      if (isSimpleBlockLocked(spec, cta)) {
        errors.cta = 'Khối CTA đang bị khóa, không thể chỉnh sửa.';
      } else {
        if (patch.ctaHeadline !== undefined)
          cta.headline = sanitizeSimplePlainText(patch.ctaHeadline, 180);
        if (patch.ctaLabel !== undefined)
          cta.ctaLabel = sanitizeSimplePlainText(patch.ctaLabel, 80);
        if (patch.ctaUrl !== undefined) {
          try {
            cta.ctaUrl = validateSimpleCtaUrl(patch.ctaUrl);
          } catch (e) {
            errors.ctaUrl = e instanceof Error ? e.message : 'URL CTA không hợp lệ';
          }
        }
      }
    }
  }

  if (
    patch.leadFormBlockId &&
    (patch.leadFormHeadline !== undefined ||
      patch.leadFormSubheadline !== undefined ||
      patch.leadFormSubmitLabel !== undefined)
  ) {
    const lf = byId.get(patch.leadFormBlockId);
    if (lf && lf.type === 'LeadForm') {
      if (isSimpleBlockLocked(spec, lf)) {
        errors.leadForm = 'Khối Form đang bị khóa, không thể chỉnh sửa.';
      } else {
        // Only update visual copy labels — never touch lf.fields, lf.crm, or lf.id
        if (patch.leadFormHeadline !== undefined)
          lf.headline = sanitizeSimplePlainText(patch.leadFormHeadline, 160);
        if (patch.leadFormSubheadline !== undefined)
          lf.subheadline = sanitizeSimplePlainText(patch.leadFormSubheadline, 300);
        if (patch.leadFormSubmitLabel !== undefined)
          lf.submitLabel = sanitizeSimplePlainText(patch.leadFormSubmitLabel, 60);
      }
    }
  }

  if (patch.footerBlockId && patch.footerBody !== undefined) {
    const ft = byId.get(patch.footerBlockId);
    if (ft && ft.type === 'Footer') {
      if (isSimpleBlockLocked(spec, ft)) {
        errors.footer = 'Chân trang đang bị khóa, không thể chỉnh sửa.';
      } else {
        ft.body = sanitizeSimplePlainText(patch.footerBody, 300);
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, spec: next };
}
