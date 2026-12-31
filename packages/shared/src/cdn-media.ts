/**
 * Provider-agnostic public CDN media helpers for Ai Bee Go.
 * Keeps Landing Page & template specs tied to clean CDN URLs (`https://cdn*.aibeego.com/<key>`)
 * rather than storage-provider bucket URLs (`/file/<bucket>/...` on Backblaze B2).
 */

export const DEFAULT_DEV_CDN_URL = 'https://cdn-dev.aibeego.com';
export const DEFAULT_PROD_CDN_URL = 'https://cdn.aibeego.com';
export const DEFAULT_CDN_HOSTNAMES = ['cdn-dev.aibeego.com', 'cdn.aibeego.com'] as const;

const UNSAFE_MEDIA_SCHEME_RE = /^(?:javascript|vbscript|file):/i;
const UNSAFE_DATA_MEDIA_RE = /^data:\s*(?:text\/html|application\/javascript|image\/svg\+xml)/i;
const DIRECT_PROVIDER_HOST_RE = /(?:^|\.)backblazeb2\.com$|(?:^|\.)r2\.cloudflarestorage\.com$/i;
const B2_BUCKET_PATH_PREFIX_RE = /^\/file\/[^/]+(?:\/|$)/i;
const SAFE_KEY_SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('[') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

/**
 * Returns true if a URL or path exposes a direct storage provider host
 * (`backblazeb2.com`, `.r2.cloudflarestorage.com`) or a B2 `/file/<bucket>/` path.
 */
export function isRawStorageProviderUrl(urlOrPath: string): boolean {
  const raw = String(urlOrPath || '').trim();
  if (!raw) return false;
  if (B2_BUCKET_PATH_PREFIX_RE.test(raw)) return true;
  if (!/^https?:\/\//i.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return (
      DIRECT_PROVIDER_HOST_RE.test(parsed.hostname.toLowerCase()) ||
      B2_BUCKET_PATH_PREFIX_RE.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Validates and normalizes a public CDN base origin (e.g. `https://cdn-dev.aibeego.com`).
 * Rejects paths, query strings, credentials, direct B2/R2 origin hosts, and insecure HTTP
 * (except loopback hosts when `allowHttpLocalhost` is enabled for isolated dev tests).
 */
export function normalizeCdnOrigin(
  rawUrl?: string | null,
  opts?: { allowHttpLocalhost?: boolean },
): string | null {
  const raw = String(rawUrl || '').trim();
  if (!raw) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;
  if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
  if (parsed.search || parsed.hash) return null;

  const host = parsed.hostname.toLowerCase();
  if (DIRECT_PROVIDER_HOST_RE.test(host)) return null;

  const isLoopback = host === '127.0.0.1' || host === 'localhost';
  const allowHttp = Boolean(opts?.allowHttpLocalhost && isLoopback && parsed.protocol === 'http:');
  if (parsed.protocol !== 'https:' && !allowHttp) return null;
  if (isPrivateOrLocalHostname(host) && !allowHttp) return null;

  return parsed.origin;
}

/**
 * Validates an object key for clean CDN URL paths (`<envPrefix>/<folder>/<orgId>/...`).
 * Blocks path traversal (`..`), backslashes, null/control chars, and B2 `/file/<bucket>/` leaks.
 */
export function normalizeCdnObjectKey(rawKey: string): string {
  const raw = String(rawKey || '').trim();
  // eslint-disable-next-line no-control-regex
  if (!raw || /[\u0000-\u001f\u007f\\]/.test(raw)) {
    throw new Error('CDN object key contains invalid characters');
  }
  const trimmed = raw.replace(/^\/+|\/+$/g, '');
  if (!trimmed || /^file\//i.test(trimmed)) {
    throw new Error('CDN object key must not start with B2 /file/<bucket>/ prefix');
  }
  const parts = trimmed.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..' || !SAFE_KEY_SEGMENT_RE.test(p))) {
    throw new Error('CDN object key contains unsafe path segment');
  }
  return parts.join('/');
}

/** Builds `<cdnOrigin>/<encodedObjectKey>` without exposing provider bucket names. */
export function buildCdnPublicUrl(
  cdnOrigin: string,
  objectKey: string,
  opts?: { allowHttpLocalhost?: boolean },
): string {
  const origin = normalizeCdnOrigin(cdnOrigin, opts);
  if (!origin) {
    throw new Error(`Invalid CDN origin: ${cdnOrigin}`);
  }
  const normalizedKey = normalizeCdnObjectKey(objectKey);
  const encodedKey = normalizedKey
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
  return `${origin}/${encodedKey}`;
}

/**
 * Provider-agnostic CDN URL resolver: given either an existing clean CDN URL or an object key,
 * rebinds it cleanly to `nextCdnOrigin` (for instance during B2 -> R2 or DEV -> PROD migration)
 * while preserving the logical `<envPrefix>/<folder>/<orgId>/...` key.
 */
export function rewireMediaUrlCdnOrigin(
  urlOrKey: string,
  nextCdnOrigin: string,
  opts?: { knownCdnOrigins?: readonly string[]; allowHttpLocalhost?: boolean },
): string {
  const raw = String(urlOrKey || '').trim();
  if (!raw) throw new Error('Empty URL or object key');
  if (!/^https?:\/\//i.test(raw)) {
    return buildCdnPublicUrl(nextCdnOrigin, raw, opts);
  }
  const parsed = new URL(raw);
  if (isRawStorageProviderUrl(raw)) {
    throw new Error('Cannot rewire raw storage bucket URL without logical object key');
  }
  if (opts?.knownCdnOrigins?.length) {
    const allowed = new Set(
      opts.knownCdnOrigins
        .map((o) => normalizeCdnOrigin(o, opts))
        .filter((v): v is string => Boolean(v)),
    );
    if (!allowed.has(parsed.origin)) {
      throw new Error(`Source origin ${parsed.origin} is not a configured CDN origin`);
    }
  }
  const key = parsed.pathname
    .replace(/^\/+/, '')
    .split('/')
    .map((s) => decodeURIComponent(s))
    .join('/');
  return buildCdnPublicUrl(nextCdnOrigin, key, opts);
}

/** Checks whether a URL belongs to one of the configured clean Cloudflare CDN hosts. */
export function isAllowedCdnUrl(
  rawUrl: string,
  extraOrigins: readonly string[] = [],
  opts?: { allowHttpLocalhost?: boolean },
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.username || parsed.password || isRawStorageProviderUrl(rawUrl)) return false;
  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === '127.0.0.1' || host === 'localhost';
  const allowHttp = Boolean(opts?.allowHttpLocalhost && isLoopback && parsed.protocol === 'http:');
  if (parsed.protocol !== 'https:' && !allowHttp) return false;

  const allowedOrigins = new Set<string>([DEFAULT_DEV_CDN_URL, DEFAULT_PROD_CDN_URL]);
  for (const item of extraOrigins) {
    const normalized = normalizeCdnOrigin(item, opts);
    if (normalized) allowedOrigins.add(normalized);
  }
  return allowedOrigins.has(parsed.origin);
}

/**
 * Validates public media URLs used across Landing Page Builder, HTML import/export,
 * SEO OpenGraph metadata, and Custom Domains. Blocks SSRF, `javascript:`, `vbscript:`,
 * `data:text/html`, and raw `/file/<bucket>/` bucket-name leaks.
 */
export function isSafePublicMediaUrl(
  raw: unknown,
  opts?: {
    allowRelative?: boolean;
    allowHttpLocalhost?: boolean;
    rejectDirectProviderUrls?: boolean;
  },
): string | null {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || value.length > 2000) return null;
  if (UNSAFE_MEDIA_SCHEME_RE.test(value) || UNSAFE_DATA_MEDIA_RE.test(value)) return null;

  if (value.startsWith('/')) {
    if (opts?.allowRelative === false) return null;
    if (B2_BUCKET_PATH_PREFIX_RE.test(value)) return null;
    if (/^\/(?:uploads|landing-pages|landing-page-assets|brand)\/[\w/%.?=&+-]+$/i.test(value)) {
      return value;
    }
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;
  if (opts?.rejectDirectProviderUrls !== false && isRawStorageProviderUrl(value)) return null;

  const host = parsed.hostname.toLowerCase();
  const isLoopback = host === '127.0.0.1' || host === 'localhost';
  const allowHttp = Boolean(opts?.allowHttpLocalhost && isLoopback && parsed.protocol === 'http:');
  if (parsed.protocol !== 'https:' && !allowHttp) return null;
  if (isPrivateOrLocalHostname(host) && !allowHttp) return null;

  return parsed.toString().slice(0, 2000);
}
