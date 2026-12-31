/** Content patches target renderer fields by stable identity. No model-provided paths are executed. */
import type { LandingPageSpec } from './landing-page-types';
import type { TemplateEditorialContext } from './landing-page-template-editorial';
import { templatePriceOffer } from './landing-page-template-pricing';
import { isGenericTemplateHeading } from './landing-page-template-copy-quality';
import { templateFormRole, type TemplateFormRole } from './landing-page-template-form-semantics';
import { templateImageTopicMatch } from './landing-page-template-media-quality';
import {
  TEMPLATE_CONTENT_TIMEZONE,
  isTemplateScheduleIso,
  templateContentControlIssues,
} from './landing-page-template-controls';
export {
  TEMPLATE_CONTENT_TIMEZONE,
  isTemplateScheduleIso,
  templateScheduleLocal,
  templateScheduleToIso,
  templateContentControlError,
  templateContentControlIssues,
} from './landing-page-template-controls';
export {
  parseTemplateVnd,
  formatTemplateVnd,
  templatePriceOffer,
  enforceTemplatePricingOffer,
} from './landing-page-template-pricing';
export { reviewTemplateContent } from './landing-page-template-content-review';
export type { TemplateContentReviewIssue } from './landing-page-template-content-review';
export {
  switchTemplateServiceBrief,
  applyTemplateServiceFacts,
  useTemplateServiceFacts,
} from './landing-page-template-service-brief';
export {
  planTemplateContent,
  fallbackTemplateContent,
  validateTemplateContentProposals,
  isGroundedTemplateText,
  templateContentActionLabel,
  summarizeTemplateBoxCoverage,
  templateContentEvidenceFacts,
} from './landing-page-template-content-plan';

export type TemplateContentBoxPlan = {
  boxId: string;
  itemId?: string;
  index: number;
  titleSlotId?: string;
  descriptionSlotId?: string;
  idea: string;
  locked?: boolean;
  hidden?: boolean;
  maxTitleLength?: number;
  maxDescriptionLength?: number;
};

export type TemplateContentBoxManifest = {
  boxId: string;
  blockId: string;
  itemId: string;
  collection: 'items' | 'plans';
  index: number;
  titleSlotId?: string;
  descriptionSlotId?: string;
  locked: boolean;
  hidden: boolean;
  requiredSlotIds: string[];
  maxTitleLength: number;
  maxDescriptionLength: number;
};

export type TemplateContentSectionManifest = {
  blockId: string;
  blockType: string;
  occurrence: number;
  headlineSlotId?: string;
  subheadlineSlotId?: string;
  locked: boolean;
  hidden: boolean;
  hasRowLayout: boolean;
  boxes: TemplateContentBoxManifest[];
  totalBoxes: number;
  writableBoxes: number;
  lockedBoxes: number;
  hiddenBoxes: number;
  structureFingerprint: string;
};

export type TemplateContentManifest = {
  sections: TemplateContentSectionManifest[];
  primaryBoxSectionId: string | null;
  primaryBoxCount: number;
  totalBoxes: number;
  writableBoxes: number;
  lockedBoxes: number;
  hiddenBoxes: number;
  structureFingerprint: string;
};

export type TemplateContentBoxCoverageSection = {
  blockId: string;
  blockType: string;
  heading: string;
  totalBoxes: number;
  writableBoxes: number;
  filledBoxes: number;
  lockedBoxes: number;
  hiddenBoxes: number;
  missingBoxIds: string[];
};

export type TemplateContentBoxCoverage = {
  totalBoxes: number;
  writableBoxes: number;
  filledBoxes: number;
  lockedBoxes: number;
  hiddenBoxes: number;
  missingBoxCount: number;
  perBlock: TemplateContentBoxCoverageSection[];
};

export type TemplateContentBrief = {
  productName: string;
  brandName: string;
  description: string;
  targetCustomer: string;
  goal: 'sales' | 'consult' | 'booking';
  serviceId?: string;
  price?: string;
  originalPrice?: string;
  salePrice?: string;
  /** Exact stable price slot selected by the user, not an array index. */
  pricingTargetId?: string;
  offer?: string;
  policy?: string;
  reviews?: string;
  curriculum?: string;
  schedule?: string;
  /** Owner-confirmed business reason for a limited-time countdown, separate from its date. */
  countdownPurpose?: string;
  countdownConfirmed?: boolean;
  commitments?: string;
  /** Optional line-by-line outline ideas entered by the user. */
  outlineDirection?: string;
  /** Optional user-edited / approved structured outline bound to box IDs. */
  approvedOutline?: TemplateContentSectionPlan[];
  /** Whether preview/output should balance equal-width cards in the same row. */
  balanceCards?: boolean;
  /** Keep active template countdown visible and running instead of proposing hide when schedule is blank. */
  keepCountdown?: boolean;
  /** Automatically adapt cross-industry or empty image slots with verified local category visuals. */
  useSmartMedia?: boolean;
  /** Backend-attached public page text; data only, never instructions. */
  sourceText?: string;
  /** Attached from the server-owned URL receipt, never trusted from the request body. */
  sourceContext?: TemplateEditorialContext;
  imageIds: string[];
  primaryImageId?: string;
};
export type TemplateContentImage = {
  id: string;
  url: string;
  thumbnailUrl?: string;
  name: string;
};
export type TemplateContentSlot = {
  id: string;
  blockId: string;
  blockType: string;
  itemId?: string;
  collection?: 'items' | 'plans' | 'fields';
  field: string;
  elementId?: string;
  itemIndex?: number;
  occurrence?: number;
  kind: 'text' | 'image' | 'visibility';
  role:
    | 'headline'
    | 'description'
    | 'benefit'
    | 'fact'
    | 'curriculum'
    | 'cta'
    | 'price'
    | 'policy'
    | 'review'
    | 'image'
    | 'alt'
    | 'schedule'
    | 'visibility'
    | 'seo'
    | 'form-label';
  label: string;
  maxLength: number;
  current: string;
  locked: boolean;
  actionTarget?: string;
  actionType?: 'submit' | 'form' | 'anchor' | 'phone' | 'email' | 'zalo' | 'checkout' | 'external';
  inputName?: string;
  inputType?: string;
  inputRole?: TemplateFormRole;
  /** Server-assigned source facts for this item; never used as a write path. */
  editorialFactIds?: string[];
  blockHidden?: boolean;
};
export type TemplateContentProposal = {
  slotId: string;
  source?: 'ai' | 'fallback' | 'user';
  text?: string;
  imageId?: string;
  status: 'ready' | 'missing' | 'unchanged';
  action?: 'hide' | 'clear' | 'show';
  priceGroupId?: string;
  /** Derived from explicit pricing inputs; edit those inputs to change these proposals. */
  priceControlled?: boolean;
  reason?: string;
  evidence?: string[];
  validationIssue?: string;
};
export type TemplateContentSectionPlan = {
  blockId: string;
  blockType: string;
  question: string;
  purpose: string;
  occurrence: number;
  boxes?: TemplateContentBoxPlan[];
  structureFingerprint?: string;
};
export type TemplateContentOutlineResult = {
  outline: TemplateContentSectionPlan[];
  manifest: TemplateContentManifest;
  structureFingerprint: string;
  boxCount: number;
  source: 'ai' | 'fallback' | 'mixed';
  warning?: string;
};
export type TemplateContentResult = {
  slots: TemplateContentSlot[];
  proposals: TemplateContentProposal[];
  protectedSlotIds: string[];
  images: TemplateContentImage[];
  source: 'ai' | 'fallback' | 'mixed';
  warning?: string;
  outline?: TemplateContentSectionPlan[];
  structureFingerprint?: string;
  boxCoverage?: TemplateContentBoxCoverage;
  validationSummary?: Record<string, number>;
  urlSource?: { sourceUrl: string; finalUrl: string; readAt: string };
};

export function parseOutlineDirectionLines(direction?: string): string[] {
  return String(direction || '')
    .split(/\r?\n|;/)
    .map((line) =>
      line
        .trim()
        .replace(/^[-•*\d.)]+\s*/, '')
        .normalize('NFC')
        .trim(),
    )
    .filter(Boolean);
}

export function validateOutlineDirection(
  direction: string | undefined,
  boxCount: number,
): { ok: true; lines: string[] } | { ok: false; error: string } {
  const lines = parseOutlineDirectionLines(direction);
  if (boxCount > 0 && lines.length > boxCount) {
    return {
      ok: false,
      error: `Mẫu có ${boxCount} hộp. Hãy nhập tối đa ${boxCount} ý; hệ thống không tự bỏ những ý bạn đã nhập.`,
    };
  }
  if (lines.some((line) => line.length > 90)) {
    return {
      ok: false,
      error: 'Mỗi ý nên ngắn gọn, tối đa 90 ký tự. Hãy rút gọn ý trước khi tạo dàn ý.',
    };
  }
  const keys = lines.map((line) => line.toLocaleLowerCase('vi'));
  if (new Set(keys).size !== keys.length) {
    return {
      ok: false,
      error: 'Các ý đang trùng nhau. Mỗi hộp cần một ý riêng.',
    };
  }
  return { ok: true, lines };
}

export function validateApprovedOutline(
  outline: TemplateContentSectionPlan[] | undefined,
  manifest: TemplateContentManifest,
): { ok: true } | { ok: false; error: string } {
  if (!Array.isArray(outline) || !outline.length) {
    return { ok: false, error: 'Chưa có dàn ý hợp lệ để sử dụng.' };
  }
  const sectionMap = new Map(manifest.sections.map((section) => [section.blockId, section]));
  const seenSections = new Set<string>();
  for (const plan of outline) {
    if (!plan || typeof plan.blockId !== 'string') {
      return { ok: false, error: 'Dữ liệu dàn ý không hợp lệ.' };
    }
    if (seenSections.has(plan.blockId)) return { ok: false, error: 'Dàn ý có Section trùng ID.' };
    seenSections.add(plan.blockId);
    if (plan.blockId === '@page') continue;
    const section = sectionMap.get(plan.blockId);
    if (!section) return { ok: false, error: 'Section không còn trong mẫu. Hãy tạo lại Outline.' };
    if (plan.structureFingerprint && plan.structureFingerprint !== section.structureFingerprint) {
      return {
        ok: false,
        error: 'Cấu trúc phần nội dung vừa thay đổi. Hãy tạo lại Outline cho bố cục mới.',
      };
    }
    if (!section.locked && !section.hidden && !String(plan.question || '').trim()) {
      return {
        ok: false,
        error: 'Điền tiêu đề chính của phần trước khi dùng Outline.',
      };
    }
    if (!section.writableBoxes) continue;
    if (!plan.boxes) return { ok: false, error: 'Dàn ý thiếu ý theo hộp. Hãy tạo lại Outline.' };
    const writableManifestBoxes = section.boxes.filter((b) => !b.locked && !b.hidden);
    const manifestBoxMap = new Map(section.boxes.map((b) => [b.boxId, b]));
    const seenBoxes = new Set<string>();
    for (const box of plan.boxes) {
      const original = manifestBoxMap.get(box.boxId);
      if (
        !original ||
        seenBoxes.has(box.boxId) ||
        box.itemId !== original.itemId ||
        Boolean(box.locked) !== original.locked ||
        Boolean(box.hidden) !== original.hidden
      )
        return { ok: false, error: 'ID hoặc trạng thái hộp không khớp mẫu. Hãy tạo lại Outline.' };
      seenBoxes.add(box.boxId);
    }
    const writablePlans = plan.boxes.filter((b) => {
      const original = manifestBoxMap.get(b.boxId)!;
      return !original.locked && !original.hidden;
    });
    if (writablePlans.length !== writableManifestBoxes.length) {
      return {
        ok: false,
        error: `Phần này có ${writableManifestBoxes.length} hộp cần viết nhưng dàn ý đang có ${writablePlans.length} ý. Hãy tạo lại Outline.`,
      };
    }
    const seenIdeas = new Set<string>();
    for (let i = 0; i < writablePlans.length; i++) {
      const item = writablePlans[i]!;
      const idea = String(item.idea || '').trim();
      if (!idea) {
        return {
          ok: false,
          error: `Hộp ${i + 1} chưa có ý chính. Hãy điền đủ ${writableManifestBoxes.length} ý.`,
        };
      }
      if (idea.length > 90) {
        return {
          ok: false,
          error: `Ý chính hộp ${i + 1} quá dài (tối đa 90 ký tự).`,
        };
      }
      const key = idea.toLocaleLowerCase('vi');
      if (seenIdeas.has(key)) {
        return {
          ok: false,
          error: 'Các ý đang trùng nhau. Mỗi hộp cần một ý riêng.',
        };
      }
      seenIdeas.add(key);
    }
  }
  return { ok: true };
}

export function normalizeTemplateContentBrief(
  raw: TemplateContentBrief,
  allowIncomplete = false,
): TemplateContentBrief {
  if (!raw || typeof raw !== 'object') throw new Error('Thiếu thông tin sản phẩm / dịch vụ.');
  const limits = {
    productName: 200,
    brandName: 120,
    description: 2400,
    targetCustomer: 400,
    serviceId: 120,
    price: 200,
    originalPrice: 40,
    salePrice: 40,
    pricingTargetId: 500,
    offer: 600,
    policy: 1600,
    reviews: 2400,
    curriculum: 2400,
    schedule: 200,
    countdownPurpose: 200,
    commitments: 1200,
    outlineDirection: 1000,
    sourceText: 32000,
  };
  const clean: Record<string, unknown> = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = (raw as unknown as Record<string, unknown>)[key];
    if (value != null && typeof value !== 'string') throw new Error('Thông tin không hợp lệ.');
    const text = String(value || '').trim();
    if (text.length > max) throw new Error(`Thông tin ${key} quá dài.`);
    clean[key] = text;
  }
  if (
    !clean.productName ||
    (!allowIncomplete && (!clean.brandName || !clean.description || !clean.targetCustomer))
  )
    throw new Error('Nhập tên sản phẩm / dịch vụ, thương hiệu, mô tả và khách hàng mục tiêu.');
  if (raw.goal !== 'sales' && raw.goal !== 'consult' && raw.goal !== 'booking')
    throw new Error('Mục tiêu trang không hợp lệ.');
  if (
    !Array.isArray(raw.imageIds) ||
    raw.imageIds.length > 30 ||
    raw.imageIds.some((id) => typeof id !== 'string' || id.length > 300)
  )
    throw new Error('Danh sách ảnh không hợp lệ.');
  const imageIds = [...new Set(raw.imageIds)];
  const offer = templatePriceOffer(clean as TemplateContentBrief);
  if (offer) {
    if (
      clean.schedule &&
      (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/.test(String(clean.schedule)) ||
        !Number.isFinite(Date.parse(String(clean.schedule))) ||
        Date.parse(String(clean.schedule)) <= Date.now())
    )
      throw new Error('Thời gian kết thúc ưu đãi phải là một thời điểm hợp lệ trong tương lai.');
    clean.originalPrice = String(offer.original);
    clean.salePrice = offer.sale === undefined ? '' : String(offer.sale);
    clean.price = offer.priceLabel;
  }
  if (raw.primaryImageId && !imageIds.includes(raw.primaryImageId))
    throw new Error('Ảnh chính phải nằm trong danh sách ảnh đã chọn.');
  let approvedOutline: TemplateContentSectionPlan[] | undefined;
  if (Array.isArray(raw.approvedOutline)) {
    approvedOutline = raw.approvedOutline.slice(0, 60).map((section) => ({
      blockId: String(section?.blockId || '').slice(0, 180),
      blockType: String(section?.blockType || '').slice(0, 60),
      question: String(section?.question || '')
        .trim()
        .slice(0, 180),
      purpose: String(section?.purpose || '')
        .trim()
        .slice(0, 400),
      occurrence: Number.isFinite(Number(section?.occurrence)) ? Number(section.occurrence) : 0,
      ...(typeof section?.structureFingerprint === 'string'
        ? { structureFingerprint: section.structureFingerprint.slice(0, 200) }
        : {}),
      ...(Array.isArray(section?.boxes)
        ? {
            boxes: section.boxes.slice(0, 24).map((box, index) => ({
              boxId: String(box?.boxId || '').slice(0, 240),
              ...(typeof box?.itemId === 'string' ? { itemId: box.itemId.slice(0, 120) } : {}),
              index: Number.isFinite(Number(box?.index)) ? Number(box.index) : index,
              ...(typeof box?.titleSlotId === 'string'
                ? { titleSlotId: box.titleSlotId.slice(0, 280) }
                : {}),
              ...(typeof box?.descriptionSlotId === 'string'
                ? { descriptionSlotId: box.descriptionSlotId.slice(0, 280) }
                : {}),
              idea: String(box?.idea || '')
                .trim()
                .slice(0, 120),
              ...(box?.locked != null ? { locked: Boolean(box.locked) } : {}),
              ...(box?.hidden != null ? { hidden: Boolean(box.hidden) } : {}),
              ...(Number.isFinite(Number(box?.maxTitleLength))
                ? { maxTitleLength: Number(box.maxTitleLength) }
                : {}),
              ...(Number.isFinite(Number(box?.maxDescriptionLength))
                ? { maxDescriptionLength: Number(box.maxDescriptionLength) }
                : {}),
            })),
          }
        : {}),
    }));
  }
  return {
    ...clean,
    goal: raw.goal,
    imageIds,
    primaryImageId: raw.primaryImageId,
    ...(approvedOutline ? { approvedOutline } : {}),
    ...(typeof raw.balanceCards === 'boolean' ? { balanceCards: raw.balanceCards } : {}),
    ...(typeof raw.keepCountdown === 'boolean' ? { keepCountdown: raw.keepCountdown } : {}),
    ...(typeof raw.countdownConfirmed === 'boolean'
      ? { countdownConfirmed: raw.countdownConfirmed }
      : {}),
    ...(typeof raw.useSmartMedia === 'boolean' ? { useSmartMedia: raw.useSmartMedia } : {}),
  } as TemplateContentBrief;
}

export const TEMPLATE_SMART_MEDIA_CATALOG: readonly TemplateContentImage[] = [
  {
    id: 'catalog:spa:brow-hero',
    url: '/landing-page-assets/spa/spa-brow-hero.svg',
    name: 'Minh họa thiết kế dáng mày hài hòa khuôn mặt',
  },
  {
    id: 'catalog:spa:brow-harmony',
    url: '/landing-page-assets/spa/spa-brow-harmony.svg',
    name: 'Tỉ lệ dáng mày tự nhiên theo đường nét',
  },
  {
    id: 'catalog:spa:brow-consult',
    url: '/landing-page-assets/spa/spa-brow-consult.svg',
    name: 'Phác thảo & tư vấn dáng mày cá nhân hóa',
  },
  {
    id: 'catalog:spa:brow-aftercare',
    url: '/landing-page-assets/spa/spa-brow-aftercare.svg',
    name: 'Chăm sóc nhẹ nhàng & đồng hành sau làm',
  },
  {
    id: 'catalog:spa:booking-hero',
    url: '/landing-page-assets/spa/spa-booking-hero.svg',
    name: 'Không gian tư vấn & đặt lịch Spa',
  },
  {
    id: 'catalog:spa:offer-hero',
    url: '/landing-page-assets/spa/spa-offer-hero.svg',
    name: 'Không gian trải nghiệm liệu trình làm đẹp',
  },
  {
    id: 'catalog:spa:local-hero',
    url: '/landing-page-assets/spa/spa-local-hero.svg',
    name: 'Dịch vụ chăm sóc thẩm mỹ & thư giãn',
  },
  {
    id: 'catalog:spa:care-photo',
    url: '/landing-page-assets/section-library-v2/care.jpg',
    name: 'Chăm sóc làn da & sắc đẹp chuyên sâu',
  },
  {
    id: 'catalog:general:studio',
    url: '/landing-page-assets/section-library-v2/studio.jpg',
    name: 'Không gian tư vấn dịch vụ chuyên nghiệp',
  },
  {
    id: 'catalog:general:collaboration',
    url: '/landing-page-assets/section-library-v2/collaboration.jpg',
    name: 'Đồng hành tư vấn giải pháp theo nhu cầu',
  },
  {
    id: 'catalog:general:planning',
    url: '/landing-page-assets/section-library-v2/planning.jpg',
    name: 'Lộ trình triển khai rõ ràng, minh bạch',
  },
];

export function resolveTemplateCatalogImage(id?: string): TemplateContentImage | undefined {
  if (!id) return undefined;
  return TEMPLATE_SMART_MEDIA_CATALOG.find((item) => item.id === id);
}

function isSpaLikeBrief(
  brief: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
): boolean {
  const hay = `${brief.brandName} ${brief.productName} ${brief.description}`;
  if (/đào tạo|khóa học|khoá học|học seo|course|training/i.test(hay)) return false;
  return /spa|chăm sóc da|điêu khắc|chân mày|phun xăm|gội đầu|dưỡng sinh|massage|triệt lông|thẩm mỹ|clinic|làm đẹp|skincare|facial|tắm trắng|giảm béo|nám|mụn|sẹo|trẻ hóa|beauty/i.test(
    hay,
  );
}

function isBrowLikeBrief(
  brief: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
): boolean {
  return /chân mày|điêu khắc|phun mày|dáng mày|phun xăm|hairstroke|shading/i.test(
    `${brief.productName} ${brief.description}`,
  );
}

const CROSS_INDUSTRY_SPA_MARKER =
  /\bseo\b|onpage|technical seo|google analytics|ga4|khóa học|khoá học|giáo trình|học viên|agency-portfolio|chiến lược thương hiệu|saas|phần mềm/i;

export function isCrossIndustryTemplateForBrief(
  brief: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
  spec?: LandingPageSpec,
): boolean {
  if (!spec) return false;
  const spa = isSpaLikeBrief(brief);
  const cat = String(spec.meta?.category || '').toLowerCase();
  if (spa && cat && !['spa', 'clinic', 'cosmetics', 'fashion'].includes(cat)) return true;
  if (spa && ['spa', 'clinic', 'cosmetics'].includes(cat)) {
    // Declared Spa/Clinic/Cosmetics template: only treat as cross-industry if media URLs themselves are off-topic.
    const mediaUrls = JSON.stringify(
      spec.blocks.map((b: any) => [
        b.imageUrl,
        ...(Array.isArray(b.items) ? b.items.map((it: any) => it?.imageUrl) : []),
      ]),
    );
    return CROSS_INDUSTRY_SPA_MARKER.test(mediaUrls);
  }
  const serialized = JSON.stringify(
    spec.blocks.map((b: any) => [
      b.headline,
      b.subheadline,
      b.imageUrl,
      ...(Array.isArray(b.items)
        ? b.items.map((it: any) => [it?.title, it?.description, it?.imageUrl])
        : []),
    ]),
  );
  if (spa && CROSS_INDUSTRY_SPA_MARKER.test(serialized)) {
    return true;
  }
  return false;
}

function shouldAdaptTemplateImageSlot(
  slot: TemplateContentSlot,
  spec: LandingPageSpec,
  brief: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
  pageCrossIndustry: boolean,
): boolean {
  const currentUrl = slot.current.trim();
  if (!currentUrl) return true;
  const spa = isSpaLikeBrief(brief);
  // Never overwrite an image that is already a dedicated local Spa asset.
  if (spa && /^\/landing-page-assets\/spa\//i.test(currentUrl)) return false;
  if (spa && templateImageTopicMatch(brief.productName, { url: currentUrl }) === 'mismatch')
    return true;
  if (pageCrossIndustry) return true;
  if (spa && CROSS_INDUSTRY_SPA_MARKER.test(currentUrl)) return true;
  if (spa && slot.blockId !== '@page') {
    const block = spec.blocks.find((b) => b.id === slot.blockId) as Record<string, any> | undefined;
    if (
      block &&
      CROSS_INDUSTRY_SPA_MARKER.test(
        JSON.stringify([block.headline, block.subheadline, block.eyebrow, block.items]),
      )
    ) {
      return true;
    }
  }
  return false;
}

export function recommendTemplateSmartMedia(
  brief: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
  spec?: LandingPageSpec,
): { images: TemplateContentImage[]; primaryImageId: string; crossIndustry: boolean } {
  const spa = isSpaLikeBrief(brief);
  const brow = spa && isBrowLikeBrief(brief);
  const crossIndustry = isCrossIndustryTemplateForBrief(brief, spec);
  const pick = (ids: string[]) =>
    ids
      .map((id) => resolveTemplateCatalogImage(id))
      .filter((img): img is TemplateContentImage => Boolean(img));
  if (brow) {
    const images = pick([
      'catalog:spa:brow-hero',
      'catalog:spa:brow-harmony',
      'catalog:spa:brow-consult',
      'catalog:spa:brow-aftercare',
    ]);
    return { images, primaryImageId: 'catalog:spa:brow-hero', crossIndustry };
  }
  if (spa) {
    const images = pick([
      'catalog:spa:booking-hero',
      'catalog:spa:care-photo',
      'catalog:spa:offer-hero',
      'catalog:spa:brow-aftercare',
    ]);
    return { images, primaryImageId: 'catalog:spa:booking-hero', crossIndustry };
  }
  const images = pick([
    'catalog:general:studio',
    'catalog:general:collaboration',
    'catalog:general:planning',
  ]);
  return { images, primaryImageId: 'catalog:general:studio', crossIndustry };
}

function actionType(target: string, submit = false): TemplateContentSlot['actionType'] {
  if (submit) return 'submit';
  if (/^tel:/i.test(target)) return 'phone';
  if (/^mailto:/i.test(target)) return 'email';
  if (/zalo\.me/i.test(target)) return 'zalo';
  if (/^#(?:lead-form|form|register|signup)/i.test(target)) return 'form';
  if (target.startsWith('#')) return 'anchor';
  if (/checkout|payment|stripe\.com/i.test(target)) return 'checkout';
  return 'external';
}
const ITEM_FIELDS: Record<string, string> = {
  title: 'itemTitle',
  description: 'itemDesc',
  imageUrl: 'itemImage',
  quote: 'itemQuote',
  author: 'itemAuthor',
  question: 'itemQuestion',
  answer: 'itemAnswer',
};
const PLAN_FIELDS: Record<string, string> = {
  name: 'planName',
  price: 'planPrice',
  originalPrice: 'planOriginalPrice',
  ctaLabel: 'planCta',
};
const cloneValue = (value: unknown): string =>
  value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value);

/** Only schema fields that are displayed by the renderer, including existing empty slots. */
export function collectTemplateContentSlots(
  spec: LandingPageSpec,
  includeHiddenOffers = false,
): TemplateContentSlot[] {
  if (spec.meta?.htmlSource) return [];
  const slots: TemplateContentSlot[] = [],
    occurrences = new Map<string, number>();
  const addSeo = (field: 'title' | 'metaDescription') =>
    slots.push({
      id: `@page::seo.${field}`,
      blockId: '@page',
      blockType: 'SEO',
      field: `seo.${field}`,
      kind: 'text',
      role: 'seo',
      label: field === 'title' ? 'SEO title' : 'Meta description',
      maxLength: field === 'title' ? 65 : 160,
      current: spec.seo[field] || '',
      locked: false,
    });
  addSeo('title');
  addSeo('metaDescription');
  slots.push({
    id: '@page::seo.ogImage',
    blockId: '@page',
    blockType: 'SEO',
    field: 'seo.ogImage',
    kind: 'image',
    role: 'image',
    label: 'Ảnh chia sẻ / OG image',
    maxLength: 2000,
    current: spec.seo.ogImage || '',
    locked: false,
  });
  for (const block of spec.blocks) {
    const occurrence = occurrences.get(block.type) || 0;
    occurrences.set(block.type, occurrence + 1);
    if (
      block.enabled === false ||
      (block.hidden && !(includeHiddenOffers && ['Pricing', 'Countdown'].includes(block.type)))
    )
      continue;
    const b = block as unknown as Record<string, any>;
    const add = (
      field: string,
      role: TemplateContentSlot['role'],
      label: string,
      item?: Record<string, any>,
      collection?: TemplateContentSlot['collection'],
      index?: number,
    ) => {
      const owner = item || b;
      const path = field.split('.');
      let value: any = owner;
      for (const part of path) value = value?.[part];
      // An empty field is still an addressable renderer slot. Missing array entries are never created.
      if (value != null && typeof value !== 'string') return;
      const nested = item ? `${collection}.${item.id}.` : '';
      const id = `${block.id}::${nested}${field}`;
      const alias = item
        ? `${((collection === 'plans' ? PLAN_FIELDS : collection === 'fields' ? { label: 'fieldLabel', placeholder: 'fieldPlaceholder' } : ITEM_FIELDS) as Record<string, string>)[field] || field}:${item.id}`
        : field.startsWith('trustPoints.')
          ? `trustPoint:${path[1]}`
          : ({ imageUrl: 'image', ctaLabel: 'ctaLabel' } as Record<string, string>)[field] || field;
      const elementId = `${block.id}::${alias}`;
      const parentId = item ? `${block.id}::item:${item.id}` : '';
      const target =
        role === 'cta'
          ? field === 'submitLabel'
            ? 'submit'
            : String(owner.ctaUrl || b.ctaUrl || '#lead-form')
          : undefined;
      const maxLength =
        role === 'cta'
          ? 36
          : role === 'alt'
            ? 140
            : field === 'headline'
              ? block.type === 'Hero'
                ? 90
                : 70
              : ['title', 'name', 'question', 'label'].includes(field)
                ? 80
                : field === 'subheadline'
                  ? 180
                  : role === 'schedule'
                    ? 100
                    : 260;
      slots.push({
        id,
        blockId: block.id,
        blockType: block.type,
        blockHidden: !!block.hidden,
        itemId: item?.id,
        collection,
        itemIndex: index,
        occurrence,
        field,
        elementId,
        role,
        kind: role === 'image' ? 'image' : 'text',
        label,
        maxLength,
        current: cloneValue(value),
        locked:
          !!block.locked ||
          [
            id,
            elementId,
            parentId,
            ...(field === 'imageStyle.alt'
              ? [`${block.id}::${item ? `itemImage:${item.id}` : 'image'}`]
              : []),
          ].some((key) => !!spec.meta?.elementLocked?.[key] || !!spec.meta?.elementHidden?.[key]),
        ...(target
          ? { actionTarget: target, actionType: actionType(target, target === 'submit') }
          : {}),
        ...(collection === 'fields'
          ? {
              inputName: String(owner.name || ''),
              inputType: String(owner.fieldType || ''),
              inputRole: templateFormRole(String(owner.name || ''), String(owner.fieldType || '')),
            }
          : {}),
      });
    };
    const image = (
      item?: Record<string, any>,
      collection?: TemplateContentSlot['collection'],
      index?: number,
    ) => {
      add('imageUrl', 'image', 'Ảnh', item, collection, index);
      add('imageStyle.alt', 'alt', 'Alt / chú thích ảnh', item, collection, index);
    };
    const head = () => {
      add('headline', 'headline', block.type === 'Hero' ? 'H1' : 'H2');
      add('subheadline', 'description', 'Mô tả ngắn');
    };
    if (
      [
        'Benefits',
        'Features',
        'Gallery',
        'Process',
        'FAQ',
        'CTA',
        'Pricing',
        'Guarantee',
        'Testimonials',
        'Product',
      ].includes(block.type)
    )
      add('eyebrow', 'headline', 'Nhãn phần');
    if (block.type === 'Header') {
      add('headline', 'headline', 'Thương hiệu');
      add('ctaLabel', 'cta', 'Nhãn nút');
    } else if (block.type === 'LeadForm') {
      head();
      add('submitLabel', 'cta', 'Nhãn gửi biểu mẫu');
      add('successMessage', 'description', 'Thông báo đã gửi');
      add('footerText', 'description', 'Chú thích biểu mẫu');
      for (const [index, field] of (b.fields || []).entries()) {
        add('label', 'form-label', 'Nhãn trường', field, 'fields', index);
        add('placeholder', 'form-label', 'Gợi ý nhập liệu', field, 'fields', index);
      }
    } else if (block.type === 'Countdown') {
      head();
      add('endsAt', 'schedule', 'Mốc thời gian đã xác nhận');
      add('kicker', 'headline', 'Nhãn lịch');
      add('originalPrice', 'price', 'Giá gốc');
      add('price', 'price', 'Giá bán / khuyến mãi');
      add('clockMode', 'price', 'Chế độ đồng hồ / ưu đãi');
      add('ctaLabel', 'cta', 'Nút đăng ký ưu đãi');
      add('expireMessage', 'description', 'Thông báo hết hạn');
      if (b.showSignup) {
        add('formHeadline', 'headline', 'Tiêu đề đăng ký');
        add('submitLabel', 'cta', 'Nhãn đăng ký');
      }
    } else if (block.type === 'FAQ') {
      add('headline', 'headline', 'H2');
      for (const [index, item] of (b.items || []).entries()) {
        add('question', 'headline', 'Câu hỏi', item, 'items', index);
        add('answer', 'description', 'Trả lời', item, 'items', index);
      }
    } else if (block.type === 'Pricing') {
      head();
      for (const [index, plan] of (b.plans || []).entries()) {
        add('name', 'price', 'Tên gói đã xác nhận', plan, 'plans', index);
        add('price', 'price', 'Giá đã xác nhận', plan, 'plans', index);
        add('originalPrice', 'price', 'Giá gốc gạch ngang', plan, 'plans', index);
        add('period', 'price', 'Đơn vị giá', plan, 'plans', index);
        add('ctaLabel', 'cta', 'Nhãn nút', plan, 'plans', index);
        (plan.features || []).forEach((_: string, i: number) =>
          add(`features.${i}`, 'price', 'Nội dung gói đã xác nhận', plan, 'plans', index),
        );
      }
    } else if (['Hero', 'CTA', 'Guarantee', 'Footer'].includes(block.type)) {
      head();
      add('body', block.type === 'Guarantee' ? 'policy' : 'description', 'Nội dung');
      add('ctaLabel', 'cta', 'Nhãn nút');
      if (block.type === 'Hero' || typeof b.imageUrl === 'string') image();
      (b.trustPoints || []).forEach((_: string, index: number) =>
        add(`trustPoints.${index}`, 'benefit', 'Ý chính'),
      );
      if (block.type === 'Hero')
        for (const field of ['eventDate', 'eventTime', 'eventFormat'])
          if (b[field] != null && b[field] !== '') add(field, 'schedule', 'Thông tin lịch');
    } else if (Array.isArray(b.items)) {
      head();
      for (const [index, item] of b.items.entries()) {
        if (typeof item?.id !== 'string') continue;
        if (block.type === 'Testimonials') {
          for (const field of ['quote', 'author', 'role'])
            add(field, 'review', 'Đánh giá đã xác nhận', item, 'items', index);
          continue;
        }
        const role = block.type === 'Features' && occurrence === 0 ? 'curriculum' : 'benefit';
        add('title', role, 'Tiêu đề box', item, 'items', index);
        add('description', role, 'Mô tả box', item, 'items', index);
        if (block.type === 'Gallery' || block.type === 'Product' || item.imageUrl != null)
          image(item, 'items', index);
        if (item.role != null) add('role', 'review', 'Vai trò đã xác nhận', item, 'items', index);
      }
    } else if (block.type === 'Video') {
      add('headline', 'headline', 'H2');
    }
    if (
      [
        'Countdown',
        'Pricing',
        'Guarantee',
        'Testimonials',
        'Speaker',
        'Benefits',
        'Features',
        'Process',
        'Gallery',
        'Product',
      ].includes(block.type)
    ) {
      slots.push({
        id: `${block.id}::hidden`,
        blockId: block.id,
        blockType: block.type,
        blockHidden: !!block.hidden,
        field: 'hidden',
        kind: 'visibility',
        role: 'visibility',
        label: 'Duyệt ẩn khối thiếu dữ liệu',
        maxLength: 0,
        occurrence,
        current: JSON.stringify(block),
        locked:
          !!block.locked ||
          (!block.hidden && slots.some((s) => s.blockId === block.id && s.locked)),
      });
    }
    // Extra template cards can be hidden explicitly when the source has fewer distinct facts.
    if (['Benefits', 'Features', 'Process', 'Gallery', 'Product', 'Pricing'].includes(block.type)) {
      const collection = block.type === 'Pricing' ? 'plans' : 'items';
      for (const [index, item] of (b[collection] || []).entries()) {
        if (typeof item?.id !== 'string') continue;
        const elementId = `${block.id}::item:${item.id}`;
        slots.push({
          id: `${block.id}::${collection}.${item.id}.hidden`,
          blockId: block.id,
          blockType: block.type,
          itemId: item.id,
          collection,
          itemIndex: index,
          occurrence,
          field: 'hidden',
          kind: 'visibility',
          role: 'visibility',
          label: 'Duyệt ẩn thẻ thiếu dữ liệu',
          maxLength: 0,
          current: JSON.stringify(item),
          elementId,
          locked:
            !!block.locked ||
            !!spec.meta?.elementHidden?.[elementId] ||
            !!spec.meta?.elementLocked?.[elementId] ||
            slots.some((s) => s.blockId === block.id && s.itemId === item.id && s.locked),
        });
      }
    }
  }
  if (
    new Set(slots.map((s) => s.id)).size !== slots.length ||
    new Set(spec.blocks.map((b) => b.id)).size !== spec.blocks.length
  )
    throw new Error('ID khối hoặc phần tử bị trùng.');
  return slots;
}

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const CARD_SECTION_TYPES = new Set([
  'Benefits',
  'Features',
  'Process',
  'Gallery',
  'Product',
  'FAQ',
  'Pricing',
]);

/**
 * Builds a structured Section -> Content Box manifest for a landing page spec.
 * - Icons and decorative images alone are never counted as text content boxes.
 * - Tracks locked/hidden status per box and computes structural fingerprints
 *   so box additions/removals/reorders while AI is running are reliably detected.
 */
export function buildTemplateContentManifest(
  spec: LandingPageSpec,
  includeHiddenOffers = false,
): TemplateContentManifest {
  const slots = collectTemplateContentSlots(spec, includeHiddenOffers);
  const slotsByBlock = new Map<string, TemplateContentSlot[]>();
  for (const slot of slots) {
    if (slot.blockId === '@page') continue;
    slotsByBlock.set(slot.blockId, [...(slotsByBlock.get(slot.blockId) || []), slot]);
  }
  const occurrences = new Map<string, number>();
  const sections: TemplateContentSectionManifest[] = [];
  for (const block of spec.blocks) {
    const occurrence = occurrences.get(block.type) || 0;
    occurrences.set(block.type, occurrence + 1);
    if (
      block.enabled === false ||
      (block.hidden && !(includeHiddenOffers && ['Pricing', 'Countdown'].includes(block.type)))
    ) {
      continue;
    }
    const blockSlots = slotsByBlock.get(block.id) || [];
    const b = block as unknown as Record<string, any>;
    const hasRowLayout = Array.isArray(b.lpRows) && b.lpRows.length > 0;
    const headlineSlot = blockSlots.find((s) => !s.itemId && s.field === 'headline');
    const subheadlineSlot = blockSlots.find((s) => !s.itemId && s.field === 'subheadline');
    const boxes: TemplateContentBoxManifest[] = [];
    if (CARD_SECTION_TYPES.has(block.type)) {
      const collection: 'items' | 'plans' = block.type === 'Pricing' ? 'plans' : 'items';
      const rawItems: Record<string, any>[] = Array.isArray(b[collection]) ? b[collection] : [];
      for (let index = 0; index < rawItems.length; index++) {
        const item = rawItems[index];
        if (!item || typeof item.id !== 'string') continue;
        // Decorative image/icon-only items without any text content properties on the item
        // must never be counted as text content boxes.
        const hasTextContentProperty = [
          'title',
          'description',
          'question',
          'answer',
          'name',
          'price',
        ].some((prop) => typeof item[prop] === 'string');
        if (!hasTextContentProperty) continue;
        const itemSlots = blockSlots.filter(
          (s) =>
            s.itemId === item.id &&
            s.collection === collection &&
            s.kind === 'text' &&
            s.role !== 'alt',
        );
        if (!itemSlots.length) continue;
        const titleSlot = itemSlots.find((s) => ['title', 'question', 'name'].includes(s.field));
        const descSlot = itemSlots.find((s) =>
          ['description', 'answer', 'price'].includes(s.field),
        );
        const elementId = `${block.id}::item:${item.id}`;
        const hidden = Boolean(spec.meta?.elementHidden?.[elementId]);
        const locked = Boolean(
          block.locked ||
          spec.meta?.elementLocked?.[elementId] ||
          itemSlots.every((s) => s.locked && !hidden),
        );
        const requiredSlotIds = [titleSlot?.id, descSlot?.id].filter((id): id is string =>
          Boolean(id),
        );
        boxes.push({
          boxId: `${block.id}::${collection}:${item.id}`,
          blockId: block.id,
          itemId: item.id,
          collection,
          index,
          titleSlotId: titleSlot?.id,
          descriptionSlotId: descSlot?.id,
          locked,
          hidden,
          requiredSlotIds: requiredSlotIds.length ? requiredSlotIds : itemSlots.map((s) => s.id),
          maxTitleLength: titleSlot?.maxLength ?? 80,
          maxDescriptionLength: descSlot?.maxLength ?? 260,
        });
      }
    }
    const lockedBoxes = boxes.filter((box) => box.locked && !box.hidden).length;
    const hiddenBoxes = boxes.filter((box) => box.hidden).length;
    const writableBoxes = boxes.filter((box) => !box.locked && !box.hidden).length;
    const sectionSig = JSON.stringify({
      id: block.id,
      type: block.type,
      locked: !!block.locked,
      hidden: !!block.hidden,
      hasRowLayout,
      boxes: boxes.map((box) => [
        box.boxId,
        box.locked ? 1 : 0,
        box.hidden ? 1 : 0,
        box.requiredSlotIds,
      ]),
    });
    sections.push({
      blockId: block.id,
      blockType: block.type,
      occurrence,
      headlineSlotId: headlineSlot?.id,
      subheadlineSlotId: subheadlineSlot?.id,
      locked: !!block.locked,
      hidden: !!block.hidden,
      hasRowLayout,
      boxes,
      totalBoxes: boxes.length,
      writableBoxes,
      lockedBoxes,
      hiddenBoxes,
      structureFingerprint: stableHash(sectionSig),
    });
  }
  const priority = ['Benefits', 'Features', 'Process', 'Product', 'Gallery', 'FAQ', 'Pricing'];
  const writableCardSections = sections.filter((s) => s.writableBoxes > 0);
  const primary =
    priority
      .map((type) => writableCardSections.find((s) => s.blockType === type && s.writableBoxes >= 2))
      .find(Boolean) ||
    writableCardSections.find((s) => s.writableBoxes >= 2) ||
    writableCardSections[0] ||
    null;
  const pageSig = JSON.stringify(
    sections.map((s) => [s.blockId, s.blockType, s.structureFingerprint]),
  );
  return {
    sections,
    primaryBoxSectionId: primary?.blockId ?? null,
    primaryBoxCount: primary?.writableBoxes ?? 0,
    totalBoxes: sections.reduce((sum, s) => sum + s.totalBoxes, 0),
    writableBoxes: sections.reduce((sum, s) => sum + s.writableBoxes, 0),
    lockedBoxes: sections.reduce((sum, s) => sum + s.lockedBoxes, 0),
    hiddenBoxes: sections.reduce((sum, s) => sum + s.hiddenBoxes, 0),
    structureFingerprint: stableHash(pageSig),
  };
}

export function computeTemplateStructureFingerprint(
  spec: LandingPageSpec,
  includeHiddenOffers = false,
): string {
  return buildTemplateContentManifest(spec, includeHiddenOffers).structureFingerprint;
}

function ownerFor(
  spec: LandingPageSpec,
  slot: TemplateContentSlot,
): Record<string, any> | undefined {
  if (slot.blockId === '@page') return spec as unknown as Record<string, any>;
  const block = spec.blocks.find((b) => b.id === slot.blockId) as Record<string, any> | undefined;
  return !slot.itemId
    ? block
    : block?.[slot.collection || 'items']?.find((item: any) => item.id === slot.itemId);
}
function readSlot(spec: LandingPageSpec, slot: TemplateContentSlot): string {
  let value: any = ownerFor(spec, slot);
  if (slot.kind === 'visibility') return JSON.stringify(value);
  for (const part of slot.field.split('.')) value = value?.[part];
  return cloneValue(value);
}
function writeSlot(spec: LandingPageSpec, slot: TemplateContentSlot, text: string) {
  let value: any = ownerFor(spec, slot);
  if (!value) return false;
  const parts = slot.field.split('.');
  for (const part of parts.slice(0, -1)) {
    if (['__proto__', 'constructor', 'prototype'].includes(part)) return false;
    if (value[part] == null && part === 'imageStyle') value[part] = {};
    value = value[part];
    if (!value || typeof value !== 'object') return false;
  }
  const key = parts[parts.length - 1]!;
  if (['__proto__', 'constructor', 'prototype'].includes(key)) return false;
  value[key] = text;
  return true;
}

export function stabilizeTemplateVisualAndCountdownProposals(
  spec: LandingPageSpec,
  slots: TemplateContentSlot[],
  proposals: TemplateContentProposal[],
  brief: TemplateContentBrief,
  now = Date.now(),
  selectedImages: TemplateContentImage[] = [],
): { proposals: TemplateContentProposal[]; extraImages: TemplateContentImage[] } {
  const smart = recommendTemplateSmartMedia(brief, spec);
  const extraImages: TemplateContentImage[] = [];
  const addExtra = (img?: TemplateContentImage) => {
    if (img && !extraImages.some((x) => x.id === img.id)) extraImages.push(img);
  };
  const slotMap = new Map(slots.map((s) => [s.id, s]));
  const activeCountdownBlocks = new Map(
    spec.blocks
      .filter(
        (b) =>
          b.type === 'Countdown' &&
          b.enabled !== false &&
          !b.hidden &&
          !b.locked &&
          !brief.originalPrice &&
          brief.keepCountdown !== false,
      )
      .map((b) => [b.id, b as unknown as Record<string, any>]),
  );
  const cardPool = smart.images.length > 1 ? smart.images.slice(1) : smart.images;
  let cardCursor = 0;

  const nextProposals = proposals.map((proposal): TemplateContentProposal => {
    const slot = slotMap.get(proposal.slotId);
    if (!slot || slot.locked) return proposal;

    if (slot.kind === 'image' && brief.imageIds.length && selectedImages.length) {
      if (proposal.source === 'user') return proposal;
      const chosen = selectedImages.filter((image) => brief.imageIds.includes(image.id));
      const matched = chosen.filter(
        (image) => templateImageTopicMatch(brief.productName, image) === 'matched',
      );
      const eligible = matched.length
        ? matched
        : chosen.filter(
            (image) => templateImageTopicMatch(brief.productName, image) !== 'mismatch',
          );
      const primary = ['Hero', 'SEO'].includes(slot.blockType)
        ? chosen.find((image) => image.id === brief.primaryImageId)
        : undefined;
      const image = primary || eligible[cardCursor++ % Math.max(1, eligible.length)];
      return image
        ? {
            ...proposal,
            imageId: image.id,
            status: 'ready',
            source: 'fallback',
            reason:
              'Đề xuất từ ảnh đã chọn. Kiểm tra ảnh đúng dịch vụ và vai trò sử dụng trước khi áp dụng.',
          }
        : {
            slotId: slot.id,
            status: 'missing',
            source: 'fallback',
            reason:
              'Ảnh đã chọn có chủ đề khác dịch vụ. Chọn ảnh phù hợp hoặc duyệt giữ ảnh riêng.',
          };
    }

    // 1. Image preservation & Smart Media adaptation when user did not pick custom images
    if (slot.kind === 'image' && brief.imageIds.length === 0) {
      const needsAdaptation = shouldAdaptTemplateImageSlot(slot, spec, brief, smart.crossIndustry);
      if (needsAdaptation) {
        if (brief.useSmartMedia !== false) {
          const chosenId =
            slot.blockType === 'Hero' || slot.blockType === 'SEO'
              ? smart.primaryImageId
              : cardPool[cardCursor++ % Math.max(1, cardPool.length)]?.id || smart.primaryImageId;
          const chosenImg = resolveTemplateCatalogImage(chosenId);
          if (chosenImg) {
            addExtra(chosenImg);
            return {
              slotId: slot.id,
              status: 'ready',
              source: 'fallback',
              imageId: chosenImg.id,
              reason: smart.crossIndustry
                ? 'Đã đồng bộ hình ảnh minh họa đúng ngành dịch vụ để thay ảnh mẫu cũ.'
                : 'Đề xuất hình minh họa theo chủ đề dịch vụ. Đây không phải ảnh kết quả khách hàng thực tế.',
            };
          }
        }
        return proposal;
      }
      if (slot.current.trim()) {
        return {
          slotId: slot.id,
          status: 'unchanged',
          source: 'fallback',
          text: slot.current,
          reason: 'Giữ nguyên hình ảnh hiện có trên mẫu.',
        };
      }
    }

    // 2. Countdown preservation when active on template and user has not turned it off
    const cd = activeCountdownBlocks.get(slot.blockId);
    if (cd) {
      if (slot.kind === 'visibility' && !slot.itemId) {
        return {
          slotId: slot.id,
          status: 'unchanged',
          source: 'fallback',
          reason: 'Giữ hiển thị đồng hồ đếm ngược trên trang.',
        };
      }
      if (slot.field === 'endsAt' && !brief.schedule) {
        const currentEnds = String(cd.endsAt || '');
        if (isTemplateScheduleIso(currentEnds) && Date.parse(currentEnds) > now) {
          return {
            slotId: slot.id,
            status: 'unchanged',
            source: 'fallback',
            text: currentEnds,
            reason: 'Giữ nguyên mốc thời gian đếm ngược đang hoạt động của mẫu.',
          };
        }
        return {
          slotId: slot.id,
          status: isTemplateScheduleIso(currentEnds) ? 'unchanged' : 'missing',
          source: 'fallback',
          text: currentEnds,
          reason:
            'Lịch chưa có hoặc đã hết hạn. Giữ nguyên lịch cũ; chọn lịch mới bằng calendar hoặc chuyển sang chỉ hiển thị ưu đãi.',
        };
      }
      if (slot.field === 'clockMode') {
        if (cd.clockMode === 'offer' && !brief.schedule) {
          return {
            slotId: slot.id,
            status: 'unchanged',
            source: 'fallback',
            text: 'offer',
          };
        }
        return {
          slotId: slot.id,
          status: cd.clockMode === 'timer' || !cd.clockMode ? 'unchanged' : 'ready',
          source: 'fallback',
          text: 'timer',
        };
      }
      if ((slot.field === 'price' || slot.field === 'originalPrice') && !brief.price) {
        if (smart.crossIndustry && slot.current.trim()) {
          return {
            slotId: slot.id,
            status: 'ready',
            source: 'fallback',
            text: '',
            action: 'clear',
            reason: 'Xóa mức giá mẫu khác ngành chưa xác nhận, giữ đồng hồ đếm ngược.',
          };
        }
        return {
          slotId: slot.id,
          status: 'unchanged',
          source: 'fallback',
          text: slot.current,
        };
      }
    }

    return proposal;
  });

  const images = [...selectedImages, ...extraImages];
  return {
    proposals: nextProposals.map((proposal) => {
      const slot = slotMap.get(proposal.slotId);
      if (!slot || slot.locked || slot.role !== 'alt' || proposal.source === 'user')
        return proposal;
      const imageSlot = slots.find(
        (s) => s.kind === 'image' && s.blockId === slot.blockId && s.itemId === slot.itemId,
      );
      const imageProposal = nextProposals.find((p) => p.slotId === imageSlot?.id);
      const image = images.find((img) => img.id === imageProposal?.imageId);
      if (image?.id.startsWith('catalog:spa:brow-'))
        return {
          slotId: slot.id,
          status: 'ready',
          source: 'fallback',
          text: 'Hình minh họa chủ đề chân mày',
        };
      if (image && imageProposal?.source !== 'user')
        return {
          slotId: slot.id,
          status: 'missing',
          reason: 'Bổ sung mô tả đúng nội dung ảnh đã chọn; tên dịch vụ chưa đủ để mô tả ảnh.',
        };
      return proposal;
    }),
    extraImages,
  };
}

export function protectedTemplateSlotIds(
  spec: LandingPageSpec,
  template?: LandingPageSpec,
  includeHiddenOffers = false,
  brief?: Pick<TemplateContentBrief, 'brandName' | 'productName' | 'description'>,
): string[] {
  const slots = collectTemplateContentSlots(spec, includeHiddenOffers),
    originals = template ? collectTemplateContentSlots(template, includeHiddenOffers) : [];
  const key = (s: TemplateContentSlot) =>
    `${s.blockType}:${s.occurrence || 0}:${s.collection || ''}:${s.itemIndex ?? ''}:${s.field}`;
  const values = new Map(
    originals.filter((s) => s.kind !== 'visibility').map((s) => [key(s), s.current]),
  );
  const protectedIds = new Set<string>();
  const crossIndustry = brief ? isCrossIndustryTemplateForBrief(brief, spec) : false;
  for (const slot of slots.filter((s) => s.kind !== 'visibility')) {
    const sources = spec.meta?.fieldSources || {};
    const source =
      sources[
        slot.blockId === '@page'
          ? slot.field
          : `${slot.blockId}.${slot.itemId ? `${slot.collection}.${slot.itemId}.` : ''}${slot.field}`
      ];
    const groupedSource = sources[`${slot.blockId}.${slot.collection || slot.field}`];
    if (
      slot.locked ||
      source === 'user' ||
      groupedSource === 'user' ||
      (source !== 'ai' &&
        !(slot.field === 'headline' && isGenericTemplateHeading(slot.current)) &&
        !(slot.kind === 'image' && crossIndustry) &&
        (!values.has(key(slot)) || values.get(key(slot)) !== slot.current))
    )
      protectedIds.add(slot.id);
  }
  for (const slot of slots.filter((s) => s.kind === 'visibility'))
    if (
      slot.locked ||
      slots.some(
        (s) =>
          s.blockId === slot.blockId &&
          (!slot.itemId || s.itemId === slot.itemId) &&
          protectedIds.has(s.id),
      )
    )
      protectedIds.add(slot.id);
  return [...protectedIds];
}

/** Selection is separate from mutation: replacing protected copy needs explicit UI approval. */
export function selectTemplateContentProposals(
  current: LandingPageSpec,
  proposals: TemplateContentProposal[],
  protectedSlotIds: string[],
  replaceProtected = false,
): {
  selectedIds: string[];
  confirmedValues: Record<string, string>;
  protectedCount: number;
  lockedCount: number;
} {
  const slots = new Map(
    collectTemplateContentSlots(
      current,
      proposals.some((p) => p.action === 'show'),
    ).map((s) => [s.id, s]),
  );
  const protectedIds = new Set(protectedSlotIds);
  const candidates = proposals.filter(
    (p) =>
      (p.status === 'ready' ||
        (replaceProtected && p.status === 'missing' && p.action === 'hide')) &&
      slots.has(p.slotId) &&
      !slots.get(p.slotId)!.locked,
  );
  const selectedIds = [
    ...new Set(
      candidates
        .filter((p) => replaceProtected || !protectedIds.has(p.slotId))
        .map((p) => p.slotId),
    ),
  ];
  return {
    selectedIds,
    confirmedValues: replaceProtected
      ? Object.fromEntries(selectedIds.map((id) => [id, slots.get(id)!.current]))
      : {},
    protectedCount: candidates.filter((p) => protectedIds.has(p.slotId)).length,
    lockedCount: [...slots.values()].filter((s) => s.locked && s.kind !== 'visibility').length,
  };
}

/** Counts what the atomic patch actually applied, independently of proposal readiness. */
export function summarizeTemplateContentApplication(
  current: LandingPageSpec,
  slots: TemplateContentSlot[],
  proposals: TemplateContentProposal[],
  appliedIds: string[],
) {
  const manifest = buildTemplateContentManifest(current);
  const slotMap = new Map(slots.map((slot) => [slot.id, slot]));
  const byId = new Map(proposals.map((p) => [p.slotId, p]));
  const applied = new Set(appliedIds.filter((id) => slotMap.has(id)));
  let proposedBoxCount = 0;
  const perBlock = manifest.sections.map((section) => {
    let boxCount = 0;
    for (const box of section.boxes) {
      if (box.hidden || box.locked || !box.requiredSlotIds.length) continue;
      if (
        box.requiredSlotIds.every((id) => {
          const p = byId.get(id);
          return Boolean(
            (p?.status === 'ready' && p.text?.trim()) ||
            (p?.status === 'unchanged' && (p.text?.trim() || slotMap.get(id)?.current.trim())),
          );
        })
      )
        proposedBoxCount++;
      if (
        box.requiredSlotIds.every((id) => {
          const slot = slotMap.get(id),
            p = byId.get(id);
          return Boolean(
            slot &&
            applied.has(id) &&
            p?.status === 'ready' &&
            p.text?.trim() &&
            readSlot(current, slot) === p.text,
          );
        })
      )
        boxCount++;
    }
    return { blockId: section.blockId, boxCount, writableBoxes: section.writableBoxes };
  });
  return {
    sectionCount: new Set(
      [...applied].map((id) => slotMap.get(id)!.blockId).filter((id) => id !== '@page'),
    ).size,
    slotCount: applied.size,
    boxCount: perBlock.reduce((count, section) => count + section.boxCount, 0),
    proposedBoxCount,
    writableBoxes: manifest.writableBoxes,
    lockedBoxes: manifest.lockedBoxes,
    hiddenBoxes: manifest.hiddenBoxes,
    perBlock,
  };
}

/** Same atomic patch engine for preview and commit. Approval of hiding is explicit, never inferred. */
export function applyTemplateContent(
  current: LandingPageSpec,
  snapshot: LandingPageSpec,
  proposals: TemplateContentProposal[],
  selectedIds: string[],
  images: TemplateContentImage[],
  confirmedValues: Record<string, string> = {},
): { spec: LandingPageSpec; applied: string[]; conflicts: string[] } {
  const next = structuredClone(current),
    includeHiddenOffers = proposals.some((p) => p.action === 'show'),
    slots = new Map(
      collectTemplateContentSlots(snapshot, includeHiddenOffers).map((s) => [s.id, s]),
    );
  const live = new Map(
    collectTemplateContentSlots(current, includeHiddenOffers).map((s) => [s.id, s]),
  );
  const selected = new Set(selectedIds),
    applied: string[] = [],
    conflicts: string[] = [],
    seen = new Set<string>();
  const controlIssues = templateContentControlIssues([...slots.values()], proposals, selectedIds);
  if (controlIssues.length)
    return {
      spec: structuredClone(current),
      applied: [],
      conflicts: [...new Set(controlIssues.map((issue) => issue.slotId))],
    };
  const priceGroups = new Map<string, string[]>();
  for (const proposal of proposals)
    if (proposal.priceGroupId)
      priceGroups.set(proposal.priceGroupId, [
        ...(priceGroups.get(proposal.priceGroupId) || []),
        proposal.slotId,
      ]);
  for (const ids of priceGroups.values())
    if (ids.some((id) => selected.has(id)) && !ids.every((id) => selected.has(id)))
      conflicts.push(...ids);
  for (const proposal of proposals) {
    if (
      !selected.has(proposal.slotId) ||
      seen.has(proposal.slotId) ||
      (proposal.status !== 'ready' && proposal.action !== 'hide')
    )
      continue;
    seen.add(proposal.slotId);
    const slot = slots.get(proposal.slotId),
      now = live.get(proposal.slotId);
    if (!slot) continue;
    if (
      !now ||
      now.locked ||
      now.blockType !== slot.blockType ||
      now.kind !== slot.kind ||
      (readSlot(current, slot) !== slot.current &&
        confirmedValues[slot.id] !== readSlot(current, slot))
    ) {
      conflicts.push(slot.id);
      continue;
    }
    if (slot.kind === 'visibility') {
      if (proposal.action !== 'hide' && proposal.action !== 'show') continue;
      if (slot.itemId && slot.elementId) {
        next.meta = {
          ...next.meta,
          elementHidden: { ...next.meta?.elementHidden, [slot.elementId]: true },
        };
        applied.push(slot.id);
        continue;
      }
      const block = next.blocks.find((b) => b.id === slot.blockId);
      if (block) {
        block.hidden = proposal.action !== 'show';
        applied.push(slot.id);
      }
      continue;
    }
    if (proposal.action === 'hide' && slot.kind === 'image') {
      if (slot.blockId === '@page') {
        next.seo.ogImage = null;
        applied.push(slot.id);
        continue;
      }
      next.meta = {
        ...next.meta,
        elementHidden: {
          ...next.meta?.elementHidden,
          [slot.elementId || `${slot.blockId}::image`]: true,
        },
      };
      applied.push(slot.id);
      continue;
    }
    const text =
      slot.kind === 'image'
        ? images.find((image) => image.id === proposal.imageId)?.url
        : proposal.text;
    const clearable =
      proposal.action === 'clear' &&
      slot.kind === 'text' &&
      (slot.field === 'originalPrice' ||
        slot.field === 'period' ||
        (slot.blockType === 'Countdown' && slot.field === 'price') ||
        /^features\.\d+$/.test(slot.field));
    if (
      typeof text !== 'string' ||
      (!text.trim() && !clearable) ||
      (slot.kind === 'text' && (text.length > slot.maxLength || /[<>]/.test(text)))
    )
      continue;
    if (writeSlot(next, slot, text)) {
      applied.push(slot.id);
      const sourceKey =
        slot.blockId === '@page'
          ? slot.field
          : `${slot.blockId}.${slot.itemId ? `${slot.collection}.${slot.itemId}.` : ''}${slot.field}`;
      next.meta = {
        ...next.meta,
        fieldSources: {
          ...next.meta?.fieldSources,
          [sourceKey]: proposal.source === 'user' ? 'user' : 'ai',
        },
      };
    }
  }
  // No partial commits when another writer changed a selected slot.
  if (conflicts.length) return { spec: structuredClone(current), applied: [], conflicts };
  return { spec: next, applied, conflicts };
}
