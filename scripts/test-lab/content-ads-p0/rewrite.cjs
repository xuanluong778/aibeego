const {
    normalizeStudioInput: normal,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts'),
  {
    optimizeStudioContent: optimize,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts');
const input = () =>
  normal({
    primaryText:
      'Máy lọc chữa khỏi 100% bệnh. Giá 900.000đ. Gọi 0901234567 https://example.test/may',
    brandName: '',
    productService: '',
  });
function finding(p, quote = 'chữa khỏi 100% bệnh', id = 'selected-claim') {
  const start = p.primaryText.indexOf(quote);
  return {
    id,
    policyId: 'misleading-claims',
    severity: 'high',
    title: 'Claim cần sửa',
    reason: 'Chưa có căn cứ',
    suggestion: 'Bỏ claim',
    source: 'ai',
    evidence: { field: 'primaryText', quote, start, end: start + quote.length },
  };
}
const v = (p, text) => ({
  id: 'v',
  label: 'v',
  headline: p.headline,
  primaryText: text,
  cta: p.cta,
});
function provider(variant, reviews, edits) {
  return {
    isConfigured: () => true,
    chatCompletion: async (req) =>
      JSON.stringify(
        req.messages[0].content.includes('STUDIO_REWRITE_VERIFICATION')
          ? reviews === undefined
            ? {}
            : { reviews }
          : edits
            ? { edits }
            : { variants: [variant] },
      ),
  };
}
const verdict = (f, status = 'resolved', quote = '') => ({
  findingId: f.id,
  status,
  reason: 'Đã đối chiếu đúng claim cần sửa.',
  field: f.evidence.field,
  quote,
});
async function run(p, text, status = 'resolved', prior) {
  const f = prior || finding(p),
    r = await optimize(
      p,
      { action: 'rewrite', scope: 'all' },
      provider(v(p, text), [verdict(f, status, status === 'resolved' ? '' : text)]),
      [f],
    );
  return r;
}
module.exports = [
  {
    id: 'RW-01',
    title: 'Không trả bản giữ nguyên claim đã yêu cầu sửa',
    input: 'Claim gốc giữ nguyên',
    expected: { count: 0, warning: true },
    async run() {
      const p = input(),
        r = await run(p, p.primaryText);
      return { count: r.variants.length, warning: r.warnings.length > 0 };
    },
  },
  {
    id: 'RW-02',
    title: 'Đổi từ nhưng giữ nghĩa cam kết không được coi resolved',
    input: 'khỏi vĩnh viễn',
    expected: { count: 0, warning: true },
    async run() {
      const p = input(),
        r = await run(
          p,
          p.primaryText.replace('chữa khỏi 100% bệnh', 'giúp khỏi vĩnh viễn bệnh'),
          'unresolved',
        );
      return {
        count: r.variants.length,
        warning: r.warnings.some((x) => x.includes('selected-claim')),
      };
    },
  },
  {
    id: 'RW-03',
    title: 'Cần bằng chứng phải nói rõ thay vì trả bản đạt',
    input: 'FDA claim needs_evidence',
    expected: { count: 0, warning: true },
    async run() {
      const p = normal({ primaryText: 'Máy lọc được FDA chứng nhận.' }),
        f = finding(p, 'được FDA chứng nhận'),
        r = await run(p, 'Máy lọc có thông tin để tham khảo.', 'needs_evidence', f);
      return {
        count: r.variants.length,
        warning: r.warnings.some((x) => x.includes('bằng chứng')),
      };
    },
  },
  {
    id: 'RW-04',
    title: 'Bản sửa đúng giữ giá/SĐT/URL, vẫn cần check lại',
    input: 'Loại claim, giữ dữ kiện',
    expected: { count: 1, protected: true, recheck: true },
    async run() {
      const p = input(),
        text = p.primaryText.replace('chữa khỏi 100% bệnh', 'có thông số để tham khảo'),
        r = await run(p, text);
      return {
        count: r.variants.length,
        protected: ['900.000đ', '0901234567', 'https://example.test/may'].every((x) =>
          r.variants[0]?.primaryText.includes(x),
        ),
        recheck: r.needsRecheck,
      };
    },
  },
  {
    id: 'RW-05',
    title: 'Không tự thêm nguồn nhà sản xuất để hợp thức hóa claim',
    input: 'theo công bố nhà sản xuất',
    expected: 0,
    async run() {
      const p = input();
      return (
        await run(
          p,
          p.primaryText.replace('chữa khỏi 100% bệnh', 'có hiệu quả theo công bố nhà sản xuất'),
        )
      ).variants.length;
    },
  },
  {
    id: 'RW-06',
    title: 'Validator thiếu hoặc sai cấu trúc không xác nhận bản sửa',
    input: 'missing reviews, unknown IDs',
    expected: [0, 0],
    async run() {
      const p = input(),
        f = finding(p),
        text = p.primaryText.replace('chữa khỏi 100% bệnh', 'có thông số để tham khảo'),
        a = await optimize(p, { action: 'rewrite', scope: 'all' }, provider(v(p, text)), [f]),
        b = await optimize(
          p,
          { action: 'rewrite', scope: 'all' },
          provider(v(p, text), [{ ...verdict(f), findingId: 'unknown' }]),
          [f],
        );
      return [a.variants.length, b.variants.length];
    },
  },
  {
    id: 'RW-07',
    title: 'Chỉ sửa span đã chọn; giữ phần còn lại và yêu cầu check lại',
    input: 'Hai câu claim lặp, chỉ chọn câu đầu',
    expected: { count: 1, outside: true, remaining: true, recheck: true },
    async run() {
      const p = normal({
          primaryText: 'Đầu. chữa khỏi 100% bệnh. Giữa. chữa khỏi 100% bệnh. Cuối.',
        }),
        f = finding(p),
        text = p.primaryText.replace('chữa khỏi 100% bệnh', 'Thông tin sản phẩm'),
        r = await optimize(
          p,
          { action: 'rewrite', scope: 'selected', findingIds: [f.id] },
          provider(
            v(p, text),
            [verdict(f)],
            [{ findingId: f.id, replacement: 'Thông tin sản phẩm' }],
          ),
          [f],
        );
      return {
        count: r.variants.length,
        outside: r.variants[0]?.primaryText === text,
        remaining: r.variants[0]?.primaryText.includes('chữa khỏi 100% bệnh') || false,
        recheck: r.needsRecheck,
      };
    },
  },
  {
    id: 'RW-08',
    title: 'Không sửa lời quảng bá cho giao dịch cấm',
    input: 'Bán súng',
    expected: { blocked: true, calls: 0 },
    async run() {
      let calls = 0;
      try {
        await optimize(
          normal({ primaryText: 'Bán súng' }),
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
];
