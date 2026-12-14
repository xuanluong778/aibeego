import * as dns from 'dns';
import * as net from 'net';

/**
 * Chống SSRF cho mọi request ra ngoài theo URL do người dùng nhập
 * (kết nối WordPress, crawl đối thủ, internal link…).
 *
 * - LUÔN chặn: link-local (169.254.0.0/16, fe80::/10 → gồm metadata cloud), 0.0.0.0/8,
 *   multicast, reserved, hostname metadata, kể cả khi viết dạng IPv6-mapped/NAT64.
 * - Chặn thêm loopback / mạng nội bộ / CGNAT khi NODE_ENV=production
 *   (trừ khi đặt SEO_ALLOW_PRIVATE_URLS=true). Dev local cho phép để dùng site Laragon.
 * - Kiểm tra cả kết quả DNS (chống tên miền trỏ về IP nội bộ) và từng bước redirect.
 */
export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeUrlError';
  }
}

const ALWAYS_BLOCKED_HOSTNAMES = new Set([
  'metadata',
  'metadata.google.internal',
  'instance-data',
  'instance-data.ec2.internal',
  'metadata.azure.internal',
  'metadata.tencentyun.com',
]);
/** Một số metadata endpoint nằm ngoài dải link-local. */
const ALWAYS_BLOCKED_IPV4 = new Set(['100.100.100.200', '192.0.0.192']);

export function allowPrivateTargets(): boolean {
  return (process.env.SEO_ALLOW_PRIVATE_URLS || '').trim().toLowerCase() === 'true';
}

function ipv4ToParts(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
  return nums;
}

/** Parse IPv6 (hỗ trợ ::, và đuôi dạng a.b.c.d) → 8 nhóm 16-bit. */
function ipv6ToGroups(ip: string): number[] | null {
  let s = ip.toLowerCase();
  const zone = s.indexOf('%');
  if (zone >= 0) s = s.slice(0, zone);
  if (s.includes('.')) {
    const idx = s.lastIndexOf(':');
    const v4 = ipv4ToParts(s.slice(idx + 1));
    if (!v4 || v4.length !== 4) return null;
    const [b0, b1, b2, b3] = v4 as [number, number, number, number];
    s = `${s.slice(0, idx + 1)}${((b0 << 8) | b1).toString(16)}:${((b2 << 8) | b3).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  let groups: string[];
  if (halves.length === 2) {
    const fill = 8 - head.length - tail.length;
    if (fill < 0) return null;
    groups = [...head, ...Array(fill).fill('0'), ...tail];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  const nums = groups.map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
  return nums.some((n) => Number.isNaN(n)) ? null : nums;
}

function embeddedIpv4(groups: number[]): string | null {
  const zeros5 = groups.slice(0, 5).every((g) => g === 0);
  const mapped = zeros5 && groups[5] === 0xffff; // ::ffff:a.b.c.d
  const nat64 =
    groups[0] === 0x64 && groups[1] === 0xff9b && groups.slice(2, 6).every((g) => g === 0); // 64:ff9b::/96
  if (!mapped && !nat64) return null;
  const g6 = groups[6] ?? 0;
  const g7 = groups[7] ?? 0;
  return `${g6 >> 8}.${g6 & 255}.${g7 >> 8}.${g7 & 255}`;
}

export type IpVerdict = 'ok' | 'blocked' | 'private';

export function classifyIp(ip: string): IpVerdict {
  const kind = net.isIP(ip);
  if (kind === 4) {
    const p = ipv4ToParts(ip);
    if (!p || p.length !== 4) return 'blocked';
    const [p0, p1] = p as [number, number, number, number];
    if (ALWAYS_BLOCKED_IPV4.has(ip)) return 'blocked';
    if (p0 === 0) return 'blocked'; // 0.0.0.0/8
    if (p0 === 169 && p1 === 254) return 'blocked'; // link-local + metadata
    if (p0 >= 224) return 'blocked'; // multicast + reserved
    if (p0 === 127) return 'private';
    if (p0 === 10) return 'private';
    if (p0 === 172 && p1 >= 16 && p1 <= 31) return 'private';
    if (p0 === 192 && p1 === 168) return 'private';
    if (p0 === 100 && p1 >= 64 && p1 <= 127) return 'private'; // CGNAT
    return 'ok';
  }
  if (kind === 6) {
    const g = ipv6ToGroups(ip);
    if (!g || g.length !== 8) return 'blocked';
    const g0 = g[0] ?? 0;
    const g7 = g[7] ?? 0;
    const v4 = embeddedIpv4(g);
    if (v4) return classifyIp(v4);
    if (g.every((x) => x === 0)) return 'blocked'; // ::
    if ((g0 & 0xffc0) === 0xfe80) return 'blocked'; // fe80::/10 link-local
    if ((g0 & 0xff00) === 0xff00) return 'blocked'; // multicast
    if (g.slice(0, 7).every((x) => x === 0) && g7 === 1) return 'private'; // ::1
    if ((g0 & 0xfe00) === 0xfc00) return 'private'; // fc00::/7 ULA
    return 'ok';
  }
  return 'blocked';
}

function stripBrackets(host: string): string {
  return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
}

function verdictAllowed(v: IpVerdict, allowPrivate: boolean): boolean {
  return v === 'ok' || (v === 'private' && allowPrivate);
}

/** Ném UnsafeUrlError nếu URL trỏ tới địa chỉ không được phép. */
export async function assertSafeOutboundUrl(
  rawUrl: string | URL,
  opts: { allowPrivate?: boolean } = {},
): Promise<URL> {
  const allowPrivate = opts.allowPrivate ?? allowPrivateTargets();
  let url: URL;
  try {
    url = typeof rawUrl === 'string' ? new URL(rawUrl) : rawUrl;
  } catch {
    throw new UnsafeUrlError('URL không hợp lệ');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UnsafeUrlError('Chỉ hỗ trợ giao thức http/https');
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError('URL không được chứa tên đăng nhập/mật khẩu');
  }

  const host = stripBrackets(url.hostname.toLowerCase()).replace(/\.$/, '');
  if (!host) throw new UnsafeUrlError('URL không hợp lệ');
  if (ALWAYS_BLOCKED_HOSTNAMES.has(host)) throw new UnsafeUrlError('URL không được phép');

  if (net.isIP(host)) {
    if (!verdictAllowed(classifyIp(host), allowPrivate)) {
      throw new UnsafeUrlError('URL không được phép');
    }
    return url;
  }

  if (!allowPrivate && (host === 'localhost' || host.endsWith('.localhost'))) {
    throw new UnsafeUrlError('URL không được phép');
  }

  let addrs: dns.LookupAddress[] = [];
  try {
    addrs = await dns.promises.lookup(host, { all: true, verbatim: true });
  } catch {
    // Không phân giải được → để fetch tự báo lỗi mạng (không phải vấn đề bảo mật).
    return url;
  }
  for (const a of addrs) {
    if (!verdictAllowed(classifyIp(a.address), allowPrivate)) {
      throw new UnsafeUrlError('URL không được phép');
    }
  }
  return url;
}

export type SafeFetchOptions = {
  maxRedirects?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  allowPrivate?: boolean;
};

const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);

/**
 * fetch an toàn: kiểm tra URL ban đầu và MỌI bước redirect (tối đa maxRedirects),
 * bỏ header Authorization khi redirect sang host khác.
 */
export async function safeFetch(
  input: string,
  init: RequestInit = {},
  opts: SafeFetchOptions = {},
): Promise<Response> {
  const maxRedirects = opts.maxRedirects ?? 4;
  const timeoutMs = opts.timeoutMs ?? 9000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  if (opts.signal) {
    if (opts.signal.aborted) ctrl.abort();
    else opts.signal.addEventListener('abort', () => ctrl.abort(), { once: true });
  }

  try {
    const urlOpts = { allowPrivate: opts.allowPrivate };
    let current = await assertSafeOutboundUrl(input, urlOpts);
    let headers = new Headers(init.headers);
    let method = (init.method || 'GET').toUpperCase();
    let body = init.body;

    for (let hop = 0; ; hop++) {
      const res = await fetch(current.toString(), {
        ...init,
        method,
        body,
        headers,
        redirect: 'manual',
        signal: ctrl.signal,
      });
      const location = res.headers.get('location');
      if (!REDIRECT_STATUS.has(res.status) || !location) return res;
      if (hop >= maxRedirects) throw new UnsafeUrlError('Quá nhiều lần chuyển hướng');

      const next = await assertSafeOutboundUrl(new URL(location, current), urlOpts);
      if (next.origin !== current.origin) {
        headers = new Headers(headers);
        headers.delete('authorization');
        headers.delete('cookie');
      }
      if (res.status === 303 || ((res.status === 301 || res.status === 302) && method === 'POST')) {
        method = 'GET';
        body = undefined;
      }
      current = next;
    }
  } finally {
    clearTimeout(timer);
  }
}
