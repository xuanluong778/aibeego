import type { LandingPageSpec, TemplateContentSlot } from '@marketingspa/shared';

export function isTemplateSlotHidden(slot: TemplateContentSlot, spec: LandingPageSpec): boolean {
  const block = spec.blocks.find((b) => b.id === slot.blockId);
  const keys = [slot.id, slot.elementId, slot.itemId ? `${slot.blockId}::item:${slot.itemId}` : ''];
  return (
    !!slot.blockHidden ||
    !!block?.hidden ||
    block?.enabled === false ||
    keys.some((key) => !!key && !!spec.meta?.elementHidden?.[key])
  );
}

export function templateSlotLabel(slot: TemplateContentSlot): string {
  const map: Record<string, string> = {
    'seo.title': 'Tiêu đề trên Google',
    'seo.metaDescription': 'Mô tả trên Google',
    'seo.ogImage': 'Ảnh khi chia sẻ',
    headline:
      slot.blockType === 'Header'
        ? 'Tên thương hiệu'
        : slot.blockType === 'Hero'
          ? 'Tiêu đề chính'
          : 'Tiêu đề phần',
    subheadline: 'Mô tả ngắn',
    body: 'Nội dung giới thiệu',
    ctaLabel: 'Chữ trên nút',
    submitLabel: 'Chữ trên nút gửi',
    title: 'Tiêu đề hộp',
    description: 'Mô tả hộp',
    question: 'Câu hỏi',
    answer: 'Trả lời',
    eyebrow: 'Nhãn giới thiệu',
    endsAt: 'Ngày giờ kết thúc',
    clockMode: 'Cách hiển thị ưu đãi',
    price: 'Giá ưu đãi / giá bán (₫)',
    originalPrice: 'Giá gốc (₫)',
    label: 'Tên trường thông tin',
    placeholder: 'Ví dụ mờ trong biểu mẫu',
    'imageStyle.alt': 'Mô tả ảnh',
    imageUrl: 'Ảnh',
    expireMessage: 'Thông báo khi hết hạn',
    kicker: 'Nhãn ưu đãi',
    successMessage: 'Thông báo gửi thành công',
    footerText: 'Chú thích cuối biểu mẫu',
    name: 'Tên gói dịch vụ',
    period: 'Đơn vị giá',
  };
  return map[slot.field] || (slot.field.startsWith('trustPoints.') ? 'Ý chính' : slot.label);
}

export function templateSlotPlaceholder(slot: TemplateContentSlot): string {
  if (slot.field === 'headline')
    return slot.blockType === 'Hero'
      ? 'Ví dụ: Tìm dáng mày phù hợp cùng Spa của bạn'
      : 'Ví dụ: Hiểu rõ trước khi lựa chọn';
  if (slot.role === 'cta') return 'Ví dụ: Nhận tư vấn';
  if (slot.field === 'title' || slot.field === 'name') return 'Ví dụ: Trao đổi mong muốn của bạn';
  if (slot.field === 'question') return 'Ví dụ: Tôi cần chuẩn bị gì trước buổi tư vấn?';
  if (slot.field === 'answer') return 'Trả lời ngắn gọn bằng thông tin đã được xác nhận.';
  if (slot.field === 'seo.title') return 'Ví dụ: Dịch vụ của bạn tại Tên Spa';
  if (slot.field === 'seo.metaDescription')
    return 'Giới thiệu dịch vụ, thương hiệu và lời mời tư vấn phù hợp.';
  if (slot.role === 'form-label')
    return slot.field === 'label' ? 'Ví dụ: Họ và tên' : 'Ví dụ: Nhập tên của bạn';
  if (slot.field === 'imageStyle.alt') return 'Mô tả ngắn đúng hình ảnh bạn đã chọn.';
  if (slot.field === 'price' || slot.field === 'originalPrice') return 'Ví dụ: 900.000';
  if (slot.field === 'expireMessage')
    return 'Ví dụ: Ưu đãi đã kết thúc. Bạn vẫn có thể gửi yêu cầu tư vấn.';
  if (slot.role === 'policy' || slot.role === 'review' || slot.role === 'fact')
    return 'Chỉ nhập thông tin thật đã được xác nhận.';
  return 'Nêu một ý chính, thông tin đã xác nhận và bước tiếp theo.';
}

export function groupTemplateSlots(slots: TemplateContentSlot[]) {
  const groups = new Map<string, { id: string; title: string; slots: TemplateContentSlot[] }>();
  for (const slot of slots) {
    const id = slot.itemId ? `${slot.collection}:${slot.itemId}` : '@section';
    if (!groups.has(id))
      groups.set(id, {
        id,
        title: slot.itemId
          ? `${slot.collection === 'fields' ? 'Trường thông tin' : slot.collection === 'plans' ? 'Gói' : slot.blockType === 'FAQ' ? 'Câu hỏi' : slot.blockType === 'Process' ? 'Bước' : 'Hộp'} ${(slot.itemIndex || 0) + 1}`
          : '',
        slots: [],
      });
    groups.get(id)!.slots.push(slot);
  }
  return [...groups.values()];
}
