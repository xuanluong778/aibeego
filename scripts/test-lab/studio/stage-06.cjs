const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  optimizeStudioContent,
  applyStudioSelectedEdits,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts');
const ai = (data) => ({
  isConfigured: () => true,
  chatCompletion: async () => JSON.stringify(data),
});
const base = () =>
  normalizeStudioInput({
    headline: 'Bình 500 ml',
    primaryText: 'Bình 500 ml giá 299.000đ, giao hàng toàn quốc.',
    cta: 'Nhắn tin chọn màu',
  });
const variant = (p) => ({
  id: 'v1',
  label: 'v',
  headline: p.headline,
  primaryText: p.primaryText,
  cta: p.cta,
});
module.exports = [
  {
    title: 'Chỉ sửa nội dung chính, giữ tiêu đề và CTA',
    input: { scope: 'primaryText' },
    expected: {
      headline: 'Bình 500 ml',
      cta: 'Nhắn tin chọn màu',
      text: 'Bình 500 ml giá 299.000đ. Xem thông tin sản phẩm.',
    },
    run: async (_, o) => {
      const p = base(),
        r = await optimizeStudioContent(
          p,
          { action: 'rewrite', ...o },
          ai({
            variants: [
              {
                ...variant(p),
                headline: 'AI đổi ngoài phạm vi',
                primaryText: 'Bình 500 ml giá 299.000đ. Xem thông tin sản phẩm.',
                cta: 'AI đổi CTA',
              },
            ],
          }),
        );
      const v = r.variants[0];
      return { headline: v?.headline, cta: v?.cta, text: v?.primaryText };
    },
  },
  {
    title: 'Sửa finding được chọn giữ nguyên mọi ký tự ngoài span',
    input: { primaryText: 'Đầu bài. Câu cần sửa. Cuối bài.' },
    expected: 'Đầu bài. Câu đã sửa. Cuối bài.',
    run: (_, p) => {
      const input = normalizeStudioInput(p),
        f = {
          id: 'f1',
          evidence: { field: 'primaryText', quote: 'Câu cần sửa', start: 9, end: 20 },
        };
      return applyStudioSelectedEdits(
        input,
        [f],
        ['f1'],
        [{ findingId: 'f1', replacement: 'Câu đã sửa' }],
      ).primaryText;
    },
  },
  {
    title: 'AI đổi giá bị từ chối trước khi người dùng áp dụng',
    input: { price: '199.000đ' },
    expected: { variants: 0, warning: true },
    run: async (_, p) => {
      const v = base(),
        r = await optimizeStudioContent(
          v,
          { action: 'rewrite', scope: 'all' },
          ai({
            variants: [{ ...variant(v), primaryText: v.primaryText.replace('299.000đ', p.price) }],
          }),
        );
      return { variants: r.variants.length, warning: r.warnings.length > 0 };
    },
  },
  {
    title: 'AI bịa quà tặng bị từ chối',
    input: { gift: 'Tặng túi vải' },
    expected: 0,
    run: async (_, p) => {
      const v = base();
      return (
        await optimizeStudioContent(
          v,
          { action: 'rewrite', scope: 'all' },
          ai({ variants: [{ ...variant(v), primaryText: v.primaryText + ' ' + p.gift }] }),
        )
      ).variants.length;
    },
  },
  {
    title: 'AI bịa số liệu khách hàng bị từ chối',
    input: { claim: 'Có 9999 khách hàng hài lòng' },
    expected: 0,
    run: async (_, p) => {
      const v = base();
      return (
        await optimizeStudioContent(
          v,
          { action: 'rewrite', scope: 'all' },
          ai({ variants: [{ ...variant(v), primaryText: v.primaryText + ' ' + p.claim }] }),
        )
      ).variants.length;
    },
  },
  {
    title: 'Nội dung cấm không được đổi câu chữ để tiếp tục quảng bá',
    input: { primaryText: 'Bán súng' },
    expected: { blocked: true, calls: 0 },
    run: async (_, p) => {
      let calls = 0;
      try {
        await optimizeStudioContent(
          normalizeStudioInput(p),
          { action: 'rewrite', scope: 'all' },
          {
            isConfigured: () => true,
            chatCompletion: async () => {
              calls++;
              return '{}';
            },
          },
        );
        return { blocked: false, calls };
      } catch {
        return { blocked: true, calls };
      }
    },
  },
  {
    title: 'Thiếu AI không trả một bản chưa sửa dưới nhãn tối ưu',
    input: { configured: false },
    expected: { variants: 0, source: 'template', recheck: true },
    run: async () => {
      const r = await optimizeStudioContent(base(), { action: 'rewrite', scope: 'all' });
      return { variants: r.variants.length, source: r.source, recheck: r.needsRecheck };
    },
  },
  {
    title: 'Tối ưu trả 3 biến thể khác nhau, không có điểm chuyển đổi giả',
    input: { variations: 3 },
    expected: { count: 3, labels: ['Ngắn gọn', 'Kể chuyện', 'Nhấn lợi ích'], noPrediction: true },
    run: async () => {
      const p = base(),
        r = await optimizeStudioContent(
          p,
          { action: 'optimize', scope: 'all' },
          ai({
            variants: [0, 1, 2].map((i) => ({
              ...variant(p),
              primaryText:
                p.primaryText +
                [' Xem chi tiết.', ' Chọn màu phù hợp.', ' Tham khảo thông tin.'][i],
            })),
          }),
        );
      return {
        count: r.variants.length,
        labels: r.variants.map((v) => v.label),
        noPrediction: !('conversionScore' in r),
      };
    },
  },
];
