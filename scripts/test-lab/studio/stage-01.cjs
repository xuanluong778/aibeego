const {
  normalizeStudioInput,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  policiesForMode,
  STUDIO_POLICIES,
} = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.policy.ts');
module.exports = [
  {
    title: 'Chế độ bài đăng không áp dụng policy chỉ dành cho ads',
    input: { mode: 'facebook_post' },
    expected: { count: 7, onlyCommunity: true },
    run: (_, p) => {
      const policies = policiesForMode(p.mode);
      return {
        count: policies.length,
        onlyCommunity: policies.every((p) => p.scope === 'community'),
      };
    },
  },
  {
    title: 'Policy nguồn chưa tải không được ghi đã xác minh',
    input: { source: 'Transparency unavailable; official Business guidance accessible' },
    expected: { unique: true, communityRequiresReview: true, adsHaveSource: true },
    run: () => ({
      unique: new Set(STUDIO_POLICIES.map((p) => p.id)).size === STUDIO_POLICIES.length,
      communityRequiresReview: STUDIO_POLICIES.filter((p) => p.scope === 'community').every(
        (p) => p.sourceStatus === 'reference_requires_review',
      ),
      adsHaveSource: policiesForMode('meta_ads').every(
        (p) => p.sourceUrl.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(p.reviewedAt) && Number.isFinite(Date.parse(p.reviewedAt)),
      ),
    }),
  },
  {
    title: 'Chuẩn hóa mặc định và không nhận organizationId từ client',
    input: {
      primaryText: '  Sản phẩm thử  ',
      organizationId: 'other-org',
      landingState: 'complete',
    },
    expected: {
      text: 'Sản phẩm thử',
      mode: 'meta_ads',
      age: 18,
      country: 'VN',
      landing: 'not_provided',
      clientOrg: false,
    },
    run: (_, v) => {
      const p = normalizeStudioInput(v);
      return {
        text: p.primaryText,
        mode: p.mode,
        age: p.ageMin,
        country: p.country,
        landing: p.landingState,
        clientOrg: 'organizationId' in p,
      };
    },
  },
  {
    title: 'Từ chối chế độ không thuộc contract',
    input: { mode: 'fake_pass' },
    expected: 'Chế độ kiểm tra không hợp lệ',
    run: (_, p) => {
      try {
        normalizeStudioInput(p);
        return 'accepted';
      } catch (e) {
        return e.message;
      }
    },
  },
  {
    title: 'Giới hạn tối đa 6 asset mỗi lần kiểm tra',
    input: { assetIds: Array(7).fill('00000000-0000-0000-0000-000000000001') },
    expected: 'Danh sách tệp không hợp lệ (tối đa 6 tệp)',
    run: (_, p) => {
      try {
        normalizeStudioInput(p);
        return 'accepted';
      } catch (e) {
        return e.message;
      }
    },
  },
  {
    title: 'Không nhận ưu đãi có ngày kết thúc trước ngày bắt đầu',
    input: {
      offer: { type: 'gift', confirmed: true, startsAt: '2026-12-25', endsAt: '2026-12-20' },
    },
    expected: 'Ngày kết thúc ưu đãi phải sau ngày bắt đầu',
    run: (_, p) => {
      try {
        normalizeStudioInput(p);
        return 'accepted';
      } catch (e) {
        return e.message;
      }
    },
  },
];
