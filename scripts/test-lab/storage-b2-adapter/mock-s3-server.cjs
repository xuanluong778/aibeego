const crypto = require('node:crypto');

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function deriveSigningKey(secretAccessKey, dateStamp, region, service = 's3') {
  return hmac(hmac(hmac(hmac('AWS4' + secretAccessKey, dateStamp), region), service), 'aws4_request');
}

function encodeRfc3986(v) {
  return encodeURIComponent(v).replace(
    /[!'()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
  );
}

/**
 * In-memory S3 Signature Version 4 verifying mock transport.
 * Cryptographically verifies AWS4-HMAC-SHA256 headers, x-amz-content-sha256 payload digests,
 * and query-string presigned URLs + expiration without any external network calls.
 */
function createVerifyingMockS3(opts) {
  const { accessKeyId, secretAccessKey, region, allowedBuckets, now = () => new Date() } = opts;
  const buckets = new Map(allowedBuckets.map((b) => [b, new Map()]));
  const stats = { put: 0, get: 0, head: 0, del: 0, presignedGet: 0, authFailures: 0 };

  function xmlError(status, code, message) {
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code><Message>${message}</Message></Error>`,
      { status, headers: { 'content-type': 'application/xml' } },
    );
  }

  function verifyHeaderAuth(method, u, headers, bodyBuf) {
    const auth = headers.get('authorization') || '';
    const m =
      /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/([^/]+)\/s3\/aws4_request,\s*SignedHeaders=([^,]+),\s*Signature=([0-9a-f]{64})$/.exec(
        auth,
      );
    if (!m) return { ok: false, code: 'AccessDenied', msg: 'Missing AWS4-HMAC-SHA256 Authorization' };
    const [, credKey, dateStamp, credRegion, signedHeadersRaw, providedSig] = m;
    if (credKey !== accessKeyId || credRegion !== region) {
      return { ok: false, code: 'InvalidAccessKeyId', msg: 'Key or region mismatch' };
    }

    const amzDate = headers.get('x-amz-date') || '';
    const payloadSha = headers.get('x-amz-content-sha256') || '';
    const actualSha = sha256Hex(bodyBuf);
    if (payloadSha !== actualSha) {
      return { ok: false, status: 400, code: 'BadDigest', msg: 'x-amz-content-sha256 mismatch' };
    }

    const signedList = signedHeadersRaw.split(';');
    const canonicalHeaders = signedList
      .map((h) => {
        const val = h === 'host' ? u.host : (headers.get(h) || '').trim().replace(/\s+/g, ' ');
        return `${h}:${val}\n`;
      })
      .join('');

    const qPairs = [];
    u.searchParams.forEach((v, k) => qPairs.push([encodeRfc3986(k), encodeRfc3986(v)]));
    qPairs.sort((a, b) =>
      a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1,
    );
    const canonicalQuery = qPairs.map(([k, v]) => `${k}=${v}`).join('&');

    const canonicalReq = [
      method,
      u.pathname,
      canonicalQuery,
      canonicalHeaders,
      signedHeadersRaw,
      payloadSha,
    ].join('\n');

    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalReq)].join('\n');
    const expectedSig = crypto
      .createHmac('sha256', deriveSigningKey(secretAccessKey, dateStamp, region))
      .update(stringToSign, 'utf8')
      .digest('hex');

    if (expectedSig !== providedSig) {
      return { ok: false, code: 'SignatureDoesNotMatch', msg: 'Header signature mismatch' };
    }
    return { ok: true };
  }

  function verifyQueryPresign(method, u) {
    const alg = u.searchParams.get('X-Amz-Algorithm');
    const cred = u.searchParams.get('X-Amz-Credential') || '';
    const amzDate = u.searchParams.get('X-Amz-Date') || '';
    const expires = Number(u.searchParams.get('X-Amz-Expires') || '0');
    const signedHeaders = u.searchParams.get('X-Amz-SignedHeaders') || '';
    const providedSig = u.searchParams.get('X-Amz-Signature') || '';
    if (alg !== 'AWS4-HMAC-SHA256' || signedHeaders !== 'host' || !providedSig) {
      return { ok: false, code: 'AccessDenied', msg: 'Missing query presign fields' };
    }
    const parts = cred.split('/');
    if (parts[0] !== accessKeyId || parts[2] !== region || parts[3] !== 's3') {
      return { ok: false, code: 'InvalidAccessKeyId', msg: 'Credential mismatch' };
    }
    const dateStamp = parts[1];
    // Parse YYYYMMDDTHHMMSSZ
    const iso = amzDate.replace(
      /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,
      '$1-$2-$3T$4:$5:$6Z',
    );
    const issuedMs = Date.parse(iso);
    if (!Number.isFinite(issuedMs) || now().getTime() > issuedMs + expires * 1000) {
      return { ok: false, code: 'AccessDenied', msg: 'Request has expired' };
    }

    const qPairs = [];
    u.searchParams.forEach((v, k) => {
      if (k === 'X-Amz-Signature') return;
      qPairs.push([encodeRfc3986(k), encodeRfc3986(v)]);
    });
    qPairs.sort((a, b) =>
      a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1,
    );
    const canonicalQuery = qPairs.map(([k, v]) => `${k}=${v}`).join('&');

    const canonicalReq = [
      method,
      u.pathname,
      canonicalQuery,
      `host:${u.host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');
    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalReq)].join('\n');
    const expectedSig = crypto
      .createHmac('sha256', deriveSigningKey(secretAccessKey, dateStamp, region))
      .update(stringToSign, 'utf8')
      .digest('hex');

    if (expectedSig !== providedSig) {
      return { ok: false, code: 'SignatureDoesNotMatch', msg: 'Presigned signature mismatch' };
    }
    return { ok: true };
  }

  async function fetchImpl(urlStr, init = {}) {
    const u = new URL(urlStr);
    const method = (init.method || 'GET').toUpperCase();
    const headers = new Headers(init.headers || {});
    const bodyBuf = init.body ? Buffer.from(init.body) : Buffer.alloc(0);

    const isPresigned = u.searchParams.has('X-Amz-Algorithm');
    const authCheck = isPresigned
      ? verifyQueryPresign(method, u)
      : verifyHeaderAuth(method, u, headers, bodyBuf);
    if (!authCheck.ok) {
      stats.authFailures++;
      return xmlError(authCheck.status || 403, authCheck.code, authCheck.msg);
    }

    const segs = u.pathname.replace(/^\/+/, '').split('/');
    const bucketName = decodeURIComponent(segs[0] || '');
    const key = segs.slice(1).map(decodeURIComponent).join('/');
    const store = buckets.get(bucketName);
    if (!store) {
      return xmlError(404, 'NoSuchBucket', 'The specified bucket does not exist');
    }

    if (method === 'PUT') {
      stats.put++;
      const meta = {};
      headers.forEach((val, k) => {
        if (k.toLowerCase().startsWith('x-amz-meta-')) {
          meta[k.toLowerCase()] = val;
        }
      });
      const etag = crypto.createHash('md5').update(bodyBuf).digest('hex');
      store.set(key, {
        body: bodyBuf,
        contentType: headers.get('content-type') || 'application/octet-stream',
        cacheControl: headers.get('cache-control') || '',
        contentDisposition: headers.get('content-disposition') || '',
        sha256: sha256Hex(bodyBuf),
        etag,
        meta,
      });
      return new Response('', { status: 200, headers: { etag: `"${etag}"` } });
    }

    if (method === 'HEAD') {
      stats.head++;
      const obj = store.get(key);
      if (!obj) return new Response('', { status: 404 });
      return new Response('', {
        status: 200,
        headers: {
          'content-type': obj.contentType,
          'content-length': String(obj.body.length),
          'cache-control': obj.cacheControl,
          etag: `"${obj.etag}"`,
          ...obj.meta,
        },
      });
    }

    if (method === 'GET') {
      if (isPresigned) stats.presignedGet++;
      else stats.get++;
      const obj = store.get(key);
      if (!obj) return xmlError(404, 'NoSuchKey', 'The specified key does not exist');
      return new Response(obj.body, {
        status: 200,
        headers: {
          'content-type': u.searchParams.get('response-content-type') || obj.contentType,
          'content-length': String(obj.body.length),
          'cache-control': u.searchParams.get('response-cache-control') || obj.cacheControl,
          ...(u.searchParams.get('response-content-disposition')
            ? { 'content-disposition': u.searchParams.get('response-content-disposition') }
            : {}),
          etag: `"${obj.etag}"`,
          ...obj.meta,
        },
      });
    }

    if (method === 'DELETE') {
      stats.del++;
      store.delete(key);
      return new Response(null, { status: 204 });
    }

    return xmlError(405, 'MethodNotAllowed', method);
  }

  return { buckets, stats, fetchImpl };
}

module.exports = { createVerifyingMockS3, sha256Hex };
