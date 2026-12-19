export const LEGAL_ENTITY = {
  brandName: 'Ai Bee Go',
  companyName: process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() || 'CÔNG TY TNHH THẾ GIỚI DIGI',
  internationalName: 'DIGI WORLD COMPANY LIMITED',
  shortName: 'THEGIOI DIGI',
  taxId: process.env.NEXT_PUBLIC_COMPANY_TAX_ID?.trim() || '0319164563',
  representative: 'LƯU XUÂN LƯỢNG',
  operatingSince: '18/09/2025',
  taxAuthority: 'Thuế cơ sở 3 Thành phố Hồ Chí Minh',
  businessType: 'Công ty trách nhiệm hữu hạn ngoài NN',
  address: '134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam',
  phone: process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || '0976 086 500',
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || 'thegioimarketingdigi@gmail.com',
  siteUrl: 'https://aibeego.com',
  updatedDateLabel: '17/12/2026',
} as const;

export const MOIT_NOTICE = {
  enabled:
    (process.env.NEXT_PUBLIC_MOIT_BADGE_ENABLED ?? 'false').trim().toLowerCase() === 'true' &&
    Boolean(process.env.NEXT_PUBLIC_MOIT_VERIFY_URL?.trim()),
  verifyUrl: process.env.NEXT_PUBLIC_MOIT_VERIFY_URL?.trim() || '',
} as const;
