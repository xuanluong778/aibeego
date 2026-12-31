import { existsSync } from 'node:fs';
import {
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PrismaClient } from '@marketingspa/database';
import { buildCdnPublicUrl, isRawStorageProviderUrl } from '@marketingspa/shared';
import { writeManagedPlanObject } from '../uploads/plan-storage';
import { redactLogText } from '../utils/redact-log.util';
import { LocalStorageAdapter } from './local-storage.adapter';
import { S3CompatibleStorageAdapter } from './s3-storage.adapter';
import { S3StorageError, sha256Hex, type S3FetchLike, type S3TelemetryEvent } from './s3-v4-client';
import {
  loadUnifiedStorageConfig,
  normalizeObjectKey,
  sanitizeKeySegment,
  type UnifiedStorageConfig,
} from './storage.config';
import type {
  GetStorageObjectResult,
  HeadStorageObjectResult,
  PresignReadInput,
  PutStorageObjectResult,
  StorageAdapter,
  StorageDriver,
  StorageModuleScope,
  StorageVisibility,
} from './storage.types';

export type RecordOrganizationAssetParams = {
  organizationId: string;
  uploadedById?: string | null;
  visibility: StorageVisibility;
  module: StorageModuleScope;
  purpose: string;
  entityId?: string | null;
  objectKey: string;
  body: Buffer;
  contentType: string;
  originalName: string;
  width?: number | null;
  height?: number | null;
  cacheControl?: string;
  contentDisposition?: string;
  thumbnail?: {
    body: Buffer;
    contentType: string;
    width?: number | null;
    height?: number | null;
  } | null;
};

export type StorageOpsAlert = {
  at: string;
  severity: 'warn' | 'error';
  category: '403' | '404' | '429' | '5xx' | 'network' | 'concurrency';
  operation: string;
  statusCode?: number;
  errorCode?: string;
  attempt?: number;
  maxAttempts?: number;
  willRetry?: boolean;
  organizationId?: string;
  objectKey?: string;
  message: string;
};

export type StorageServiceHooks = {
  fetchImpl?: S3FetchLike;
  now?: () => Date;
  sleepImpl?: (ms: number) => Promise<void>;
  randomImpl?: () => number;
  onTelemetry?: (event: S3TelemetryEvent) => void;
  onAlert?: (alert: StorageOpsAlert) => void;
};

@Injectable()
export class StorageService {
  readonly config: UnifiedStorageConfig;
  private readonly logger = new Logger(StorageService.name);
  private readonly primaryAdapter: StorageAdapter;
  private readonly localFallbackAdapter: LocalStorageAdapter;
  private readonly onAlert?: (alert: StorageOpsAlert) => void;
  private readonly nowFn: () => Date;
  private inFlightOps = 0;
  private readonly waitQueue: Array<{ resolve: () => void }> = [];
  private readonly opsCounters = {
    status403: 0,
    status404: 0,
    status429: 0,
    status5xx: 0,
    networkErrors: 0,
    retries: 0,
    concurrencyRejections: 0,
  };
  private readonly recentAlerts: StorageOpsAlert[] = [];

  constructor(customEnv?: NodeJS.ProcessEnv, testHooks?: StorageServiceHooks) {
    this.config = loadUnifiedStorageConfig(customEnv ?? process.env);
    this.onAlert = testHooks?.onAlert;
    this.nowFn = testHooks?.now ?? (() => new Date());
    this.localFallbackAdapter = new LocalStorageAdapter(
      this.config.localUploadsDir,
      this.config.privateUrlTtlSeconds,
    );
    const telemetryHandler = (event: S3TelemetryEvent) => {
      testHooks?.onTelemetry?.(event);
      this.handleS3Telemetry(event);
    };
    this.primaryAdapter =
      this.config.driver === 'local'
        ? this.localFallbackAdapter
        : new S3CompatibleStorageAdapter(this.config, {
            fetchImpl: testHooks?.fetchImpl,
            now: testHooks?.now,
            sleepImpl: testHooks?.sleepImpl,
            randomImpl: testHooks?.randomImpl,
            onTelemetry: telemetryHandler,
          });
  }

  private handleS3Telemetry(event: S3TelemetryEvent) {
    if (event.willRetry) {
      this.opsCounters.retries += 1;
    }
    const status = event.statusCode ?? 0;
    const isAlertStatus = status === 403 || status === 404 || status === 429 || status >= 500;
    if (!isAlertStatus && !event.errorCode) return;

    const category: StorageOpsAlert['category'] =
      status === 403
        ? '403'
        : status === 404
          ? '404'
          : status === 429
            ? '429'
            : status >= 500
              ? '5xx'
              : 'network';
    if (category === '403') this.opsCounters.status403 += 1;
    else if (category === '404') this.opsCounters.status404 += 1;
    else if (category === '429') this.opsCounters.status429 += 1;
    else if (category === '5xx') this.opsCounters.status5xx += 1;
    else this.opsCounters.networkErrors += 1;
    this.emitOpsAlert({
      severity: event.willRetry ? 'warn' : 'error',
      category,
      operation: event.operation,
      statusCode: event.statusCode,
      errorCode: event.errorCode,
      attempt: event.attempt,
      maxAttempts: event.maxAttempts,
      willRetry: event.willRetry,
      objectKey: event.objectKey,
      message: redactLogText(
        event.message || `Storage ${event.operation} status=${status || event.errorCode || 'ERR'}`,
      ),
    });
  }

  private emitOpsAlert(partial: Omit<StorageOpsAlert, 'at'>) {
    const cleanMsg = redactLogText(partial.message)
      .replace(/(X-Amz-(?:Signature|Credential|Security-Token)=)[^&\s"']+/gi, '$1[REDACTED]')
      .replace(/(Credential=)[^\s,;"']+/gi, '$1[REDACTED]');
    const alert: StorageOpsAlert = {
      at: this.nowFn().toISOString(),
      ...partial,
      message: cleanMsg,
    };
    this.recentAlerts.unshift(alert);
    if (this.recentAlerts.length > 50) this.recentAlerts.length = 50;
    this.onAlert?.(alert);
    if (alert.severity === 'error') {
      this.logger.error(`[STORAGE_OPS_ALERT] ${JSON.stringify(alert)}`);
    } else {
      this.logger.warn(`[STORAGE_OPS_ALERT] ${JSON.stringify(alert)}`);
    }
  }

  getOpsSnapshot() {
    return {
      driver: this.config.driver,
      inFlightOps: this.inFlightOps,
      maxConcurrentUploads: this.config.maxConcurrentUploads,
      counters: { ...this.opsCounters },
      recentAlerts: [...this.recentAlerts],
    };
  }

  private async withConcurrencySlot<T>(opName: string, fn: () => Promise<T>): Promise<T> {
    if (this.inFlightOps >= this.config.maxConcurrentUploads) {
      const waitTimeoutMs = Math.min(this.config.requestTimeoutMs, 15000);
      await new Promise<void>((resolve, reject) => {
        const entry = { resolve: () => undefined as void };
        const timer = setTimeout(() => {
          const idx = this.waitQueue.indexOf(entry);
          if (idx >= 0) this.waitQueue.splice(idx, 1);
          this.opsCounters.concurrencyRejections += 1;
          this.emitOpsAlert({
            severity: 'warn',
            category: 'concurrency',
            operation: opName,
            message: `Storage concurrency limit (${this.config.maxConcurrentUploads}) reached`,
          });
          reject(
            new ServiceUnavailableException(
              'Hệ thống lưu trữ đang bận xử lý nhiều tệp cùng lúc, vui lòng thử lại sau.',
            ),
          );
        }, waitTimeoutMs);
        entry.resolve = () => {
          clearTimeout(timer);
          resolve();
        };
        this.waitQueue.push(entry);
      });
    }
    this.inFlightOps += 1;
    try {
      return await fn();
    } finally {
      this.inFlightOps = Math.max(0, this.inFlightOps - 1);
      const next = this.waitQueue.shift();
      if (next) next.resolve();
    }
  }

  private translateStorageFailure(op: string, organizationId: string, err: unknown): never {
    if (err instanceof S3StorageError) {
      this.emitOpsAlert({
        severity: 'error',
        category:
          err.statusCode === 403
            ? '403'
            : err.statusCode === 404
              ? '404'
              : err.statusCode === 429
                ? '429'
                : '5xx',
        operation: op,
        statusCode: err.statusCode,
        errorCode: err.code,
        organizationId,
        message: redactLogText(err.message),
      });
      throw new ServiceUnavailableException(
        'Dịch vụ lưu trữ đám mây tạm thời gián đoạn hoặc quá tải. Dữ liệu đã được giữ an toàn, vui lòng thử lại.',
      );
    }
    if (err instanceof HttpException) {
      throw err;
    }
    const msg = redactLogText(err instanceof Error ? err.message : String(err));
    if (/network|timeout|ECONNRESET|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|AbortError/i.test(msg)) {
      this.emitOpsAlert({
        severity: 'error',
        category: 'network',
        operation: op,
        organizationId,
        message: msg,
      });
      throw new ServiceUnavailableException(
        'Kết nối kho lưu trữ tạm thời gián đoạn. Không có dữ liệu rác được ghi vào hệ thống.',
      );
    }
    throw err;
  }

  get driver(): StorageDriver {
    return this.config.driver;
  }

  get isCloudDriver(): boolean {
    return this.config.driver === 'b2' || this.config.driver === 'r2';
  }

  getPublicCdnUrl(): string | null {
    return this.config.publicCdnUrl || null;
  }

  /**
   * Builds a clean provider-agnostic public asset URL (`https://cdn*.aibeego.com/<key>` in cloud
   * mode or `/uploads/public/...` in local mode) without exposing storage bucket names.
   */
  buildPublicUrl(objectKey: string, overrideCdnOrigin?: string): string {
    const normalizedKey = normalizeObjectKey(objectKey);
    if (overrideCdnOrigin) {
      return buildCdnPublicUrl(overrideCdnOrigin, normalizedKey, {
        allowHttpLocalhost: process.env.NODE_ENV !== 'production',
      });
    }
    return this.primaryAdapter.buildPublicUrl(normalizedKey);
  }

  /**
   * Resolves a canonical public URL for a persisted MediaAsset row. When migrating B2 -> R2 or
   * changing CDN domains, existing objectKeys stay valid and seamlessly resolve via the active CDN.
   */
  resolveAssetPublicUrl(
    asset: { storageDriver: string; objectKey: string; publicUrl?: string | null },
    overrideCdnOrigin?: string,
  ): string | null {
    const normalizedKey = normalizeObjectKey(asset.objectKey);
    if (asset.storageDriver === 'local') {
      return asset.publicUrl || this.localFallbackAdapter.buildPublicUrl(normalizedKey);
    }
    const cdnOrigin = overrideCdnOrigin || this.config.publicCdnUrl;
    if (cdnOrigin) {
      return buildCdnPublicUrl(cdnOrigin, normalizedKey, {
        allowHttpLocalhost: process.env.NODE_ENV !== 'production',
      });
    }
    if (asset.publicUrl && !isRawStorageProviderUrl(asset.publicUrl)) {
      return asset.publicUrl;
    }
    return null;
  }

  computeSha256(buffer: Buffer): string {
    return sha256Hex(buffer);
  }

  /**
   * Key layout for public Landing Page assets:
   * - Local driver: `landing-pages/<orgId>/<pageId>/<filename>` (stored under `/uploads/public/...` for 100% legacy parity)
   * - Cloud driver (B2/R2): `<envPrefix>/lp/<orgId>/<pageId>/<filename>` (served via `https://cdn*.aibeego.com/<key>`)
   */
  buildLandingPagePublicKey(organizationId: string, pageId: string, filename: string): string {
    const org = sanitizeKeySegment(organizationId, 'organizationId');
    const page = sanitizeKeySegment(pageId, 'pageId');
    const file = sanitizeKeySegment(filename, 'filename');
    if (this.config.driver === 'local') {
      return `landing-pages/${org}/${page}/${file}`;
    }
    return `${this.config.envPrefix}/lp/${org}/${page}/${file}`;
  }

  /**
   * Key layout for private org-scoped module assets:
   * - Local driver: `<folder>/<orgId>/<filename>` (matches `/uploads/auto-post/<orgId>/<file>`, etc.)
   * - Cloud driver (B2/R2): `<envPrefix>/<folder>/<orgId>/<filename>` inside `STORAGE_PRIVATE_BUCKET`
   */
  buildPrivateOrgKey(
    folder: 'auto-post' | 'work' | 'hrm' | 'teleprompter',
    organizationId: string,
    filename: string,
    subFolder?: string,
  ): string {
    const org = sanitizeKeySegment(organizationId, 'organizationId');
    const file = sanitizeKeySegment(filename, 'filename');
    const sub = subFolder ? `${sanitizeKeySegment(subFolder, 'subFolder')}/` : '';
    if (this.config.driver === 'local') {
      return `${folder}/${org}/${sub}${file}`;
    }
    return `${this.config.envPrefix}/${folder}/${org}/${sub}${file}`;
  }

  /**
   * Strict multi-tenant guard: verifies an objectKey belongs to the caller's organizationId
   * before reading, presigning, or deleting.
   */
  assertObjectKeyBelongsToOrg(organizationId: string, rawObjectKey: string): string {
    const org = sanitizeKeySegment(organizationId, 'organizationId');
    const normalized = normalizeObjectKey(rawObjectKey);
    const segments = normalized.split('/');
    // Accepted layouts:
    // - <folder>/<orgId>/...
    // - <envPrefix>/<folder>/<orgId>/...
    const matchesDirect = segments.length >= 3 && segments[1] === org;
    const matchesEnvPrefixed = segments.length >= 4 && segments[2] === org;
    if (!matchesDirect && !matchesEnvPrefixed) {
      throw new ForbiddenException('Không có quyền truy cập tài nguyên của tổ chức khác');
    }
    return normalized;
  }

  buildThumbnailObjectKey(normalizedKey: string): string {
    const clean = normalizeObjectKey(normalizedKey);
    const slashIdx = clean.lastIndexOf('/');
    const dir = slashIdx >= 0 ? clean.slice(0, slashIdx + 1) : '';
    const file = slashIdx >= 0 ? clean.slice(slashIdx + 1) : clean;
    const dotIdx = file.lastIndexOf('.');
    const base = dotIdx > 0 ? file.slice(0, dotIdx) : file;
    return `${dir}${base}.thumb.webp`;
  }

  /**
   * Atomically enforces plan uploadMb & storageMb quota, checks strict per-organization
   * SHA-256 deduplication under the tenant advisory lock, uploads primary + optional thumbnail
   * to the active StorageAdapter, records PlanStoredFile + MediaAsset in PostgreSQL, and
   * deletes uploaded objects if any DB step rolls back.
   */
  async uploadOrganizationAsset(
    db: PrismaClient,
    params: RecordOrganizationAssetParams,
  ): Promise<{
    assetId: string;
    deduplicated: boolean;
    put: PutStorageObjectResult;
  }> {
    const normalizedKey = this.assertObjectKeyBelongsToOrg(params.organizationId, params.objectKey);
    const thumbKey = params.thumbnail
      ? this.assertObjectKeyBelongsToOrg(
          params.organizationId,
          this.buildThumbnailObjectKey(normalizedKey),
        )
      : null;
    const sha256 = sha256Hex(params.body);

    const storedPathKey =
      this.config.driver === 'local'
        ? this.localFallbackAdapter.resolveAbsolutePath(params.visibility, normalizedKey).absPath
        : `${this.config.driver}://${params.visibility === 'public' ? this.config.publicBucket : this.config.privateBucket}/${normalizedKey}`;

    const totalSizeBytes = params.body.length + (params.thumbnail?.body.length ?? 0);
    let createdAssetId = '';
    let deduplicated = false;
    try {
      const put = await this.withConcurrencySlot('uploadOrganizationAsset', () =>
        writeManagedPlanObject(db, {
          organizationId: params.organizationId,
          storageDriver: this.config.driver,
          storedPathKey,
          sizeBytes: totalSizeBytes,
          findExisting: async (tx) => {
            const mediaRepo = (tx as unknown as { mediaAsset?: PrismaClient['mediaAsset'] })
              .mediaAsset;
            if (!mediaRepo?.findFirst) return null;
            // Strict tenant boundary: never deduplicate across different organizationId or visibility.
            const existing = await mediaRepo.findFirst({
              where: {
                organizationId: params.organizationId,
                storageDriver: this.config.driver,
                visibility: params.visibility,
                sha256,
                purpose: params.purpose,
                deletedAt: null,
              },
              orderBy: { createdAt: 'desc' },
            });
            if (!existing) return null;
            if (
              this.config.driver === 'local' &&
              !existsSync(
                this.localFallbackAdapter.resolveAbsolutePath(params.visibility, existing.objectKey)
                  .absPath,
              )
            ) {
              return null;
            }
            createdAssetId = existing.id;
            deduplicated = true;
            const resolvedUrl =
              existing.visibility === 'public'
                ? this.resolveAssetPublicUrl({
                    storageDriver: existing.storageDriver,
                    objectKey: existing.objectKey,
                    publicUrl: existing.publicUrl,
                  })
                : null;
            const resolvedThumbUrl =
              existing.visibility === 'public' && existing.thumbObjectKey
                ? this.resolveAssetPublicUrl({
                    storageDriver: existing.storageDriver,
                    objectKey: existing.thumbObjectKey,
                    publicUrl: existing.thumbPublicUrl,
                  })
                : null;
            return {
              driver: this.config.driver,
              bucket: existing.bucket,
              objectKey: existing.objectKey,
              thumbObjectKey: existing.thumbObjectKey,
              sizeBytes: Number(existing.sizeBytes),
              thumbSizeBytes: Number(existing.thumbSizeBytes || 0),
              sha256: existing.sha256,
              publicUrl: resolvedUrl,
              thumbPublicUrl: resolvedThumbUrl,
              deduplicated: true,
            };
          },
          put: async () => {
            const metadata = {
              'organization-id': params.organizationId,
              module: params.module,
              purpose: params.purpose,
              ...(params.entityId ? { 'entity-id': params.entityId } : {}),
            };
            const mainPut = await this.primaryAdapter.putObject({
              visibility: params.visibility,
              objectKey: normalizedKey,
              body: params.body,
              contentType: params.contentType,
              cacheControl: params.cacheControl,
              contentDisposition: params.contentDisposition,
              sha256,
              metadata,
            });
            if (!params.thumbnail || !thumbKey) {
              return {
                ...mainPut,
                thumbObjectKey: null,
                thumbPublicUrl: null,
                thumbSizeBytes: 0,
                deduplicated: false,
              };
            }
            try {
              const thumbPut = await this.primaryAdapter.putObject({
                visibility: params.visibility,
                objectKey: thumbKey,
                body: params.thumbnail.body,
                contentType: params.thumbnail.contentType,
                cacheControl: params.cacheControl,
                contentDisposition: params.contentDisposition,
                metadata: { ...metadata, variant: 'thumbnail' },
              });
              return {
                ...mainPut,
                thumbObjectKey: thumbPut.objectKey,
                thumbPublicUrl: thumbPut.publicUrl,
                thumbSizeBytes: thumbPut.sizeBytes,
                deduplicated: false,
              };
            } catch (err) {
              await this.primaryAdapter
                .deleteObject(params.visibility, normalizedKey)
                .catch(() => undefined);
              throw err;
            }
          },
          rollbackPut: async () => {
            await Promise.allSettled([
              this.primaryAdapter.deleteObject(params.visibility, normalizedKey),
              ...(thumbKey ? [this.primaryAdapter.deleteObject(params.visibility, thumbKey)] : []),
            ]);
          },
          afterRecord: async (tx, putResult) => {
            const created = await tx.mediaAsset.create({
              data: {
                organizationId: params.organizationId,
                storageDriver: putResult.driver,
                visibility: params.visibility,
                bucket: putResult.bucket,
                objectKey: putResult.objectKey,
                thumbObjectKey: putResult.thumbObjectKey ?? null,
                publicUrl: putResult.publicUrl,
                thumbPublicUrl: putResult.thumbPublicUrl ?? null,
                module: params.module,
                purpose: params.purpose,
                entityId: params.entityId ?? null,
                originalName: params.originalName.slice(0, 500),
                mimeType: params.contentType,
                sizeBytes: BigInt(putResult.sizeBytes),
                thumbSizeBytes: BigInt(putResult.thumbSizeBytes ?? 0),
                width: params.width ?? null,
                height: params.height ?? null,
                sha256: putResult.sha256,
                uploadedById: params.uploadedById ?? null,
              },
              select: { id: true },
            });
            createdAssetId = created.id;
          },
        }),
      );
      return { assetId: createdAssetId, deduplicated, put };
    } catch (err) {
      this.translateStorageFailure('uploadOrganizationAsset', params.organizationId, err);
    }
  }

  async getPrivateObjectForOrg(
    organizationId: string,
    objectKey: string,
    driverOverride?: StorageDriver,
  ): Promise<GetStorageObjectResult> {
    const normalized = this.assertObjectKeyBelongsToOrg(organizationId, objectKey);
    const adapter = driverOverride === 'local' ? this.localFallbackAdapter : this.primaryAdapter;
    return adapter.getObject('private', normalized);
  }

  async headObjectForOrg(
    organizationId: string,
    visibility: StorageVisibility,
    objectKey: string,
  ): Promise<HeadStorageObjectResult> {
    const normalized = this.assertObjectKeyBelongsToOrg(organizationId, objectKey);
    return this.primaryAdapter.headObject(visibility, normalized);
  }

  async deleteObjectForOrg(
    organizationId: string,
    visibility: StorageVisibility,
    objectKey: string,
    driverOverride?: StorageDriver,
  ): Promise<void> {
    const normalized = this.assertObjectKeyBelongsToOrg(organizationId, objectKey);
    const adapter = driverOverride === 'local' ? this.localFallbackAdapter : this.primaryAdapter;
    await adapter.deleteObject(visibility, normalized);
  }

  async createPrivateReadUrlForOrg(
    organizationId: string,
    input: PresignReadInput,
  ): Promise<{ url: string; expiresAt: string }> {
    const normalized = this.assertObjectKeyBelongsToOrg(organizationId, input.objectKey);
    return this.primaryAdapter.createPresignedReadUrl({
      ...input,
      objectKey: normalized,
      responseCacheControl: input.responseCacheControl ?? 'private, no-store',
    });
  }

  /**
   * Computes canonical PlanStoredFile key (`storedPath`) for deleting expired quota rows
   * regardless of active driver (`local` vs `b2`/`r2`).
   */
  resolvePlanStoredFileKey(
    storageDriver: string,
    visibility: StorageVisibility,
    bucket: string | null,
    objectKey: string,
  ): string {
    const normalized = normalizeObjectKey(objectKey);
    if (storageDriver === 'local') {
      return this.localFallbackAdapter.resolveAbsolutePath(visibility, normalized).absPath;
    }
    const targetBucket =
      bucket || (visibility === 'public' ? this.config.publicBucket : this.config.privateBucket);
    return `${storageDriver}://${targetBucket}/${normalized}`;
  }

  /**
   * Resolves a canonical `/uploads/auto-post/<orgId>/<filename>` path stored on `AutoPost.imageUrl`
   * from the active Cloud Private Bucket when not present on local disk.
   * Ensures scheduled Auto-Posts never rely on expiring S3 presigned URLs in PostgreSQL.
   */
  async readCloudAutoPostMedia(
    urlOrPath: string,
    expectedOrgId?: string,
  ): Promise<{
    body: Buffer;
    filename: string;
    contentType: string;
    mediaType: 'image' | 'video';
  } | null> {
    if (!this.isCloudDriver || !urlOrPath) return null;
    let pathname = urlOrPath.trim();
    if (/^https?:\/\//i.test(pathname)) {
      try {
        pathname = new URL(pathname).pathname;
      } catch {
        return null;
      }
    } else {
      pathname = pathname.split('?')[0]?.split('#')[0] || '';
    }
    const match = /^\/uploads\/auto-post\/([^/]+)\/([^/]+)$/.exec(pathname);
    if (!match) return null;
    const orgId = decodeURIComponent(match[1]!);
    const filename = decodeURIComponent(match[2]!);
    if (expectedOrgId && orgId !== expectedOrgId) {
      throw new ForbiddenException('Không có quyền đọc media Auto-Post của tổ chức khác');
    }
    const cloudKey = this.buildPrivateOrgKey('auto-post', orgId, filename);
    const obj = await this.getPrivateObjectForOrg(orgId, cloudKey);
    const lower = filename.toLowerCase();
    const mediaType =
      lower.endsWith('.mp4') || lower.endsWith('.mov') || lower.endsWith('.webm')
        ? 'video'
        : 'image';
    return {
      body: obj.body,
      filename,
      contentType: obj.contentType,
      mediaType,
    };
  }
}
