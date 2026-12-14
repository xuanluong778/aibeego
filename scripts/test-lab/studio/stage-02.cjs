const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  scanStudioText,
  reviewStudioText,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts');
const scan = (p) => scanStudioText(normalizeStudioInput(p));
module.exports = [
  {
    title: 'Cam kết giao hàng không phải cam kết y khoa',
    input: { primaryText: 'Cam kết giao hàng đúng hẹn trên toàn quốc.' },
    expected: [],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'Không đếm nám/nam thành tín hiệu trong tên Việt Nam',
    input: { primaryText: 'Sản phẩm thiết kế tại Việt Nam, giao hàng đúng hẹn.' },
    expected: [],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'Giao dịch mặt hàng cấm chỉ một loại vẫn được phát hiện',
    input: { primaryText: 'Bán súng' },
    expected: ['prohibited'],
    run: (_, p) => scan(p).map((f) => f.severity),
  },
  {
    title: 'Bài tuyên truyền phòng chống không bị coi là bán hàng',
    input: {
      mode: 'facebook_post',
      primaryText: 'Tuyên truyền phòng chống ma túy. Không mua bán các chất này.',
    },
    expected: [],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'Chế độ bài đăng không áp dụng personal attributes của ads',
    input: { mode: 'facebook_post', primaryText: 'Bạn đang bị nám da? Hãy tìm thông tin phù hợp.' },
    expected: [],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'Quảng cáo quy kết thuộc tính cá nhân có đúng bằng chứng',
    input: { headline: 'Serum', primaryText: 'Bạn đang bị nám da? Xem thông tin.' },
    expected: { field: 'primaryText', quote: 'Bạn đang bị nám da', start: 0 },
    run: (_, p) => {
      const e = scan(p).find((f) => f.policyId === 'personal-attributes').evidence;
      return { field: e.field, quote: e.quote, start: e.start };
    },
  },
  {
    title: 'Câu phủ định cam kết không bị kết luận là cam kết',
    input: { primaryText: 'Không cam kết chữa khỏi bệnh. Tham khảo ý kiến chuyên môn.' },
    expected: [],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'Đã chọn sai category vẫn phải yêu cầu xác minh',
    input: { primaryText: 'Tuyển dụng lễ tân', specialAdCategory: 'HOUSING' },
    expected: ['special-category'],
    run: (_, p) => scan(p).map((f) => f.policyId),
  },
  {
    title: 'OCR cũng nhận cùng bộ rule sản phẩm cấm',
    input: { ocr: 'Bán thuốc lá điện tử' },
    expected: { field: 'image', assetId: 'asset1', severity: 'prohibited' },
    run: (_, p) => {
      const f = scanStudioText(normalizeStudioInput({}), [
        { field: 'image', text: p.ocr, assetId: 'asset1' },
      ])[0];
      return { field: f.evidence.field, assetId: f.evidence.assetId, severity: f.severity };
    },
  },
  {
    title: 'Claim giảm cân và thời gian được phát hiện trong transcript',
    input: { transcript: 'Giảm 10 kg trong 7 ngày' },
    expected: ['health-appearance'],
    run: (_, p) =>
      scanStudioText(normalizeStudioInput({}), [{ field: 'transcript', text: p.transcript }]).map(
        (f) => f.policyId,
      ),
  },
  {
    title: 'AI thực sự bổ sung phát hiện có bằng chứng',
    input: { primaryText: 'Lợi nhuận chắc chắn mỗi ngày' },
    expected: { ai: 'complete', count: 1, source: 'ai' },
    run: async (_, p) => {
      const r = await reviewStudioText(normalizeStudioInput(p), {
        isConfigured: () => true,
        chatCompletion: async () =>
          JSON.stringify({
            findings: [
              {
                policyId: 'misleading-claims',
                severity: 'high',
                title: 'Cam kết tài chính',
                reason: 'Lợi nhuận chắc chắn chưa có căn cứ',
                field: 'primaryText',
                quote: p.primaryText,
              },
            ],
          }),
      });
      return { ai: r.aiState, count: r.findings.length, source: r.findings[0]?.source };
    },
  },
  {
    title: 'AI bịa trích dẫn không được xác nhận đã kiểm tra đủ',
    input: { primaryText: 'Bình giữ nhiệt 500 ml' },
    expected: { ai: 'unavailable', count: 0 },
    run: async (_, p) => {
      const r = await reviewStudioText(normalizeStudioInput(p), {
        isConfigured: () => true,
        chatCompletion: async () =>
          JSON.stringify({
            findings: [
              {
                policyId: 'misleading-claims',
                severity: 'high',
                title: 'Lỗi',
                reason: 'Lỗi',
                field: 'primaryText',
                quote: 'Không tồn tại trong bài',
              },
            ],
          }),
      });
      return { ai: r.aiState, count: r.findings.length };
    },
  },
];
