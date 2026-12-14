const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  studioCtas,
  createStudioCreative,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.creative.ts');
const base = () =>
  normalizeStudioInput({
    productService: 'Bình giữ nhiệt',
    primaryText: 'Bình giữ nhiệt 500 ml, giá 299.000đ',
  });
const payload = () => ({
  hooks: [
    'Tìm hiểu bình giữ nhiệt.',
    'Bạn đang chọn một chiếc bình?',
    'Cùng xem thông tin sản phẩm.',
    'Điều gì cần biết trước khi chọn bình?',
    'Một lựa chọn cho nhu cầu của bạn.',
  ],
  ctas: ['Nhắn tin chọn màu', 'Gửi câu hỏi', 'Nhắn tin để tư vấn'],
});
const ai = (p) => ({ isConfigured: () => true, chatCompletion: async () => JSON.stringify(p) });
module.exports = [
  {
    title: 'AI trả đúng 5 mở đầu và 3 CTA có cấu trúc',
    input: { hooks: 5, ctas: 3 },
    expected: { source: 'ai', hooks: 5, ctas: 3 },
    run: async () => {
      const r = await createStudioCreative(base(), ai(payload()));
      return { source: r.source, hooks: r.hooks.length, ctas: r.ctas.length };
    },
  },
  {
    title: 'Thiếu provider được ghi rõ là gợi ý mẫu',
    input: { ai: false },
    expected: { source: 'template', warning: true },
    run: async () => {
      const r = await createStudioCreative(base());
      return { source: r.source, warning: r.warnings.length > 0 };
    },
  },
  {
    title: 'Số liệu mới trong hook không được thông qua',
    input: { newNumber: '9999 khách hàng tin dùng' },
    expected: 'template',
    run: async (_, p) => {
      const v = payload();
      v.hooks[0] = p.newNumber;
      return (await createStudioCreative(base(), ai(v))).source;
    },
  },
  {
    title: 'CTA phù hợp mục tiêu và không bịa biểu mẫu khi thiếu URL',
    input: { goal: 'leads' },
    expected: { count: 3, noFakeForm: true },
    run: (_, p) => {
      const v = studioCtas(normalizeStudioInput(p));
      return { count: v.length, noFakeForm: v.every((s) => !s.includes('Mở biểu mẫu')) };
    },
  },
  {
    title: 'Không chấp nhận 5 mở đầu trùng nhau dưới nhãn AI',
    input: { duplicates: 5 },
    expected: 'template',
    run: async () => {
      const v = payload();
      v.hooks = Array(5).fill('Xem sản phẩm');
      return (await createStudioCreative(base(), ai(v))).source;
    },
  },
  {
    title: 'Không tạo hook quảng bá mặt hàng cấm',
    input: { primaryText: 'Bán súng' },
    expected: true,
    run: async (_, p) => {
      try {
        await createStudioCreative(normalizeStudioInput(p), ai(payload()));
        return false;
      } catch {
        return true;
      }
    },
  },
];
