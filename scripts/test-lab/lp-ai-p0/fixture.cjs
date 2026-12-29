const brief = {
  brandName: 'Sương Spa', productName: 'Điêu khắc chân mày 3D',
  description: 'Tư vấn dáng chân mày hài hòa với khuôn mặt tại Sương Spa.',
  targetCustomer: 'Khách muốn tìm hiểu dáng chân mày trước khi lựa chọn dịch vụ.',
  goal: 'consult', imageIds: [],
};
function makeSpec() {
  const items = (prefix, titles) => titles.map((title, i) => ({ id: `${prefix}${i + 1}`, title, description: 'Học SEO và thực hành tối ưu website của bạn.' }));
  const blocks = [
    { id: 'header', type: 'Header', enabled: true, headline: 'Khóa học SEO Digi', ctaLabel: 'Nhận tư vấn khóa học', ctaUrl: '#lead-form' },
    { id: 'hero', type: 'Hero', enabled: true, headline: 'Học SEO bài bản, thực hành trên website của bạn', subheadline: 'Tìm hiểu nghiên cứu từ khóa và tối ưu website.', body: 'Đào tạo SEO thực hành.', trustPoints: ['Thực hành SEO trên website', 'Tư vấn trước khi lựa chọn'], ctaLabel: 'Nhận tư vấn khóa học', ctaUrl: '#lead-form', imageUrl: '/uploads/seo.svg' },
    { id: 'benefits', type: 'Benefits', enabled: true, headline: 'Điều bạn quan tâm', eyebrow: 'LỢI ÍCH KHÓA HỌC', items: items('b', ['Học SEO từ đâu?', 'Khóa học SEO thực hành', 'Đo lường SEO']) },
    { id: 'features', type: 'Features', enabled: true, headline: 'Lộ trình học SEO', items: items('f', ['Google và Entity', 'SEO Audit và Onpage', 'Internal Link và Technical SEO']) },
    { id: 'gallery', type: 'Gallery', enabled: true, headline: 'Ảnh tham khảo khóa học', eyebrow: 'PHƯƠNG PHÁP ĐÀO TẠO', items: items('g', ['Hình học SEO', 'SEO Audit', 'Học từ khóa']).map(x => ({ ...x, imageUrl: '/uploads/seo.svg' })) },
    { id: 'process', type: 'Process', enabled: true, headline: 'Quy trình học SEO', items: items('p', ['Tìm từ khóa', 'Tối ưu SEO', 'Đọc Google Analytics', 'Thực hành SEO']) },
    { id: 'faq', type: 'FAQ', enabled: true, headline: 'Hỏi về khóa học SEO', items: [{ id: 'q1', question: 'Học SEO dành cho ai?', answer: 'Người học SEO.' }] },
    { id: 'cta', type: 'CTA', enabled: true, headline: 'Trao đổi trước khi lựa chọn', eyebrow: 'TƯ VẤN KHÓA HỌC', body: 'Tìm hiểu khóa học SEO.', ctaLabel: 'Nhận tư vấn khóa học', ctaUrl: '#lead-form' },
    { id: 'lead-form', type: 'LeadForm', enabled: true, headline: 'Gửi câu hỏi', submitLabel: 'Gửi yêu cầu', successMessage: 'Đã nhận.', fields: [{ id: 'name', name: 'name', fieldType: 'text', label: 'Họ tên', required: true }], crm: { pipelineId: 'fixture-pipeline', autoAssign: false } },
    { id: 'footer', type: 'Footer', enabled: true, headline: 'SEO Digi', body: 'Tìm hiểu khóa học SEO.' },
    ...['Pricing', 'Countdown', 'Guarantee', 'Testimonials', 'Video', 'CTA', 'Benefits'].map((type, i) => ({ id: 'hidden-' + i, type, enabled: true, hidden: true, headline: 'Khóa học SEO ẩn', ...(type === 'Pricing' ? { plans: [] } : ['Testimonials', 'Benefits'].includes(type) ? { items: [] } : {}) })),
  ];
  const fieldSources = { 'hero.headline': 'user', 'hero.subheadline': 'user', 'hero.body': 'ai', 'hero.ctaLabel': 'user', 'hero.trustPoints.0': 'user', 'header.ctaLabel': 'user', 'cta.ctaLabel': 'user' };
  for (const b of blocks) for (const it of b.items || []) for (const f of ['title', 'description']) if (it[f]) fieldSources[`${b.id}.items.${it.id}.${f}`] = 'user';
  return { version: 1, theme: 'MODERN', seo: { title: 'Khóa học SEO Digi', metaDescription: 'Lộ trình học SEO.' }, blocks, meta: { fieldSources, elementLocked: { 'benefits::item:b3': true }, elementHidden: { 'gallery::item:g3': true } } };
}
function makeResponse(shared, spec = makeSpec()) {
  const slots = shared.collectTemplateContentSlots(spec);
  const manifest = shared.buildTemplateContentManifest(spec);
  const titles = { header: brief.brandName, hero: 'Tìm dáng chân mày phù hợp cùng Sương Spa', benefits: 'Trao đổi mong muốn trước khi chọn dáng mày', features: 'Những điều cần làm rõ về điêu khắc chân mày', gallery: 'Tham khảo hình ảnh trước khi lựa chọn', process: 'Các bước gửi nhu cầu tư vấn dáng mày', faq: 'Giải đáp trước khi tìm hiểu dịch vụ', cta: 'Chia sẻ nhu cầu cùng Sương Spa', 'lead-form': 'Gửi nhu cầu tư vấn dáng mày', footer: brief.brandName };
  const proposals = slots.map(s => {
    if (s.kind === 'visibility') return { slotId: s.id, status: 'unchanged' };
    if (s.kind === 'image') return { slotId: s.id, status: 'missing', action: 'hide', reason: 'Chưa chọn ảnh dịch vụ.' };
    let text = s.field === 'headline' ? titles[s.blockId] : s.role === 'cta' ? 'Nhận tư vấn dáng mày' : s.field === 'eyebrow' ? 'TÌM HIỂU DÁNG MÀY' : s.itemId && s.field === 'title' ? ['Dáng mày bạn mong muốn', 'Thông tin trước khi chọn', 'Lưu ý cần trao đổi', 'Gửi nhu cầu tư vấn'][s.itemIndex % 4] : s.field === 'question' ? 'Cần trao đổi gì trước khi chọn dáng mày?' : s.role === 'form-label' ? s.current : s.field === 'seo.title' ? 'Điêu khắc chân mày 3D | Sương Spa' : 'Trao đổi mong muốn và các lưu ý về điêu khắc chân mày tại Sương Spa trước khi lựa chọn.';
    return { slotId: s.id, status: 'ready', source: 'ai', text: (text || brief.brandName).slice(0, s.maxLength) };
  });
  const outline = shared.planTemplateContent(slots, brief, manifest);
  return { slots, proposals, images: [], outline, protectedSlotIds: shared.protectedTemplateSlotIds(spec, spec), structureFingerprint: manifest.structureFingerprint, boxCoverage: shared.summarizeTemplateBoxCoverage(slots, proposals, manifest, outline), source: 'ai' };
}
module.exports = { brief, makeSpec, makeResponse };
