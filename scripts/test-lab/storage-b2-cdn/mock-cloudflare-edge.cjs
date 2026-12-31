const http = require('node:http');

/**
 * Local Cloudflare Free Edge simulator for Prompt 3 testing.
 * Implements the exact documented rules from docs/storage-b2-cloudflare-setup.md:
 * 1. Host allowlist (`cdn-dev.aibeego.com` -> `aibeego-dev-public`, `cdn.aibeego.com` -> `aibeego-prod-public`).
 * 2. Transform Rule (URL Rewrite): only `/<env>/lp/...` (and blocks `..` traversal or direct `/file/<private-bucket>`).
 * 3. Cache Rule: caches 200 GET responses honoring Origin `Cache-Control` (`cf-cache-status: MISS` -> `HIT`, 0 origin reads on HIT).
 * 4. Transform Rule (Modify Response Header): strips `x-bz-*` and `x-amz-*`, adds `x-content-type-options: nosniff`,
 *    `cross-origin-resource-policy: cross-origin`, `access-control-allow-origin: *`.
 */
function startMockCloudflareEdge({ b2OriginFetch, hostBucketMap }) {
  const cache = new Map();
  const stats = {
    totalRequests: 0,
    cacheMiss: 0,
    cacheHit: 0,
    originFetches: 0,
    originBytesSent: 0,
    blockedPrivateOrTraversal: 0,
    rewrittenPaths: [],
  };

  const server = http.createServer(async (req, res) => {
    stats.totalRequests += 1;
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(':')[0]
      .toLowerCase();
    const rawUrl = req.url || '/';
    const pathname = rawUrl.split('?')[0] || '/';
    const rule = hostBucketMap[rawHost];

    if (!rule) {
      stats.blockedPrivateOrTraversal += 1;
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Unknown CDN host');
      return;
    }

    if (
      pathname.includes('..') ||
      pathname.includes('\\') ||
      /^\/file\//i.test(pathname) ||
      !pathname.startsWith(rule.allowedPrefix)
    ) {
      stats.blockedPrivateOrTraversal += 1;
      res.writeHead(403, {
        'content-type': 'text/plain',
        'x-content-type-options': 'nosniff',
      });
      res.end('Forbidden by Cloudflare Transform/WAF Rule');
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, HEAD, OPTIONS',
        'access-control-max-age': '86400',
      });
      res.end();
      return;
    }

    const rewrittenPath = `/file/${rule.bucket}${pathname}`;
    stats.rewrittenPaths.push(rewrittenPath);
    const cacheKey = `${rawHost}:${pathname}`;

    if (req.method === 'GET' && cache.has(cacheKey)) {
      const hit = cache.get(cacheKey);
      stats.cacheHit += 1;
      res.writeHead(hit.status, {
        ...hit.headers,
        'cf-cache-status': 'HIT',
      });
      res.end(hit.body);
      return;
    }

    stats.cacheMiss += 1;
    stats.originFetches += 1;

    // Fetch from Backblaze B2 origin using Friendly-URL rewritten `/file/<bucket>/<key>` path
    const objectKey = pathname.replace(/^\/+/, '');
    const upstream = await b2OriginFetch(rule.bucket, objectKey, req.method || 'GET');
    if (upstream.status !== 200) {
      res.writeHead(upstream.status, {
        'content-type': upstream.headers['content-type'] || 'application/xml',
        'cf-cache-status': 'DYNAMIC',
        'x-content-type-options': 'nosniff',
      });
      res.end(upstream.body);
      return;
    }

    // Apply Cloudflare Modify Response Header Rule (strip x-bz-* and x-amz-*, add security + CORS headers)
    const cleanHeaders = {};
    for (const [k, v] of Object.entries(upstream.headers)) {
      const lk = k.toLowerCase();
      if (lk.startsWith('x-bz-') || lk.startsWith('x-amz-')) continue;
      cleanHeaders[lk] = v;
    }
    cleanHeaders['x-content-type-options'] = 'nosniff';
    cleanHeaders['cross-origin-resource-policy'] = 'cross-origin';
    cleanHeaders['access-control-allow-origin'] = '*';
    cleanHeaders['access-control-allow-methods'] = 'GET, HEAD, OPTIONS';

    const bodyBuf = Buffer.isBuffer(upstream.body)
      ? upstream.body
      : Buffer.from(upstream.body || '');
    stats.originBytesSent += bodyBuf.length;

    const cc = String(cleanHeaders['cache-control'] || '').toLowerCase();
    if (req.method === 'GET' && cc.includes('public') && cc.includes('max-age=')) {
      cache.set(cacheKey, {
        status: 200,
        headers: cleanHeaders,
        body: bodyBuf,
      });
    }

    res.writeHead(200, {
      ...cleanHeaders,
      'cf-cache-status': 'MISS',
    });
    res.end(req.method === 'HEAD' ? undefined : bodyBuf);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        origin: `http://127.0.0.1:${addr.port}`,
        stats,
        close: () =>
          new Promise((done) => {
            server.close(() => done());
          }),
      });
    });
  });
}

module.exports = { startMockCloudflareEdge };
