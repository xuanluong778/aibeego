import { BadRequestException } from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';

export function isPublicCrawlAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const parts = address.split('.').map(Number);
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    const c = parts[2] ?? 0;
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  // Only global IPv6 unicast; mapped IPv4, local, multicast and transition ranges are excluded.
  return (
    isIP(address) === 6 &&
    /^[23]/i.test(address) &&
    !/^(2001:(?:db8|0|10|20):|2002:)/i.test(address)
  );
}

export async function fetchPublicText(raw: string): Promise<{ url: string; html: string }> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 12000);
  try {
    let url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    for (let hop = 0; hop < 4; hop++) {
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
        throw Error('Invalid URL');
      const hostname = url.hostname.replace(/^\[|\]$/g, '');
      if (
        hostname === 'localhost' ||
        hostname.endsWith('.localhost') ||
        hostname.endsWith('.local') ||
        hostname === 'metadata.google.internal'
      )
        throw Error('Private hostname');
      const addresses = isIP(hostname)
        ? [{ address: hostname, family: isIP(hostname) }]
        : await Promise.race([
            lookup(hostname, { all: true, verbatim: true }),
            new Promise<never>((_, reject) => {
              if (abort.signal.aborted) reject(Error('timeout'));
              else
                abort.signal.addEventListener('abort', () => reject(Error('timeout')), {
                  once: true,
                });
            }),
          ]);
      if (!addresses.length || addresses.some((a) => !isPublicCrawlAddress(a.address)))
        throw Error('Private address');
      abort.signal.throwIfAborted();
      const target = addresses[0];
      if (!target) throw Error('Private address');
      const result = await new Promise<{ html?: string; redirect?: string }>((resolve, reject) => {
        const req = (url.protocol === 'https:' ? httpsRequest : httpRequest)(
          url,
          {
            signal: abort.signal,
            headers: {
              'User-Agent': 'SiteAuto-ChatbotCrawler/2.0',
              Accept: 'text/html,text/plain,application/xhtml+xml',
            },
            // Pin the validated address to prevent DNS rebinding between lookup and connect.
            lookup: ((_host: string, options: any, cb: any) =>
              options.all
                ? cb(null, [{ address: target.address, family: target.family }])
                : cb(null, target.address, target.family)) as any,
          },
          (res) => {
            if (res.statusCode && [301, 302, 303, 307, 308].includes(res.statusCode)) {
              res.resume();
              resolve({ redirect: res.headers.location });
              return;
            }
            if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
              res.resume();
              reject(Error('HTTP error'));
              return;
            }
            if (
              !/^(text\/(html|plain)|application\/xhtml\+xml)(;|$)/i.test(
                res.headers['content-type'] || '',
              )
            ) {
              res.resume();
              reject(Error('Unsupported content'));
              return;
            }
            let size = 0;
            const chunks: Buffer[] = [];
            res.on('data', (chunk) => {
              size += chunk.length;
              if (size > 2 * 1024 * 1024) req.destroy(Error('Response too large'));
              else chunks.push(Buffer.from(chunk));
            });
            res.on('end', () => resolve({ html: Buffer.concat(chunks).toString('utf8') }));
            res.on('error', reject);
          },
        );
        req.on('error', reject);
        req.end();
      });
      if (result.html !== undefined) return { url: url.href, html: result.html };
      if (!result.redirect) throw Error('Invalid redirect');
      url = new URL(result.redirect, url);
    }
    throw Error('Too many redirects');
  } catch {
    throw new BadRequestException(
      'Không thể thu thập URL. Chỉ hỗ trợ trang văn bản công khai, tối đa 2 MB và 12 giây.',
    );
  } finally {
    clearTimeout(timer);
  }
}
