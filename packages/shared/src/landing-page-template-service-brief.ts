import type { TemplateContentBrief } from './landing-page-template-content';

export type TemplateBriefService = {
  id: string;
  name: string;
  description: string;
  price?: number;
  durationMinutes?: number;
};

/** Service-specific facts never travel silently to another service. Saved drafts are scoped by service ID. */
export function switchTemplateServiceBrief(
  previous: TemplateContentBrief,
  next: TemplateBriefService,
  saved?: TemplateContentBrief,
): TemplateContentBrief {
  if (saved && (saved.serviceId || '') === next.id)
    return { ...saved, brandName: previous.brandName };
  if (previous.serviceId === next.id && next.id) return { ...previous };
  return {
    brandName: previous.brandName,
    targetCustomer: previous.targetCustomer,
    goal: previous.goal,
    productName: next.name,
    description: next.description.trim(),
    serviceId: next.id,
    imageIds: [],
    balanceCards: previous.balanceCards,
    useSmartMedia: previous.useSmartMedia,
    keepCountdown: previous.keepCountdown,
    countdownConfirmed: false,
    price: '',
    originalPrice: '',
    salePrice: '',
    pricingTargetId: '',
    offer: '',
    policy: '',
    reviews: '',
    curriculum: '',
    schedule: '',
    commitments: '',
    countdownPurpose: '',
    outlineDirection: '',
  };
}

/** Explicit owner action: reuse real catalog facts, never manufacture a discount or a free service. */
export function applyTemplateServiceFacts(
  brief: TemplateContentBrief,
  service: TemplateBriefService,
): TemplateContentBrief {
  if (brief.serviceId !== service.id) return { ...brief };
  const next = { ...brief };
  if (Number.isFinite(service.price) && service.price! > 0) {
    next.originalPrice = String(service.price);
    next.price = String(service.price);
    next.salePrice = '';
  }
  if (Number.isFinite(service.durationMinutes) && service.durationMinutes! > 0) {
    const duration = `Thời lượng dịch vụ theo danh mục: ${service.durationMinutes} phút.`;
    if (!next.description.includes(duration)) {
      const description = `${next.description.trim()}\n${duration}`.trim();
      if (description.length > 2400)
        throw new Error('Mô tả đã đầy. Rút gọn mô tả trước khi thêm thời lượng từ danh mục.');
      next.description = description;
    }
  }
  return next;
}

/** @deprecated Pure utility compatibility alias; use applyTemplateServiceFacts in UI code. */
export const useTemplateServiceFacts = applyTemplateServiceFacts;
