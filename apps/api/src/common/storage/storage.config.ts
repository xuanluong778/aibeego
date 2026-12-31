import { BadRequestException } from '@nestjs/common';
import { join, resolve } from 'node:path';
import { normalizeCdnOrigin } from '@marketingspa/shared';
import type { StorageDriver } from './storage.types';

export type UnifiedStorageConfig = {
  driver: StorageDriver;
  envPrefix: string;
  localUploadsDir: string;
  s3Endpoint: string;
  s3Region: string;
  s3AccessKeyId: string;
  s3SecretAccessKey: string;
  s3ForcePathStyle: boolean;
  publicBucket: string;
  privateBucket: string;
  publicCdnUrl: string;
  privateUrlTtlSeconds: number;
  connectTimeoutMs: number;
  requestTimeoutMs: number;
  maxRetries: number;
  retryBaseDelayMs: number;
  maxConcurrentUploads: number;
  softDeleteGraceDays: number;
  softDeletePurgeEnabled: boolean;
  softDeletePurgeIntervalMs: number;
};

const VALID_DRIVERS = new Set<StorageDriver>(['local', 'b2', 'r2']);
const SAFE_SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
  name: string,
): number {
  if (!raw?.trim()) return fallback;
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`Invalid ${name}: expected integer in [${min}, ${max}]`);
  }
  return n;
}

export function loadUnifiedStorageConfig(
  env: NodeJS.ProcessEnv = process.env,
): UnifiedStorageConfig {
  const rawDriver = (env.STORAGE_DRIVER?.trim().toLowerCase() || 'local') as StorageDriver;
  if (!VALID_DRIVERS.has(rawDriver)) {
    throw new Error(
      `Invalid STORAGE_DRIVER="${env.STORAGE_DRIVER}". Allowed values: local, b2, r2`,
    );
  }

  const rawPrefix = (
    env.STORAGE_ENV_PREFIX?.trim().toLowerCase() || (env.NODE_ENV === 'production' ? 'prod' : 'dev')
  ).replace(/^\/+|\/+$/g, '');
  if (!SAFE_SEGMENT_RE.test(rawPrefix)) {
    throw new Error(`Invalid STORAGE_ENV_PREFIX="${rawPrefix}"`);
  }

  const localUploadsDir = env.STORAGE_LOCAL_UPLOADS_DIR?.trim()
    ? resolve(env.STORAGE_LOCAL_UPLOADS_DIR.trim())
    : join(process.cwd(), 'uploads');

  const s3Endpoint = (env.STORAGE_S3_ENDPOINT || '').trim().replace(/\/+$/, '');
  const s3Region =
    (env.STORAGE_S3_REGION || '').trim() || (rawDriver === 'r2' ? 'auto' : 'us-west-004');
  const s3AccessKeyId = (env.STORAGE_S3_ACCESS_KEY_ID || '').trim();
  const s3SecretAccessKey = (env.STORAGE_S3_SECRET_ACCESS_KEY || '').trim();
  const forcePathRaw = (env.STORAGE_S3_FORCE_PATH_STYLE || 'true').trim().toLowerCase();
  if (!['true', 'false', '1', '0'].includes(forcePathRaw)) {
    throw new Error('Invalid STORAGE_S3_FORCE_PATH_STYLE: expected true or false');
  }
  const s3ForcePathStyle = forcePathRaw === 'true' || forcePathRaw === '1';

  const publicBucket = (env.STORAGE_PUBLIC_BUCKET || '').trim();
  const privateBucket = (env.STORAGE_PRIVATE_BUCKET || '').trim();
  const publicCdnUrl = (env.STORAGE_PUBLIC_CDN_URL || '').trim().replace(/\/+$/, '');
  const privateUrlTtlSeconds = parsePositiveInt(
    env.STORAGE_PRIVATE_URL_TTL_SECONDS,
    300,
    30,
    86400,
    'STORAGE_PRIVATE_URL_TTL_SECONDS',
  );
  const connectTimeoutMs = parsePositiveInt(
    env.STORAGE_CONNECT_TIMEOUT_MS,
    5000,
    500,
    30000,
    'STORAGE_CONNECT_TIMEOUT_MS',
  );
  const requestTimeoutMs = parsePositiveInt(
    env.STORAGE_REQUEST_TIMEOUT_MS,
    20000,
    1000,
    120000,
    'STORAGE_REQUEST_TIMEOUT_MS',
  );
  const maxRetries = parsePositiveInt(
    env.STORAGE_S3_MAX_RETRIES,
    3,
    0,
    5,
    'STORAGE_S3_MAX_RETRIES',
  );
  const retryBaseDelayMs = parsePositiveInt(
    env.STORAGE_S3_RETRY_BASE_MS,
    250,
    10,
    5000,
    'STORAGE_S3_RETRY_BASE_MS',
  );
  const maxConcurrentUploads = parsePositiveInt(
    env.STORAGE_MAX_CONCURRENT_UPLOADS,
    4,
    1,
    16,
    'STORAGE_MAX_CONCURRENT_UPLOADS',
  );
  const softDeleteGraceDays = parsePositiveInt(
    env.STORAGE_SOFT_DELETE_GRACE_DAYS,
    14,
    1,
    90,
    'STORAGE_SOFT_DELETE_GRACE_DAYS',
  );
  const softDeletePurgeEnabled =
    (env.STORAGE_PURGE_JOB_ENABLED || 'true').trim().toLowerCase() !== 'false';
  const softDeletePurgeIntervalMs = parsePositiveInt(
    env.STORAGE_PURGE_INTERVAL_MS,
    3600000,
    60000,
    86400000,
    'STORAGE_PURGE_INTERVAL_MS',
  );

  if (rawDriver === 'b2' || rawDriver === 'r2') {
    const missing: string[] = [];
    if (!s3Endpoint) missing.push('STORAGE_S3_ENDPOINT');
    if (!s3AccessKeyId) missing.push('STORAGE_S3_ACCESS_KEY_ID');
    if (!s3SecretAccessKey) missing.push('STORAGE_S3_SECRET_ACCESS_KEY');
    if (!publicBucket) missing.push('STORAGE_PUBLIC_BUCKET');
    if (!privateBucket) missing.push('STORAGE_PRIVATE_BUCKET');
    if (missing.length > 0) {
      throw new Error(
        `STORAGE_DRIVER=${rawDriver} requires missing configuration: ${missing.join(', ')}`,
      );
    }
    if (publicBucket === privateBucket) {
      throw new Error(
        'STORAGE_PUBLIC_BUCKET and STORAGE_PRIVATE_BUCKET must be strictly separated buckets',
      );
    }
    let parsedEndpoint: URL;
    try {
      parsedEndpoint = new URL(s3Endpoint);
    } catch {
      throw new Error('Invalid STORAGE_S3_ENDPOINT URL');
    }
    const allowHttpTest =
      parsedEndpoint.protocol === 'http:' &&
      ['127.0.0.1', 'localhost'].includes(parsedEndpoint.hostname) &&
      env.NODE_ENV !== 'production';
    if (parsedEndpoint.protocol !== 'https:' && !allowHttpTest) {
      throw new Error('STORAGE_S3_ENDPOINT must use HTTPS');
    }
    const allowHttpCdnTest = env.NODE_ENV !== 'production';
    if (publicCdnUrl) {
      const normalizedCdn = normalizeCdnOrigin(publicCdnUrl, {
        allowHttpLocalhost: allowHttpCdnTest,
      });
      if (!normalizedCdn) {
        throw new Error(
          'Invalid STORAGE_PUBLIC_CDN_URL: must be a clean HTTPS Cloudflare CDN origin (e.g. https://cdn-dev.aibeego.com) without path/query or raw B2/R2 host',
        );
      }
    } else if (env.NODE_ENV === 'production') {
      throw new Error(
        `STORAGE_DRIVER=${rawDriver} in production requires STORAGE_PUBLIC_CDN_URL so public bucket names never leak`,
      );
    }
  }

  return {
    driver: rawDriver,
    envPrefix: rawPrefix,
    localUploadsDir,
    s3Endpoint,
    s3Region,
    s3AccessKeyId,
    s3SecretAccessKey,
    s3ForcePathStyle,
    publicBucket,
    privateBucket,
    publicCdnUrl,
    privateUrlTtlSeconds,
    connectTimeoutMs,
    requestTimeoutMs,
    maxRetries,
    retryBaseDelayMs,
    maxConcurrentUploads,
    softDeleteGraceDays,
    softDeletePurgeEnabled,
    softDeletePurgeIntervalMs,
  };
}

/**
 * Validates and normalizes an object storage key:
 * - No leading/trailing slashes, no backslashes, no '..', no null/control bytes.
 */
export function normalizeObjectKey(rawKey: string): string {
  const raw = String(rawKey || '').trim();
  // eslint-disable-next-line no-control-regex
  if (!raw || /[\u0000-\u001f\u007f\\]/.test(raw)) {
    throw new BadRequestException('Object key không hợp lệ');
  }
  const trimmed = raw.replace(/^\/+|\/+$/g, '');
  const parts = trimmed.split('/');
  if (
    !parts.length ||
    parts.some((p) => !p || p === '.' || p === '..' || !SAFE_SEGMENT_RE.test(p))
  ) {
    throw new BadRequestException('Object key chứa phân đoạn không an toàn');
  }
  return parts.join('/');
}

export function sanitizeKeySegment(segment: string, fieldName: string): string {
  const clean = String(segment || '').trim();
  if (!SAFE_SEGMENT_RE.test(clean) || clean === '.' || clean === '..') {
    throw new BadRequestException(`Tham số ${fieldName} không hợp lệ`);
  }
  return clean;
}
