const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  assessStudioOffer,
  studioOfferFindings,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.offer.ts');
const now = new Date('2026-12-12T03:00:00Z');
module.exports = [
  {
    title: 'Quà tặng đã xác nhận giữ đủ mô tả và điều kiện',
    input: {
      offer: {
        type: 'gift',
        description: 'Tặng túi vải',
        conditions: 'Áp dụng cho đơn 299.000đ',
        confirmed: true,
      },
    },
    expected: { usable: true, text: 'Tặng túi vải\nÁp dụng cho đơn 299.000đ' },
    run: (_, p) => {
      const r = assessStudioOffer(normalizeStudioInput(p), now);
      return { usable: r.usable, text: r.text };
    },
  },
  {
    title: 'Quà chưa xác nhận không được đưa vào brief quảng cáo',
    input: {
      offer: {
        type: 'gift',
        description: 'Tặng túi vải',
        conditions: 'Đơn từ 299.000đ',
        confirmed: false,
      },
    },
    expected: { usable: false, text: '' },
    run: (_, p) => {
      const r = assessStudioOffer(normalizeStudioInput(p), now);
      return { usable: r.usable, text: r.text };
    },
  },
  {
    title: 'Ưu đãi hết hạn không được coi đang áp dụng',
    input: {
      offer: {
        type: 'discount',
        description: 'Giảm 10%',
        conditions: 'Đơn đầu tiên',
        confirmed: true,
        endsAt: '2026-12-11T00:00:00Z',
      },
    },
    expected: { usable: false, expired: true },
    run: (_, p) => {
      const r = assessStudioOffer(normalizeStudioInput(p), now);
      return { usable: r.usable, expired: r.problems.includes('Ưu đãi đã hết hạn.') };
    },
  },
  {
    title: 'Ưu đãi thiếu điều kiện cần bổ sung',
    input: { offer: { type: 'shipping', description: 'Miễn phí vận chuyển', confirmed: true } },
    expected: false,
    run: (_, p) => assessStudioOffer(normalizeStudioInput(p), now).usable,
  },
  {
    title: 'Giá cùng giá trị ở bài và landing không tạo cảnh báo chỉ vì cùng nhắc giá',
    input: { primaryText: 'Bình giá 299.000đ', landingText: 'Bình giá 299000 VND' },
    expected: [],
    run: (_, p) => studioOfferFindings(normalizeStudioInput(p), now).map((f) => f.id),
  },
  {
    title: 'Giá lệch landing phải có bằng chứng và mức high',
    input: { primaryText: 'Bình giá 299.000đ', landingText: 'Bình giá 399.000đ' },
    expected: { id: 'landing:price-mismatch', severity: 'high', quote: '399.000đ' },
    run: (_, p) => {
      const f = studioOfferFindings(normalizeStudioInput(p), now)[0];
      return { id: f.id, severity: f.severity, quote: f.evidence.quote };
    },
  },
];
