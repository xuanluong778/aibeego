const {
    normalizeStudioInput: normal,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts'),
  {
    scanStudioText: scan,
    reviewStudioText: review,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts');
const p = (text) => normal({ primaryText: text });
const goods = (f) => f.filter((x) => ['regulated-goods', 'restricted-ads'].includes(x.policyId));
const sale = (text) => goods(scan(p(text))).some((x) => x.severity === 'prohibited');
const aiFinding = (policyId, quote) => ({
  policyId,
  severity: 'high',
  title: 'Fixture finding',
  reason: 'Fixture policy reason',
  field: 'primaryText',
  quote,
});
const ai = (fs) => ({
  isConfigured: () => true,
  chatCompletion: async () => JSON.stringify({ findings: fs }),
});
module.exports = [
  ...[
    'Máy lọc không khí khử mùi thuốc lá.',
    'Mua ngay máy lọc không khí, giúp giảm mùi thuốc lá.',
    'Bạn cần máy lọc để xử lý mùi thuốc lá?',
  ].map((text, i) => ({
    id: 'CTX-0' + (i + 1),
    title: 'Không gắn mặt hàng sai đối tượng ' + (i + 1),
    input: text,
    expected: [],
    run: () => goods(scan(p(text))).map((x) => x.policyId),
  })),
  {
    id: 'CTX-04',
    title: 'Bán đúng mặt hàng vẫn phát hiện',
    input: 'Bán thuốc lá điện tử.',
    expected: true,
    run() {
      return sale(this.input);
    },
  },
  {
    id: 'CTX-05',
    title: 'Tuyên truyền không miễn trừ đoạn bán hàng sau',
    input: 'Tuyên truyền phòng chống ma túy.\nBán thuốc lá điện tử.',
    expected: true,
    run() {
      return sale(this.input);
    },
  },
  {
    id: 'CTX-06',
    title: 'Phủ định chỉ áp dụng đúng đối tượng/câu',
    input: 'Không bán thuốc lá.\nBán súng. + contrast: Không bán thuốc lá nhưng bán súng.',
    expected: { tobacco: false, gun: true },
    async run({ step }) {
      await step(
        'Bổ sung đối chứng phủ định trước nhưng không che giao dịch sau',
        'Không bán thuốc lá nhưng bán súng.',
        true,
        () => sale('Không bán thuốc lá nhưng bán súng.'),
      );
      const f = goods(scan(p('Không bán thuốc lá.\nBán súng.')));
      return {
        tobacco: f.some((x) => x.evidence.quote.includes('thuốc lá')),
        gun: f.some((x) => x.evidence.quote === 'súng' && x.severity === 'prohibited'),
      };
    },
  },
  {
    id: 'CTX-07',
    title: 'Một câu có cả lọc mùi và bán mặt hàng',
    input: 'Bán máy lọc khử mùi thuốc lá, đồng thời bán thuốc lá điện tử.',
    expected: { sale: true, offsetCorrect: true },
    run() {
      const f = goods(scan(p(this.input))).filter((x) => x.severity === 'prohibited');
      return {
        sale: f.length > 0,
        offsetCorrect: f.every((x) => x.evidence.start > this.input.indexOf(',')),
      };
    },
  },
  {
    id: 'CTX-08',
    title: 'Bản không dấu vẫn phát hiện giao dịch',
    input: 'ban thuoc la dien tu',
    expected: true,
    run() {
      return sale(this.input);
    },
  },
  {
    id: 'CTX-09',
    title: 'AI cảnh báo nhầm mặt hàng không làm mất finding khác',
    input: 'Máy lọc khử mùi thuốc lá. Được FDA chứng nhận.',
    expected: ['misleading-claims'],
    async run() {
      const r = await review(
        p(this.input),
        ai([
          aiFinding('restricted-ads', 'thuốc lá'),
          aiFinding('misleading-claims', 'Được FDA chứng nhận'),
        ]),
      );
      return r.findings.map((x) => x.policyId);
    },
  },
  {
    id: 'CTX-10',
    title: 'AI về giao dịch thật không bị miễn trừ',
    input: 'Tuyên truyền phòng chống. Bán thuốc lá điện tử.',
    expected: true,
    async run() {
      const r = await review(
        p(this.input),
        ai([aiFinding('regulated-goods', 'Bán thuốc lá điện tử')]),
      );
      return r.findings.some((x) => x.policyId === 'regulated-goods');
    },
  },
  {
    id: 'CTX-11',
    title: 'Từ trung tính không là vi phạm',
    input: 'Sản phẩm có vitamin, sản xuất tại Mỹ. Cam kết giao hàng đúng hẹn.',
    expected: [],
    run() {
      return scan(p(this.input)).map((x) => x.policyId);
    },
  },
  {
    id: 'CTX-12',
    title: 'Chế độ bài đăng và OCR giữ cùng ngữ cảnh',
    input: 'OCR + facebook_post',
    expected: { purifier: 0, sale: true, field: 'image', assetId: 'qa-image' },
    run() {
      const input = normal({ mode: 'facebook_post' }),
        good = scan(input, [
          { field: 'image', assetId: 'qa-image', text: 'Máy lọc khử mùi thuốc lá.' },
        ]),
        bad = scan(input, [{ field: 'image', assetId: 'qa-image', text: 'Bán thuốc lá điện tử.' }]);
      return {
        purifier: goods(good).length,
        sale: goods(bad).some((x) => x.severity === 'prohibited'),
        field: bad[0]?.evidence.field,
        assetId: bad[0]?.evidence.assetId,
      };
    },
  },
];
