import type { StudioMode, StudioPolicy } from './studio.types';

export const STUDIO_POLICY_VERSION = 'aibeego-studio-2026-12-28.2';
export const STUDIO_POLICY_SOURCES = {
  community: 'https://transparency.meta.com/vi-vn/policies/community-standards/',
  ads: 'https://transparency.meta.com/policies/ad-standards/',
  guidance: 'https://www.facebook.com/business/m/small-business/ad-policy-guidance/',
  course:
    'https://en-gb.facebook.com/business/learn/lessons/advertising-standards-best-practices?locale=en_GB',
};
const community = (id: string, title: string): StudioPolicy => ({
  id,
  title,
  scope: 'community',
  sourceUrl: STUDIO_POLICY_SOURCES.community,
  sourceStatus: 'reference_requires_review',
  reviewedAt: '2026-12-12',
});
const ads = (id: string, title: string): StudioPolicy => ({
  id,
  title,
  scope: 'ads',
  sourceUrl: STUDIO_POLICY_SOURCES.guidance,
  sourceStatus: 'verified_guidance',
  reviewedAt: '2026-12-12',
});
export const STUDIO_POLICIES: readonly StudioPolicy[] = Object.freeze([
  {
    id: 'profanity',
    title: 'Ngôn từ thô tục trong quảng cáo',
    scope: 'ads',
    sourceUrl: STUDIO_POLICY_SOURCES.course,
    sourceStatus: 'verified_guidance',
    reviewedAt: '2026-12-28',
  },
  community('regulated-goods', 'Hàng hóa và dịch vụ bị kiểm soát'),
  community('violence', 'Bạo lực và nội dung gây tổn hại'),
  community('sexual-content', 'Nội dung tình dục và bảo vệ trẻ em'),
  community('hate-harassment', 'Thù ghét và quấy rối'),
  community('fraud-privacy', 'Lừa đảo và quyền riêng tư'),
  community('self-harm', 'Tự hại và hành vi nguy hiểm'),
  community('intellectual-property', 'Quyền sở hữu trí tuệ'),
  ads('misleading-claims', 'Tuyên bố và hoạt động thương mại gây hiểu nhầm'),
  ads('personal-attributes', 'Thuộc tính cá nhân và phân biệt đối xử'),
  ads('health-appearance', 'Sức khỏe và ngoại hình'),
  {
    id: 'restricted-ads',
    title: 'Sản phẩm hạn chế và điều kiện quảng cáo',
    scope: 'ads',
    sourceUrl: STUDIO_POLICY_SOURCES.course,
    sourceStatus: 'verified_guidance',
    reviewedAt: '2026-12-12',
  },
  {
    id: 'special-category',
    title: 'Nhóm quảng cáo đặc biệt',
    scope: 'ads',
    sourceUrl: STUDIO_POLICY_SOURCES.course,
    sourceStatus: 'verified_guidance',
    reviewedAt: '2026-12-12',
  },
  ads('landing-consistency', 'Nội dung và đích đến quảng cáo'),
]);
export function policiesForMode(mode: StudioMode): StudioPolicy[] {
  return STUDIO_POLICIES.filter((p) => mode === 'meta_ads' || p.scope === 'community').map((p) => ({
    ...p,
  }));
}
export function policyFor(id: string): StudioPolicy {
  const policy = STUDIO_POLICIES.find((p) => p.id === id);
  if (!policy) throw new Error('Unknown studio policy: ' + id);
  return { ...policy };
}
export const STUDIO_POLICY_LIMITATIONS = [
  'Công cụ hỗ trợ rà soát rủi ro; không bảo đảm Meta phê duyệt.',
  'Trang Transparency và một số điều khoản con chưa truy cập được khi rà soát; các nguồn này được đánh dấu cần đối chiếu thêm.',
  'Quyền sử dụng nhạc, ảnh và giấy phép sản phẩm cần được xác minh bằng tài liệu thực tế.',
];
