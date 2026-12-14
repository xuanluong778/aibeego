/**
 * Humanize lỗi kênh Facebook cho USER (FE).
 * Khớp logic backend auto-post-user-facing-errors.ts.
 * Hỗ trợ cả chữ ký cũ `(message, fallback?, locale?)` lẫn `(message, t: TFn)`.
 */

import type { TranslateParams } from '@/i18n/types';
import type { FacebookReviewLocale } from '@/lib/facebook-review-locale';

type TFn = (key: string, params?: TranslateParams) => string;

const COPY = {
  vi: {
    missingPermission:
      'Bạn chưa cấp đủ quyền quản lý Fanpage. Vui lòng kết nối lại và cho phép các quyền được yêu cầu.',
    reconnect:
      'Phiên đăng nhập Facebook đã hết hạn hoặc bị thu hồi. Vui lòng kết nối lại Facebook.',
    notReady: 'Kết nối Facebook chưa sẵn sàng. Vui lòng liên hệ hỗ trợ.',
    generic: 'Đã xảy ra lỗi khi kết nối Facebook. Vui lòng thử lại hoặc liên hệ hỗ trợ.',
    adminOnly: 'Tính năng này chỉ dành cho quản trị viên hệ thống.',
    metaUnavailable: 'Không thể kết nối tới Facebook lúc này. Vui lòng thử lại sau.',
    noPendingOAuth: 'Chưa hoàn tất đăng nhập Facebook. Vui lòng bấm Kết nối lại Facebook.',
    noPages:
      'Không tìm thấy Fanpage nào bạn được quản lý. Hãy kiểm tra quyền trên Facebook rồi kết nối lại.',
    metaApiError: 'Không thể tải danh sách Fanpage từ Facebook lúc này. Vui lòng thử lại sau.',
    oauthCancelled: 'Đã hủy đăng nhập Facebook. Vui lòng thử lại.',
  },
  en: {
    missingPermission:
      'Required Facebook Page permissions were not granted. Reconnect Facebook and accept pages_show_list, pages_read_engagement, and pages_manage_posts.',
    reconnect: 'Your Facebook session expired or was revoked. Please reconnect Facebook.',
    notReady: 'Facebook connection is not ready. Please contact support.',
    generic: 'Something went wrong connecting Facebook. Please try again or contact support.',
    adminOnly: 'This feature is for system administrators only.',
    metaUnavailable: 'Could not reach Facebook right now. Please try again later.',
    noPendingOAuth: 'Facebook authorization is not complete. Please reconnect Facebook.',
    noPages:
      'No Facebook Pages found that you manage. Check permissions on Facebook, then reconnect.',
    metaApiError: 'Could not load Facebook Pages right now. Please try again later.',
    oauthCancelled: 'Facebook authorization was cancelled. Please try again.',
  },
} as const;

function errorKeyFromMessage(message: string | null | undefined): string {
  if (!message?.trim()) return 'facebookFlow.errors.generic';
  const m = message.trim().toLowerCase();

  if (
    m.includes('missing_permission') ||
    m.includes('pages_manage') ||
    m.includes('pages_show') ||
    m.includes('pages_read') ||
    m.includes('chưa cấp quyền') ||
    m.includes('thiếu quyền')
  ) {
    return 'facebookFlow.errors.missingPermission';
  }
  if (
    m.includes('needs_reconnect') ||
    m.includes('token') ||
    m.includes('hết hạn') ||
    m.includes('thu hồi') ||
    m.includes('expired') ||
    m.includes('revoked')
  ) {
    return 'facebookFlow.errors.reconnect';
  }
  if (
    m.includes('oauth') ||
    m.includes('server_env') ||
    m.includes('allowlist') ||
    m.includes('config_id') ||
    m.includes('canary') ||
    m.includes('webhook') ||
    m.includes('meta_app') ||
    m.includes('restart api')
  ) {
    if (m.includes('server_env') || m.includes('allowlist')) {
      return 'facebookFlow.errors.adminOnly';
    }
    if (m.includes('canary') || m.includes('chưa bật') || m.includes('config')) {
      return 'facebookFlow.errors.notReady';
    }
  }
  if (m.includes('graph api') || m.includes('meta api') || m.includes('meta_api')) {
    return 'facebookFlow.errors.graphUnavailable';
  }
  return 'facebookFlow.errors.generic';
}

export function humanizeFacebookChannelError(message: string | null | undefined, t: TFn): string;
export function humanizeFacebookChannelError(
  message: string | null | undefined,
  fallback?: string,
  locale?: FacebookReviewLocale,
): string;
export function humanizeFacebookChannelError(
  message: string | null | undefined,
  fallbackOrT?: string | TFn,
  locale: FacebookReviewLocale = 'vi',
): string {
  if (typeof fallbackOrT === 'function') {
    return fallbackOrT(errorKeyFromMessage(message));
  }

  const c = COPY[locale];
  const defaultFallback = fallbackOrT ?? c.generic;
  if (!message?.trim()) return defaultFallback;
  const raw = message.trim();
  const m = raw.toLowerCase();

  if (m.includes('access_denied') || m.includes('user_denied') || m.includes('cancelled')) {
    return c.oauthCancelled;
  }
  if (
    m.includes('missing_permission') ||
    m.includes('pages_manage') ||
    m.includes('pages_show') ||
    m.includes('pages_read') ||
    m.includes('chưa cấp quyền') ||
    m.includes('thiếu quyền')
  ) {
    return c.missingPermission;
  }
  if (
    m.includes('needs_reconnect') ||
    m.includes('token_expired') ||
    m.includes('token') ||
    m.includes('hết hạn') ||
    m.includes('thu hồi') ||
    m.includes('expired') ||
    m.includes('revoked')
  ) {
    return c.reconnect;
  }
  if (
    m.includes('oauth') ||
    m.includes('server_env') ||
    m.includes('allowlist') ||
    m.includes('config_id') ||
    m.includes('canary') ||
    m.includes('webhook') ||
    m.includes('meta_app') ||
    m.includes('restart api')
  ) {
    if (m.includes('server_env') || m.includes('allowlist')) {
      return c.adminOnly;
    }
    if (m.includes('canary') || m.includes('chưa bật') || m.includes('config')) {
      return c.notReady;
    }
  }
  if (m.includes('graph api') || m.includes('meta api') || m.includes('meta_api')) {
    return c.metaUnavailable;
  }

  const cleaned = raw
    .replace(/NEEDS_RECONNECT:\s*/gi, '')
    .replace(/MISSING_PERMISSION:\s*/gi, '')
    .replace(/TOKEN_EXPIRED:\s*/gi, '')
    .replace(/\b(OAuth|SERVER_ENV|config_id|webhook|Graph API|API|token|pending)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned || /pages_/.test(cleaned) || /oauth|server_env|allowlist/i.test(cleaned)) {
    return defaultFallback;
  }
  if (/[\u0080-\uFFFF]/.test(cleaned) && locale === 'en') {
    return defaultFallback;
  }
  return cleaned;
}

export function humanizeOAuthPagesStatus(
  status: string | undefined,
  t: TFn,
  message?: string | null,
): string;
export function humanizeOAuthPagesStatus(
  status: string | undefined,
  message?: string | null,
  locale?: FacebookReviewLocale,
): string;
export function humanizeOAuthPagesStatus(
  status: string | undefined,
  messageOrT?: string | null | TFn,
  localeOrMessage: FacebookReviewLocale | string | null = 'vi',
): string {
  if (typeof messageOrT === 'function') {
    const t = messageOrT;
    const msg =
      typeof localeOrMessage === 'string' && localeOrMessage !== 'vi' && localeOrMessage !== 'en'
        ? localeOrMessage
        : null;
    switch (status) {
      case 'MISSING_PERMISSION':
        return t('facebookFlow.errors.missingPermission');
      case 'TOKEN_EXPIRED':
        return t('facebookFlow.errors.reconnect');
      case 'NO_PENDING_OAUTH':
        return t('facebookFlow.errors.noPendingOauth');
      case 'NO_PAGES':
        return t('facebookFlow.errors.noPages');
      case 'META_API_ERROR':
        return t('facebookFlow.errors.metaApi');
      default:
        return humanizeFacebookChannelError(msg, t);
    }
  }

  const locale: FacebookReviewLocale = localeOrMessage === 'en' ? 'en' : 'vi';
  const c = COPY[locale];
  switch (status) {
    case 'MISSING_PERMISSION':
      return c.missingPermission;
    case 'TOKEN_EXPIRED':
      return c.reconnect;
    case 'NO_PENDING_OAUTH':
      return c.noPendingOAuth;
    case 'NO_PAGES':
      return c.noPages;
    case 'META_API_ERROR':
      return c.metaApiError;
    default:
      return humanizeFacebookChannelError(messageOrT, c.generic, locale);
  }
}
