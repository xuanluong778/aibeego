import { NotFoundException } from '@nestjs/common';
import { buildCdnPublicUrl } from '@marketingspa/shared';
import { normalizeObjectKey, type UnifiedStorageConfig } from './storage.config';
import {
  S3StorageError,
  S3V4Client,
  type S3FetchLike,
  type S3TelemetryEvent,
} from './s3-v4-client';
import type {
  GetStorageObjectResult,
  HeadStorageObjectResult,
  PresignReadInput,
  PutStorageObjectInput,
  PutStorageObjectResult,
  StorageAdapter,
  StorageVisibility,
} from './storage.types';

const DEFAULT_PUBLIC_CACHE_CONTROL = 'public, max-age=31536000, immutable';
const DEFAULT_PRIVATE_CACHE_CONTROL = 'private, no-store';

export class S3CompatibleStorageAdapter implements StorageAdapter {
  readonly driver: 'b2' | 'r2';
  private readonly client: S3V4Client;

  constructor(
    private readonly config: UnifiedStorageConfig,
    opts?: {
      fetchImpl?: S3FetchLike;
      now?: () => Date;
      sleepImpl?: (ms: number) => Promise<void>;
      randomImpl?: () => number;
      onTelemetry?: (event: S3TelemetryEvent) => void;
    },
  ) {
    if (config.driver !== 'b2' && config.driver !== 'r2') {
      throw new Error(`S3CompatibleStorageAdapter requires b2 or r2 driver (got ${config.driver})`);
    }
    this.driver = config.driver;
    this.client = new S3V4Client({
      endpoint: config.s3Endpoint,
      region: config.s3Region,
      accessKeyId: config.s3AccessKeyId,
      secretAccessKey: config.s3SecretAccessKey,
      forcePathStyle: config.s3ForcePathStyle,
      connectTimeoutMs: config.connectTimeoutMs,
      timeoutMs: config.requestTimeoutMs,
      maxRetries: config.maxRetries,
      retryBaseDelayMs: config.retryBaseDelayMs,
      fetchImpl: opts?.fetchImpl,
      now: opts?.now,
      sleepImpl: opts?.sleepImpl,
      randomImpl: opts?.randomImpl,
      onTelemetry: opts?.onTelemetry,
    });
  }

  private bucketFor(visibility: StorageVisibility): string {
    return visibility === 'public' ? this.config.publicBucket : this.config.privateBucket;
  }

  buildPublicUrl(normalizedKey: string): string {
    if (this.config.publicCdnUrl) {
      return buildCdnPublicUrl(this.config.publicCdnUrl, normalizedKey, {
        allowHttpLocalhost: process.env.NODE_ENV !== 'production',
      });
    }
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'STORAGE_PUBLIC_CDN_URL must be configured in production so B2/R2 bucket names never leak',
      );
    }
    const encodedKey = normalizedKey
      .split('/')
      .map((s) => encodeURIComponent(s))
      .join('/');
    // Fallback only when STORAGE_PUBLIC_CDN_URL is intentionally omitted in isolated mock tests:
    // never used in production or staging where cdn.aibeego.com / cdn-dev.aibeego.com is configured.
    return `${this.config.s3Endpoint}/${encodeURIComponent(this.config.publicBucket)}/${encodedKey}`;
  }

  async putObject(input: PutStorageObjectInput): Promise<PutStorageObjectResult> {
    const normalizedKey = normalizeObjectKey(input.objectKey);
    const bucket = this.bucketFor(input.visibility);
    const cacheControl =
      input.cacheControl ??
      (input.visibility === 'public'
        ? DEFAULT_PUBLIC_CACHE_CONTROL
        : DEFAULT_PRIVATE_CACHE_CONTROL);
    const contentDisposition =
      input.contentDisposition ?? (input.visibility === 'public' ? 'inline' : undefined);

    const { etag, sha256 } = await this.client.putObject({
      bucket,
      key: normalizedKey,
      body: input.body,
      contentType: input.contentType,
      cacheControl,
      contentDisposition,
      sha256: input.sha256,
      metadata: input.metadata,
    });

    return {
      driver: this.driver,
      bucket,
      objectKey: normalizedKey,
      sizeBytes: input.body.length,
      sha256,
      etag,
      publicUrl: input.visibility === 'public' ? this.buildPublicUrl(normalizedKey) : null,
    };
  }

  async getObject(
    visibility: StorageVisibility,
    objectKey: string,
  ): Promise<GetStorageObjectResult> {
    const normalizedKey = normalizeObjectKey(objectKey);
    const bucket = this.bucketFor(visibility);
    try {
      return await this.client.getObject(bucket, normalizedKey);
    } catch (err) {
      if (err instanceof S3StorageError && err.statusCode === 404) {
        throw new NotFoundException('File không tồn tại trên kho lưu trữ đám mây');
      }
      throw err;
    }
  }

  async headObject(
    visibility: StorageVisibility,
    objectKey: string,
  ): Promise<HeadStorageObjectResult> {
    const normalizedKey = normalizeObjectKey(objectKey);
    const bucket = this.bucketFor(visibility);
    return this.client.headObject(bucket, normalizedKey);
  }

  async deleteObject(visibility: StorageVisibility, objectKey: string): Promise<void> {
    const normalizedKey = normalizeObjectKey(objectKey);
    const bucket = this.bucketFor(visibility);
    await this.client.deleteObject(bucket, normalizedKey);
  }

  async createPresignedReadUrl(
    input: PresignReadInput,
  ): Promise<{ url: string; expiresAt: string }> {
    const normalizedKey = normalizeObjectKey(input.objectKey);
    return this.client.createPresignedGetUrl({
      bucket: this.config.privateBucket,
      key: normalizedKey,
      expiresInSeconds: input.expiresInSeconds ?? this.config.privateUrlTtlSeconds,
      responseContentDisposition: input.responseContentDisposition,
      responseContentType: input.responseContentType,
      responseCacheControl: input.responseCacheControl ?? DEFAULT_PRIVATE_CACHE_CONTROL,
    });
  }
}
