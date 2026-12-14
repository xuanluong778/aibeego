const {
  analyzeStudioImage,
  detectImageMime,
  imageHash,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.image.ts');
const { png, asset, vision } = require('./fixtures.cjs');
module.exports = [
  {
    title: 'Ảnh không chữ vẫn được phân tích hình đầy đủ',
    input: { ocrText: '', observations: [], uncertain: false },
    expected: { state: 'complete', ocr: '', coverage: 'complete' },
    run: async (_, p) => {
      const r = await analyzeStudioImage(asset(), png, vision(p));
      return { state: r.state, ocr: r.ocrText, coverage: r.visualCoverage };
    },
  },
  {
    title: 'Nhận phát hiện hình ảnh với box và asset đúng',
    input: {
      ocrText: '',
      observations: [
        {
          policyId: 'regulated-goods',
          severity: 'prohibited',
          title: 'Mặt hàng cần rà soát',
          description: 'Mô tả quan sát fixture',
          box: { x: 0.2, y: 0.1, w: 0.3, h: 0.4 },
        },
      ],
      uncertain: false,
    },
    expected: {
      severity: 'prohibited',
      field: 'image',
      sameAsset: true,
      box: { x: 0.2, y: 0.1, w: 0.3, h: 0.4 },
    },
    run: async (_, p) => {
      const a = asset(),
        r = await analyzeStudioImage(a, png, vision(p));
      const f = r.findings[0];
      return {
        severity: f.severity,
        field: f.evidence.field,
        sameAsset: f.evidence.assetId === a.id,
        box: f.evidence.box,
      };
    },
  },
  {
    title: 'Không có provider phải giữ chưa phân tích đủ',
    input: { providerConfigured: false },
    expected: { state: 'partial', coverage: 'unavailable' },
    run: async () => {
      const r = await analyzeStudioImage(asset(), png);
      return { state: r.state, coverage: r.visualCoverage };
    },
  },
  {
    title: 'Từ chối file giả MIME và giữ chưa quét',
    input: { filename: 'fake.png', bytes: 'not-an-image' },
    expected: { mime: null, state: 'partial' },
    run: async (_, p) => {
      const b = Buffer.from(p.bytes),
        r = await analyzeStudioImage(asset(), b);
      return { mime: detectImageMime(b), state: r.state };
    },
  },
  {
    title: 'Box nằm ngoài ảnh không được coi là bằng chứng hợp lệ',
    input: {
      ocrText: 'hello',
      observations: [
        {
          policyId: 'violence',
          severity: 'high',
          title: 'x',
          description: 'x',
          box: { x: 0.9, y: 0, w: 0.9, h: 1 },
        },
      ],
      uncertain: false,
    },
    expected: { state: 'partial', findings: 0 },
    run: async (_, p) => {
      const r = await analyzeStudioImage(asset(), png, vision(p));
      return { state: r.state, findings: r.findings.length };
    },
  },
  {
    title: 'Ảnh động không được coi là kiểm tra toàn bộ bằng frame đầu',
    input: { header: 'GIF89a' },
    expected: 'partial',
    run: async (_, p) =>
      (
        await analyzeStudioImage(
          asset(),
          Buffer.from(p.header),
          vision({ ocrText: '', observations: [], uncertain: false }),
        )
      ).state,
  },
  {
    title: 'Hash thay đổi theo byte; cùng ảnh giữ cùng hash',
    input: { first: 'image-one', second: 'image-two' },
    expected: { same: true, different: true },
    run: (_, p) => ({
      same: imageHash(Buffer.from(p.first)) === imageHash(Buffer.from(p.first)),
      different: imageHash(Buffer.from(p.first)) !== imageHash(Buffer.from(p.second)),
    }),
  },
];
