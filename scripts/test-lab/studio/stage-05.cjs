const { randomUUID } = require('node:crypto');
const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  aggregateStudioCheck,
  studioInputHash,
  studioHandoffDecision,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts');
const {
  StudioRepository,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.repository.ts');
const { asset } = require('./fixtures.cjs');
const base = () => normalizeStudioInput({ primaryText: 'Bình giữ nhiệt 500 ml, giá 299.000đ' });
const check = (input = base(), assets = [], findings = [], aiState = 'complete') =>
  aggregateStudioCheck({
    input,
    assets,
    findings,
    aiState,
    organizationId: 'org-A',
    userId: 'user-A',
  });
const kv = () => {
  const map = new Map();
  return {
    map,
    get: async (k) => map.get(k) || null,
    set: async (k, v) => map.set(k, v),
    del: async (k) => map.delete(k),
  };
};
module.exports = [
  {
    title: 'Snapshot bị cô lập theo tổ chức và người dùng',
    input: { organizationId: 'org-A', userId: 'user-A', otherOrg: 'org-B', otherUser: 'user-B' },
    expected: { own: true, orgDenied: true, userDenied: true },
    run: async (_, p) => {
      const r = new StudioRepository(kv()),
        v = check();
      await r.save('check', v);
      let orgDenied = false,
        userDenied = false;
      try {
        await r.get(p.otherOrg, p.userId, 'check', v.id);
      } catch {
        orgDenied = true;
      }
      try {
        await r.get(p.organizationId, p.otherUser, 'check', v.id);
      } catch {
        userDenied = true;
      }
      return {
        own: (await r.get(p.organizationId, p.userId, 'check', v.id)).id === v.id,
        orgDenied,
        userDenied,
      };
    },
  },
  {
    title: 'Hash bao gồm quốc gia, tuổi, mode, category và offer',
    input: { fields: ['country', 'ageMin', 'mode', 'specialAdCategory', 'offer'] },
    expected: true,
    run: () => {
      const p = base(),
        hash = studioInputHash(p);
      return [
        { ...p, country: 'US' },
        { ...p, ageMin: 25 },
        { ...p, mode: 'facebook_post' },
        { ...p, specialAdCategory: 'HOUSING' },
        { ...p, offer: { ...p.offer, confirmed: true } },
      ].every((q) => studioInputHash(q) !== hash);
    },
  },
  {
    title: 'Snapshot hết hạn bị từ chối và dọn đúng key',
    input: { advanceMs: 86400001 },
    expected: { expired: true, remaining: 0 },
    run: async (_, p) => {
      let now = Date.now();
      const mem = kv(),
        repo = new StudioRepository(mem, () => now),
        v = check();
      await repo.save('check', v);
      now += p.advanceMs;
      let expired = false;
      try {
        await repo.get('org-A', 'user-A', 'check', v.id);
      } catch (e) {
        expired = e.message === 'Dữ liệu đã hết hạn';
      }
      return { expired, remaining: mem.map.size };
    },
  },
  {
    title: 'Phát hiện nghiêm trọng không bị che bởi video thiếu dữ liệu',
    input: { missingVideo: true },
    expected: { status: 'prohibited', complete: false },
    run: () => {
      const a = asset('video'),
        f = {
          id: 'risk',
          policyId: 'regulated-goods',
          severity: 'prohibited',
          title: 'fixture',
          reason: 'fixture',
          suggestion: 'stop',
          source: 'rule',
          evidence: { field: 'primaryText', quote: 'fixture' },
        };
      const r = check(base(), [a], [f]);
      return { status: r.status, complete: r.coverageComplete };
    },
  },
  {
    title: 'AI chưa kiểm tra không được báo no_findings toàn diện',
    input: { aiState: 'unavailable' },
    expected: { status: 'incomplete', complete: false },
    run: () => {
      const r = check(base(), [], [], 'unavailable');
      return { status: r.status, complete: r.coverageComplete };
    },
  },
  {
    title: 'Landing URL chưa fetch không được coi đã quét',
    input: { landingUrl: 'https://example.invalid/product', landingState: 'complete' },
    expected: { status: 'incomplete', landing: 'unavailable' },
    run: (_, p) => {
      const r = check(normalizeStudioInput({ ...base(), ...p }));
      return { status: r.status, landing: r.coverage.landing };
    },
  },
  {
    title: 'Thay đổi nội dung sau kiểm tra chặn handoff trên server',
    input: { newText: 'Đã thay đổi' },
    expected: { ok: false },
    run: (_, p) => ({
      ok: studioHandoffDecision(check(), { ...base(), primaryText: p.newText }, [], 'ads').ok,
    }),
  },
  {
    title: 'Kết quả bài đăng thường không được dùng để chuyển Ads',
    input: { mode: 'facebook_post' },
    expected: { ok: false },
    run: (_, p) => {
      const v = normalizeStudioInput({ ...base(), ...p });
      return { ok: studioHandoffDecision(check(v), v, [], 'ads').ok };
    },
  },
];
