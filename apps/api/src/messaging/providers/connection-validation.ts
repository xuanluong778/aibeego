import type {
  ConnectionValidationResult,
  ValidateConnectionParams,
} from './messaging-provider.interface';

const unavailable = (): ConnectionValidationResult => ({
  valid: false,
  verification: 'UNAVAILABLE',
  retryable: true,
  reasonCode: 'PROVIDER_UNAVAILABLE',
  message: 'Chưa kiểm tra được nhà cung cấp. Vui lòng thử lại.',
});
const invalid = (reasonCode: string, message: string): ConnectionValidationResult => ({
  valid: false,
  verification: 'VERIFIED',
  retryable: false,
  reasonCode,
  message,
});

type ProviderPayload = {
  id?: unknown;
  name?: unknown;
  error?: unknown;
  data?: {
    is_valid?: unknown;
    app_id?: unknown;
    profile_id?: unknown;
    expires_at?: unknown;
    data_access_expires_at?: unknown;
    scopes?: unknown;
    oaid?: unknown;
    oa_id?: unknown;
    name?: unknown;
  };
};

/** Bound both response headers and JSON body; never return provider text/URLs containing secrets. */
async function read(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<{
  response: Response;
  body: ProviderPayload;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers, signal: controller.signal, redirect: 'error' });
    const body = (await response.json()) as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw new Error('Invalid response');
    return { response, body: body as ProviderPayload };
  } finally {
    clearTimeout(timer);
  }
}

export async function validateMessengerConnection(
  params: ValidateConnectionParams,
  env = process.env,
  timeoutMs = 8_000,
): Promise<ConnectionValidationResult> {
  const access = (
    params.credentials.pageAccessToken ||
    params.credentials.accessToken ||
    ''
  ).trim();
  const account = params.accountRef.trim();
  if (!access || !account)
    return invalid('MISSING_CREDENTIALS', 'Thiếu Page ID / Page Access Token');
  if (params.credentials.pageId && params.credentials.pageId.trim() !== account)
    return invalid('ACCOUNT_MISMATCH', 'Page ID không khớp kết nối');
  try {
    const { response, body } = await read(
      'https://graph.facebook.com/v24.0/me?fields=id,name',
      { Authorization: `Bearer ${access}` },
      timeoutMs,
    );
    if (response.status === 429 || response.status >= 500) return unavailable();
    const metaErr =
      body.error && typeof body.error === 'object' ? (body.error as { code?: unknown }) : null;
    if (metaErr?.code === 190) return invalid('REAUTH_REQUIRED', 'Token hết hạn / reauth');
    if (!response.ok || body.error)
      return invalid('VALIDATION_REJECTED', 'Nhà cung cấp từ chối kiểm tra quyền; cần reauth');
    if (String(body.id || '') !== account)
      return invalid('ACCOUNT_MISMATCH', 'Token không thuộc Fanpage này');
    const displayName = typeof body.name === 'string' && body.name ? body.name : account;
    const partial: ConnectionValidationResult = {
      valid: true,
      verification: 'PARTIAL',
      reasonCode: 'IDENTITY_ONLY',
      displayName,
      message: 'Đã xác minh Fanpage; chưa xác minh quyền gửi và hạn token.',
    };
    const appId = (env.META_APP_ID || env.FACEBOOK_APP_ID || '').trim();
    const secret = (env.META_APP_SECRET || env.FACEBOOK_APP_SECRET || '').trim();
    if (!appId || !secret) return partial;
    const debugUrl = new URL('https://graph.facebook.com/v24.0/debug_token');
    debugUrl.searchParams.set('input_token', access);
    const debug = await read(
      debugUrl.toString(),
      { Authorization: `Bearer ${appId}|${secret}` },
      timeoutMs,
    );
    if (!debug.response.ok || debug.body.error || !debug.body.data) return partial;
    const data = debug.body.data;
    if (data.is_valid !== true)
      return invalid('REAUTH_REQUIRED', 'Token không còn hợp lệ; cần reauth');
    if (String(data.app_id) !== appId || (data.profile_id && String(data.profile_id) !== account))
      return invalid('ACCOUNT_MISMATCH', 'Token không thuộc ứng dụng / Fanpage này');
    const expires = [data.expires_at, data.data_access_expires_at].filter(
      (n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0,
    );
    const tokenExpiresAt = expires.length ? new Date(Math.min(...expires) * 1000) : null;
    if (tokenExpiresAt && tokenExpiresAt.getTime() <= Date.now())
      return invalid('REAUTH_REQUIRED', 'Token hết hạn; cần reauth');
    if (!Array.isArray(data.scopes)) return partial;
    const permissions = data.scopes.filter((p: unknown): p is string => typeof p === 'string');
    if (!permissions.includes('pages_messaging'))
      return invalid('MISSING_PERMISSION', 'Thiếu quyền pages_messaging; cần reauth');
    return {
      valid: true,
      verification: 'VERIFIED',
      reasonCode: 'TOKEN_VERIFIED',
      displayName: partial.displayName,
      permissions,
      tokenExpiresAt,
    };
  } catch {
    return unavailable();
  }
}

export async function validateZaloConnection(
  params: ValidateConnectionParams,
  templateOnly = false,
  timeoutMs = 8_000,
): Promise<ConnectionValidationResult> {
  const access = (
    params.credentials.accessToken ||
    params.credentials.pageAccessToken ||
    ''
  ).trim();
  const account = params.accountRef.trim();
  if (!access || !account) return invalid('MISSING_CREDENTIALS', 'Thiếu OA ID / access token Zalo');
  if (params.credentials.oaId && params.credentials.oaId.trim() !== account)
    return invalid('ACCOUNT_MISMATCH', 'OA ID không khớp kết nối');
  // Legacy ZBS app credentials have no safe, read-only send-permission probe here.
  if (templateOnly)
    return {
      valid: true,
      verification: 'PARTIAL',
      reasonCode: 'CONFIGURATION_ONLY',
      message: 'Đã kiểm tra cấu hình; chưa xác minh quyền gửi template.',
      displayName: params.credentials.oaName || account,
    };
  try {
    const { response, body } = await read(
      'https://openapi.zalo.me/v2.0/oa/getoa',
      { access_token: access },
      timeoutMs,
    );
    if (response.status === 429 || response.status >= 500) return unavailable();
    if (!response.ok || body.error !== 0)
      return invalid(
        'VALIDATION_REJECTED',
        'Zalo từ chối kiểm tra OA; cần kiểm tra token và quyền quản lý OA',
      );
    if (String(body.data?.oaid || body.data?.oa_id || '') !== account)
      return invalid('ACCOUNT_MISMATCH', 'Token không thuộc OA này');
    const oaDisplayName =
      typeof body.data?.name === 'string' && body.data.name ? body.data.name : account;
    return {
      valid: true,
      verification: 'PARTIAL',
      reasonCode: 'IDENTITY_ONLY',
      displayName: oaDisplayName,
      message: 'Đã xác minh OA; chưa xác minh quyền gửi và hạn token.',
    };
  } catch {
    return unavailable();
  }
}
