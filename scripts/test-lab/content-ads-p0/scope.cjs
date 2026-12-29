const {
  normalizeStudioInput: normal,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  aggregateStudioCheck: aggregate,
  studioHandoffDecision: handoff,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts');
const src = (scope = 'full_post', url = 'https://www.facebook.com/share/v/demo/') => ({
  url,
  scope,
});
const check = (p) =>
  aggregate({
    input: p,
    assets: [],
    findings: [],
    aiState: 'complete',
    organizationId: 'qa',
    userId: 'qa',
  });
module.exports = [
  {
    id: 'SCOPE-01',
    title: 'Link video còn thiếu media',
    input: { primaryText: 'Máy lọc không khí.', source: src() },
    expected: { coverageComplete: false, status: 'incomplete', videoMissing: true },
    run() {
      const r = check(normal(this.input));
      return {
        coverageComplete: r.coverageComplete,
        status: r.status,
        videoMissing: r.coverage.source === 'missing_media',
      };
    },
  },
  {
    id: 'SCOPE-02',
    title: 'Phạm vi chữ phải là lựa chọn rõ ràng',
    input: { primaryText: 'Máy lọc không khí.', source: src('text_only') },
    expected: { coverageComplete: true, scope: 'text_only', captionNotice: true },
    run() {
      const r = check(normal(this.input));
      return {
        coverageComplete: r.coverageComplete,
        scope: r.coverage.source,
        captionNotice: r.limitations.some((x) => x.includes('Chỉ kiểm tra phần chữ')),
      };
    },
  },
  {
    id: 'SCOPE-03',
    title: 'Bài Facebook chưa rõ media không tự hoàn tất cả bài',
    input: {
      primaryText: 'Bài đăng có thể kèm tệp.',
      source: src('full_post', 'https://www.facebook.com/spa/posts/123'),
    },
    expected: { coverageComplete: false, mediaMissing: true },
    run() {
      const r = check(normal(this.input));
      return {
        coverageComplete: r.coverageComplete,
        mediaMissing: r.coverage.source === 'missing_media',
      };
    },
  },
  {
    id: 'SCOPE-04',
    title: 'Nội dung nhập tay giữ contract hiện có',
    input: { primaryText: 'Bình giữ nhiệt 500 ml.' },
    expected: { coverageComplete: true, status: 'no_findings' },
    run() {
      const r = check(normal(this.input));
      return { coverageComplete: r.coverageComplete, status: r.status };
    },
  },
  {
    id: 'SCOPE-05',
    title: 'Normalize giữ URL/scope, không tin nguồn tự khai đã quét',
    input: {
      primaryText: 'Nội dung',
      source: { ...src('text_only'), kind: 'website', complete: true, mediaAssetIds: ['invalid'] },
    },
    expected: {
      same: true,
      kind: 'facebook_video',
      scope: 'text_only',
      linked: [],
      forgedComplete: false,
    },
    run() {
      const p = normal(this.input),
        q = normal(JSON.parse(JSON.stringify(p)));
      return {
        same: JSON.stringify(p) === JSON.stringify(q),
        kind: q.source?.kind,
        scope: q.source?.scope,
        linked: q.source?.mediaAssetIds,
        forgedComplete: 'complete' in (q.source || {}),
      };
    },
  },
  {
    id: 'SCOPE-06',
    title: 'Handoff giữ phạm vi đã kiểm tra',
    input: { full: src(), text: src('text_only') },
    expected: { fullBlocked: true, textAllowed: true, textScopeInMessage: true },
    run() {
      const p = normal({ primaryText: 'Bài quảng cáo.', source: this.input.full }),
        q = normal({ ...p, source: this.input.text }),
        a = handoff(check(p), p, [], 'ads'),
        b = handoff(check(q), q, [], 'ads');
      return {
        fullBlocked: !a.ok,
        textAllowed: b.ok,
        textScopeInMessage: b.reason.includes('Chỉ kiểm tra phần chữ'),
      };
    },
  },
];
