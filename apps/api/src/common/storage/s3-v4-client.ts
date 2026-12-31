import { createHash, createHmac } from 'node:crypto';
import { Readable } from 'node:stream';

const EMPTY_PAYLOAD_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

export type S3FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type S3TelemetryEvent = {
  operation: 'PUT' | 'GET' | 'HEAD' | 'DELETE';
  bucket: string;
  objectKey: string;
  attempt: number;
  maxAttempts: number;
  statusCode?: number;
  errorCode?: string;
  retryable: boolean;
  willRetry: boolean;
  delayMs?: number;
  elapsedMs: number;
  message?: string;
};

export type S3V4ClientOptions = {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle?: boolean;
  connectTimeoutMs?: number;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchImpl?: S3FetchLike;
  now?: () => Date;
  sleepImpl?: (ms: number) => Promise<void>;
  randomImpl?: () => number;
  onTelemetry?: (event: S3TelemetryEvent) => void;
};

export class S3StorageError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'S3StorageError';
  }
}

export function sha256Hex(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

export function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase(),
  );
}

function encodeUriPath(pathname: string): string {
  return pathname
    .split('/')
    .map((seg) => encodeRfc3986(seg))
    .join('/');
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso, // YYYYMMDDTHHMMSSZ
    dateStamp: iso.slice(0, 8), // YYYYMMDD
  };
}

function deriveSigningKey(
  secretAccessKey: string,
  dateStamp: string,
  region: string,
  service = 's3',
): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

function buildCanonicalQueryString(params: Array<[string, string]>): string {
  const encoded = params.map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)] as const);
  encoded.sort((a, b) =>
    a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1,
  );
  return encoded.map(([k, v]) => `${k}=${v}`).join('&');
}

function sanitizeMetaKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-');
}

function sanitizeMetaValue(val: string): string {
  // Strip CR/LF and encode non-printable / non-ASCII safely so SigV4 canonical headers match HTTP wire bytes.
  const clean = String(val)
    .replace(/[\r\n]+/g, ' ')
    .trim();
  return /^[\x20-\x7e]*$/.test(clean) ? clean : encodeRfc3986(clean);
}

const RETRYABLE_HTTP_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRYABLE_ERR_CODE_RE =
  /^(?:ECONNRESET|ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EPIPE|EHOSTUNREACH|ENETUNREACH|UND_ERR_)/i;

function isRetryableNetworkError(err: unknown): {
  retryable: boolean;
  isTimeout: boolean;
  code: string;
} {
  if (!err || typeof err !== 'object') {
    return { retryable: false, isTimeout: false, code: 'UNKNOWN_ERROR' };
  }
  const e = err as { name?: string; code?: string; message?: string; cause?: unknown };
  const causeCode =
    e.cause && typeof e.cause === 'object' ? (e.cause as { code?: string }).code : undefined;
  const code = String(causeCode || e.code || e.name || 'UNKNOWN_ERROR');
  const msg = String(e.message || '');
  const isTimeout =
    e.name === 'AbortError' || e.name === 'TimeoutError' || /timeout|aborted/i.test(msg);
  if (isTimeout) {
    return { retryable: true, isTimeout: true, code: 'TimeoutError' };
  }
  const retryable =
    RETRYABLE_ERR_CODE_RE.test(code) ||
    e.name === 'TypeError' ||
    /fetch failed|network|socket|econnreset|etimedout/i.test(msg);
  return { retryable, isTimeout: false, code };
}

/**
 * Lightweight, dependency-free AWS Signature Version 4 S3 SDK Client.
 * Fully compatible with Backblaze B2 S3-Compatible API, Cloudflare R2, AWS S3, and MinIO.
 */
export class S3V4Client {
  private readonly baseUrl: URL;
  private readonly forcePathStyle: boolean;
  private readonly connectTimeoutMs: number;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly fetchFn: S3FetchLike;
  private readonly clock: () => Date;
  private readonly sleepFn: (ms: number) => Promise<void>;
  private readonly randomFn: () => number;
  private readonly onTelemetry?: (event: S3TelemetryEvent) => void;

  constructor(private readonly opts: S3V4ClientOptions) {
    this.baseUrl = new URL(opts.endpoint);
    this.forcePathStyle = opts.forcePathStyle !== false;
    this.connectTimeoutMs = opts.connectTimeoutMs ?? 5000;
    this.timeoutMs = opts.timeoutMs ?? 20000;
    this.maxRetries = Math.max(0, Math.min(5, opts.maxRetries ?? 3));
    this.retryBaseDelayMs = Math.max(10, Math.min(5000, opts.retryBaseDelayMs ?? 250));
    this.fetchFn = opts.fetchImpl ?? ((input, init) => fetch(input, init));
    this.clock = opts.now ?? (() => new Date());
    this.sleepFn = opts.sleepImpl ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.randomFn = opts.randomImpl ?? (() => Math.random());
    this.onTelemetry = opts.onTelemetry;
  }

  private backoffDelayMs(attempt: number, retryAfterHeader?: string | null): number {
    const parsedAfter = Number(String(retryAfterHeader || '').trim());
    if (Number.isFinite(parsedAfter) && parsedAfter > 0) {
      return Math.min(10000, Math.max(this.retryBaseDelayMs, Math.round(parsedAfter * 1000)));
    }
    const exp = Math.min(10000, this.retryBaseDelayMs * Math.pow(2, attempt - 1));
    const jitterFactor = 0.5 + 0.5 * Math.max(0, Math.min(1, this.randomFn()));
    return Math.max(1, Math.round(exp * jitterFactor));
  }

  private resolveTarget(
    bucket: string,
    objectKey: string,
  ): {
    origin: string;
    host: string;
    canonicalUri: string;
  } {
    const cleanKey = objectKey.replace(/^\/+/, '');
    const basePrefix = this.baseUrl.pathname.replace(/\/+$/, '');
    if (this.forcePathStyle) {
      const rawPath = `${basePrefix}/${bucket}/${cleanKey}`;
      return {
        origin: this.baseUrl.origin,
        host: this.baseUrl.host,
        canonicalUri: encodeUriPath(rawPath),
      };
    }
    const vhost = `${bucket}.${this.baseUrl.host}`;
    const rawPath = `${basePrefix}/${cleanKey}`;
    return {
      origin: `${this.baseUrl.protocol}//${vhost}`,
      host: vhost,
      canonicalUri: encodeUriPath(rawPath),
    };
  }

  private signHeaders(params: {
    method: 'PUT' | 'GET' | 'HEAD' | 'DELETE';
    host: string;
    canonicalUri: string;
    queryParams?: Array<[string, string]>;
    payloadSha256: string;
    extraHeaders?: Record<string, string>;
  }): { urlPathAndQuery: string; requestHeaders: Record<string, string> } {
    const { amzDate, dateStamp } = formatAmzDate(this.clock());
    const canonicalQuery = buildCanonicalQueryString(params.queryParams ?? []);

    const headerMap = new Map<string, string>();
    headerMap.set('host', params.host);
    headerMap.set('x-amz-content-sha256', params.payloadSha256);
    headerMap.set('x-amz-date', amzDate);

    for (const [rawKey, rawVal] of Object.entries(params.extraHeaders ?? {})) {
      if (rawVal === undefined || rawVal === '') continue;
      headerMap.set(rawKey.toLowerCase(), rawVal.trim().replace(/\s+/g, ' '));
    }

    const sortedKeys = [...headerMap.keys()].sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headerMap.get(k)}\n`).join('');
    const signedHeaders = sortedKeys.join(';');

    const canonicalRequest = [
      params.method,
      params.canonicalUri,
      canonicalQuery,
      canonicalHeaders,
      signedHeaders,
      params.payloadSha256,
    ].join('\n');

    const credentialScope = `${dateStamp}/${this.opts.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signingKey = deriveSigningKey(this.opts.secretAccessKey, dateStamp, this.opts.region);
    const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

    const authorization =
      `AWS4-HMAC-SHA256 Credential=${this.opts.accessKeyId}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const requestHeaders: Record<string, string> = {};
    for (const [k, v] of headerMap.entries()) {
      // Node fetch/undici sets Host automatically from URL.
      if (k === 'host') continue;
      requestHeaders[k] = v;
    }
    requestHeaders['authorization'] = authorization;

    const urlPathAndQuery = canonicalQuery
      ? `${params.canonicalUri}?${canonicalQuery}`
      : params.canonicalUri;
    return { urlPathAndQuery, requestHeaders };
  }

  private async request(
    method: 'PUT' | 'GET' | 'HEAD' | 'DELETE',
    bucket: string,
    objectKey: string,
    options: {
      body?: Buffer;
      payloadSha256?: string;
      headers?: Record<string, string>;
    } = {},
  ): Promise<Response> {
    const target = this.resolveTarget(bucket, objectKey);
    const payloadSha256 =
      options.payloadSha256 ?? (options.body ? sha256Hex(options.body) : EMPTY_PAYLOAD_SHA256);
    const maxAttempts = this.maxRetries + 1;
    const perAttemptTimeoutMs =
      method === 'HEAD' || method === 'DELETE'
        ? Math.min(this.timeoutMs, Math.max(this.connectTimeoutMs, 5000))
        : this.timeoutMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      // Re-sign headers on every attempt so x-amz-date stays fresh after exponential backoff.
      const { urlPathAndQuery, requestHeaders } = this.signHeaders({
        method,
        host: target.host,
        canonicalUri: target.canonicalUri,
        payloadSha256,
        extraHeaders: options.headers,
      });

      const started = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), perAttemptTimeoutMs);
      try {
        const res = await this.fetchFn(`${target.origin}${urlPathAndQuery}`, {
          method,
          headers: requestHeaders,
          body: options.body ? new Uint8Array(options.body) : undefined,
          signal: controller.signal,
        });
        clearTimeout(timer);

        const elapsedMs = Date.now() - started;
        if (RETRYABLE_HTTP_STATUS.has(res.status)) {
          const willRetry = attempt < maxAttempts;
          const delayMs = willRetry
            ? this.backoffDelayMs(attempt, res.headers.get('retry-after'))
            : undefined;
          this.onTelemetry?.({
            operation: method,
            bucket,
            objectKey,
            attempt,
            maxAttempts,
            statusCode: res.status,
            retryable: true,
            willRetry,
            delayMs,
            elapsedMs,
          });
          if (willRetry) {
            await res.body?.cancel?.().catch(() => undefined);
            await this.sleepFn(delayMs!);
            continue;
          }
          return res;
        }

        if (
          res.status >= 400 &&
          !(res.status === 404 && (method === 'HEAD' || method === 'DELETE'))
        ) {
          this.onTelemetry?.({
            operation: method,
            bucket,
            objectKey,
            attempt,
            maxAttempts,
            statusCode: res.status,
            retryable: false,
            willRetry: false,
            elapsedMs,
          });
        }
        return res;
      } catch (err) {
        clearTimeout(timer);
        const elapsedMs = Date.now() - started;
        const info = isRetryableNetworkError(err);
        const willRetry = info.retryable && attempt < maxAttempts;
        const delayMs = willRetry ? this.backoffDelayMs(attempt) : undefined;
        this.onTelemetry?.({
          operation: method,
          bucket,
          objectKey,
          attempt,
          maxAttempts,
          statusCode: info.isTimeout ? 504 : 503,
          errorCode: info.code,
          retryable: info.retryable,
          willRetry,
          delayMs,
          elapsedMs,
          message: err instanceof Error ? err.message : String(err),
        });
        if (willRetry) {
          await this.sleepFn(delayMs!);
          continue;
        }
        const detail = info.isTimeout
          ? `S3 ${method} timed out after ${perAttemptTimeoutMs}ms`
          : `S3 ${method} network error (${info.code})`;
        throw new S3StorageError(detail, info.isTimeout ? 504 : 503, info.code);
      }
    }
    throw new S3StorageError(`S3 ${method} exhausted retries`, 503, 'ServiceUnavailable');
  }

  private extractMetadata(headers: Headers): Record<string, string> {
    const meta: Record<string, string> = {};
    headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower.startsWith('x-amz-meta-')) {
        meta[lower.slice('x-amz-meta-'.length)] = value;
      }
    });
    return meta;
  }

  private async throwResponseError(op: string, res: Response): Promise<never> {
    const xml = await res.text().catch(() => '');
    const codeMatch = /<Code>([^<]+)<\/Code>/i.exec(xml);
    const msgMatch = /<Message>([^<]+)<\/Message>/i.exec(xml);
    const code = codeMatch?.[1]?.trim();
    const detail = msgMatch?.[1]?.trim() || res.statusText || 'S3 error';
    throw new S3StorageError(
      `S3 ${op} failed (${res.status}${code ? ` ${code}` : ''}): ${detail}`,
      res.status,
      code,
    );
  }

  async putObject(params: {
    bucket: string;
    key: string;
    body: Buffer;
    contentType: string;
    cacheControl?: string;
    contentDisposition?: string;
    sha256?: string;
    metadata?: Record<string, string>;
  }): Promise<{ etag?: string; sha256: string }> {
    const computedSha = sha256Hex(params.body);
    if (params.sha256 && params.sha256.toLowerCase() !== computedSha) {
      throw new S3StorageError('Checksum SHA-256 mismatch before S3 PutObject', 400, 'BadDigest');
    }

    const headers: Record<string, string> = {
      'content-type': params.contentType || 'application/octet-stream',
      'content-length': String(params.body.length),
    };
    if (params.cacheControl) headers['cache-control'] = params.cacheControl;
    if (params.contentDisposition) headers['content-disposition'] = params.contentDisposition;
    for (const [k, v] of Object.entries(params.metadata ?? {})) {
      const mk = sanitizeMetaKey(k);
      if (mk && v !== undefined && v !== '') {
        headers[`x-amz-meta-${mk}`] = sanitizeMetaValue(v);
      }
    }

    const res = await this.request('PUT', params.bucket, params.key, {
      body: params.body,
      payloadSha256: computedSha,
      headers,
    });
    if (!res.ok) {
      await this.throwResponseError('PutObject', res);
    }
    const etag = res.headers.get('etag')?.replace(/^"|"$/g, '') || undefined;
    return { etag, sha256: computedSha };
  }

  async getObject(
    bucket: string,
    key: string,
  ): Promise<{
    body: Buffer;
    stream: Readable;
    contentType: string;
    sizeBytes: number;
    etag?: string;
    metadata: Record<string, string>;
  }> {
    const res = await this.request('GET', bucket, key);
    if (!res.ok) {
      await this.throwResponseError('GetObject', res);
    }
    const arrayBuf = await res.arrayBuffer();
    const body = Buffer.from(arrayBuf);
    return {
      body,
      stream: Readable.from(body),
      contentType: res.headers.get('content-type') || 'application/octet-stream',
      sizeBytes: body.length,
      etag: res.headers.get('etag')?.replace(/^"|"$/g, '') || undefined,
      metadata: this.extractMetadata(res.headers),
    };
  }

  async headObject(
    bucket: string,
    key: string,
  ): Promise<{
    exists: boolean;
    sizeBytes?: number;
    contentType?: string;
    etag?: string;
    metadata?: Record<string, string>;
  }> {
    const res = await this.request('HEAD', bucket, key);
    if (res.status === 404) {
      return { exists: false };
    }
    if (!res.ok) {
      await this.throwResponseError('HeadObject', res);
    }
    const rawLen = res.headers.get('content-length');
    return {
      exists: true,
      sizeBytes: rawLen !== null ? Number(rawLen) : undefined,
      contentType: res.headers.get('content-type') || undefined,
      etag: res.headers.get('etag')?.replace(/^"|"$/g, '') || undefined,
      metadata: this.extractMetadata(res.headers),
    };
  }

  async deleteObject(bucket: string, key: string): Promise<void> {
    const res = await this.request('DELETE', bucket, key);
    if (res.status === 404 || res.status === 204 || res.ok) {
      return;
    }
    await this.throwResponseError('DeleteObject', res);
  }

  createPresignedGetUrl(params: {
    bucket: string;
    key: string;
    expiresInSeconds?: number;
    responseContentDisposition?: string;
    responseContentType?: string;
    responseCacheControl?: string;
  }): { url: string; expiresAt: string } {
    const expires = Math.min(604800, Math.max(1, Math.floor(params.expiresInSeconds ?? 300)));
    const now = this.clock();
    const { amzDate, dateStamp } = formatAmzDate(now);
    const target = this.resolveTarget(params.bucket, params.key);
    const credentialScope = `${dateStamp}/${this.opts.region}/s3/aws4_request`;

    const queryPairs: Array<[string, string]> = [
      ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
      ['X-Amz-Credential', `${this.opts.accessKeyId}/${credentialScope}`],
      ['X-Amz-Date', amzDate],
      ['X-Amz-Expires', String(expires)],
      ['X-Amz-SignedHeaders', 'host'],
    ];
    if (params.responseContentDisposition) {
      queryPairs.push(['response-content-disposition', params.responseContentDisposition]);
    }
    if (params.responseContentType) {
      queryPairs.push(['response-content-type', params.responseContentType]);
    }
    if (params.responseCacheControl) {
      queryPairs.push(['response-cache-control', params.responseCacheControl]);
    }

    const canonicalQuery = buildCanonicalQueryString(queryPairs);
    const canonicalRequest = [
      'GET',
      target.canonicalUri,
      canonicalQuery,
      `host:${target.host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signingKey = deriveSigningKey(this.opts.secretAccessKey, dateStamp, this.opts.region);
    const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

    const expiresAt = new Date(now.getTime() + expires * 1000).toISOString();
    return {
      url: `${target.origin}${target.canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`,
      expiresAt,
    };
  }
}
