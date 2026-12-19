/** Nhà cung cấp AI cho phép chọn làm mặc định (khớp UI Cài đặt → Nhà cung cấp AI). */
export const AI_DEFAULT_PROVIDER_IDS = [
  'auto',
  'openai',
  'google_gemini',
  'gemini',
  'anthropic',
  'deepseek',
  'openrouter',
] as const;

/** Nền tảng xuất bản được hỗ trợ trong bảng seo_publishing_sites. */
export const PUBLISHING_PLATFORM_IDS = [
  'wordpress',
  'shopify',
  'haravan',
  'webcake',
  'wix',
  'webflow',
  'sapo',
  'other',
] as const;

export const WP_PLUGIN_SLUG = 'maz-seo';
export const WP_PLUGIN_VERSION = '1.5.2';
export const WP_PLUGIN_FILENAME = `${WP_PLUGIN_SLUG}.zip`;

/** Giới hạn độ dài khớp cột DB (VarChar) — tránh Prisma P2000 trả 503. */
export const LIMITS = {
  name: 255,
  provider: 64,
  secret: 4000,
  url: 2000,
  tone: 64,
  text: 5000,
  docTitle: 300,
  docContent: 500_000,
  sourceType: 32,
  email: 255,
  status: 32,
} as const;
