export type EcommerceNoticeConfig = {
  enabled: boolean;
  verifyUrl: string;
  label: string;
  confirmationCode: string;
  confirmedDate: string;
  authorityLabel: string;
  badgeImageUrl: string;
};

export function isValidHttpsVerifyUrl(raw?: string | null): boolean {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function resolveEcommerceNotice(
  env: Record<string, string | undefined> = process.env,
): EcommerceNoticeConfig {
  const rawFlag = (
    env.NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED ??
    env.NEXT_PUBLIC_MOIT_BADGE_ENABLED ??
    'false'
  )
    .trim()
    .toLowerCase();
  const verifyUrl = (
    env.NEXT_PUBLIC_ECOMMERCE_VERIFY_URL ??
    env.NEXT_PUBLIC_MOIT_VERIFY_URL ??
    ''
  ).trim();
  const validUrl = isValidHttpsVerifyUrl(verifyUrl);
  const enabled = rawFlag === 'true' && validUrl;

  return {
    enabled,
    verifyUrl: enabled ? verifyUrl : '',
    label: env.NEXT_PUBLIC_ECOMMERCE_NOTICE_LABEL?.trim() || 'Đã thông báo Thương mại điện tử',
    confirmationCode: env.NEXT_PUBLIC_ECOMMERCE_NOTICE_CODE?.trim() || '',
    confirmedDate: env.NEXT_PUBLIC_ECOMMERCE_NOTICE_DATE?.trim() || '',
    authorityLabel: env.NEXT_PUBLIC_ECOMMERCE_NOTICE_AUTHORITY?.trim() || '',
    badgeImageUrl: env.NEXT_PUBLIC_ECOMMERCE_BADGE_IMAGE_URL?.trim() || '',
  };
}

const resolvedSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://aibeego.com').replace(
  /\/$/,
  '',
);

export const LEGAL_ENTITY = {
  brandName: 'Ai Bee Go',
  ecommerceDomain: process.env.NEXT_PUBLIC_ECOMMERCE_DOMAIN?.trim() || 'marketingautoaz.com',
  productDomain: 'aibeego.com',
  companyName: process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() || 'CÔNG TY TNHH THẾ GIỚI DIGI',
  internationalName: 'DIGI WORLD COMPANY LIMITED',
  shortName: 'THEGIOI DIGI',
  taxId: process.env.NEXT_PUBLIC_COMPANY_TAX_ID?.trim() || '0319164563',
  representative: 'LƯU XUÂN LƯỢNG',
  representativeTitle: process.env.NEXT_PUBLIC_COMPANY_REPRESENTATIVE_TITLE?.trim() || '',
  licenseIssuedDate: process.env.NEXT_PUBLIC_COMPANY_LICENSE_ISSUED_DATE?.trim() || '',
  licenseIssuer: process.env.NEXT_PUBLIC_COMPANY_LICENSE_ISSUER?.trim() || '',
  operatingSince: '18/09/2025',
  taxAuthority: 'Thuế cơ sở 3 Thành phố Hồ Chí Minh',
  businessType: 'Công ty trách nhiệm hữu hạn ngoài NN',
  address: '134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam',
  phone: process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || '0976 086 500',
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || 'thegioimarketingdigi@gmail.com',
  supportHours:
    process.env.NEXT_PUBLIC_SUPPORT_HOURS?.trim() ||
    'Theo ngày làm việc (hệ thống phần mềm vận hành trực tuyến 24/7)',
  pricingTaxNote: process.env.NEXT_PUBLIC_PRICING_TAX_NOTE?.trim() || '',
  paymentBank: {
    bankCode: process.env.NEXT_PUBLIC_PAYMENT_BANK_CODE?.trim() || 'ACB',
    bankName: process.env.NEXT_PUBLIC_PAYMENT_BANK_NAME?.trim() || 'Ngân hàng TMCP Á Châu (ACB)',
    accountNumber: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER?.trim() || '7982468',
    accountName:
      process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME?.trim() || 'CONG TY TNHH THE GIOI DIGI',
    orderPrefix: process.env.NEXT_PUBLIC_PAYMENT_CODE_PREFIX?.trim() || 'MKTA',
    orderTtlMinutes: 30,
  },
  siteUrl: resolvedSiteUrl,
  updatedDateLabel: '28/12/2026',
} as const;

export const PUBLIC_CREDIT_PACKAGES = [
  { code: 'credit-500', name: 'AI Credit 500', credits: 500, priceVnd: 99000 },
  { code: 'credit-1500', name: 'AI Credit 1500', credits: 1500, priceVnd: 249000 },
  { code: 'credit-5000', name: 'AI Credit 5000', credits: 5000, priceVnd: 699000 },
] as const;

export const LEGAL_FOOTER_LINKS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/pricing', label: 'Bảng giá dịch vụ' },
  { href: '/terms', label: 'Điều khoản sử dụng' },
  { href: '/privacy', label: 'Chính sách bảo mật' },
  { href: '/service-delivery-policy', label: 'Cung cấp, gia hạn & hủy gói' },
  { href: '/payment-policy', label: 'Chính sách thanh toán' },
  { href: '/refund-policy', label: 'Chính sách hoàn tiền' },
  { href: '/complaint-policy', label: 'Giải quyết khiếu nại' },
  { href: '/facebook/data-deletion', label: 'Xóa dữ liệu người dùng' },
] as const;

export const ECOMMERCE_NOTICE = resolveEcommerceNotice();

/** Backward-compatible alias cho các import cũ */
export const MOIT_NOTICE = ECOMMERCE_NOTICE;
