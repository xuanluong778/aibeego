import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import type { PrismaClient } from '@marketingspa/database';
import { redactLogText } from '../utils/redact-log.util';
import { StorageService } from './storage.service';
import type { StorageDriver, StorageVisibility } from './storage.types';

export type MediaAssetReference = {
  module: 'landing_page' | 'auto_post' | 'ad_draft' | 'content_ai' | 'marketing_autopilot';
  entityId: string;
  title: string;
  location: string;
  status: string;
};

const ACTIVE_AUTO_POST_STATUSES = ['DRAFT', 'PENDING', 'SCHEDULED', 'PUBLISHING'] as const;

function buildCandidateMatchers(asset: {
  objectKey: string;
  publicUrl?: string | null;
  thumbObjectKey?: string | null;
  thumbPublicUrl?: string | null;
}): string[] {
  const candidates = new Set<string>();
  for (const raw of [
    asset.publicUrl,
    asset.thumbPublicUrl,
    asset.objectKey,
    asset.thumbObjectKey,
  ]) {
    const val = String(raw || '').trim();
    if (!val) continue;
    candidates.add(val);
    if (/^https?:\/\//i.test(val)) {
      try {
        const u = new URL(val);
        if (u.pathname && u.pathname !== '/') candidates.add(u.pathname);
      } catch {
        // ignore malformed optional URL
      }
    }
  }
  return [...candidates];
}

function serializedContainsAny(haystack: unknown, needles: string[]): boolean {
  if (!haystack || needles.length === 0) return false;
  const text = typeof haystack === 'string' ? haystack : JSON.stringify(haystack);
  if (!text) return false;
  return needles.some((needle) => text.includes(needle));
}

@Injectable()
export class MediaLifecycleService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MediaLifecycleService.name);
  private timer?: ReturnType<typeof setInterval>;
  private purging = false;

  constructor(
    private readonly storage: StorageService,
    @Optional() private readonly prisma?: PrismaClient,
  ) {}

  onApplicationBootstrap() {
    if (!this.prisma || !this.storage.config.softDeletePurgeEnabled) return;
    if (this.timer) return;
    this.timer = setInterval(
      () => void this.runScheduledPurge(),
      this.storage.config.softDeletePurgeIntervalMs,
    );
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  private async runScheduledPurge() {
    if (!this.prisma || this.purging) return;
    this.purging = true;
    try {
      await this.purgeExpiredSoftDeletedAssets(this.prisma);
    } catch (err) {
      this.logger.warn(
        `[MEDIA_PURGE_DEFERRED] ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      this.purging = false;
    }
  }

  /**
   * Scans active organization resources for any reference to a MediaAsset URL or objectKey
   * before allowing deletion: LandingPage (draftSpec, publishedSpec, ogImage), queued/scheduled
   * AutoPosts, ContentAiProject drafts, AdDraft creatives, and MarketingAutopilotDraft payloads.
   */
  async findAssetReferences(
    db: PrismaClient,
    organizationId: string,
    asset: {
      objectKey: string;
      publicUrl?: string | null;
      thumbObjectKey?: string | null;
      thumbPublicUrl?: string | null;
    },
  ): Promise<MediaAssetReference[]> {
    const needles = buildCandidateMatchers(asset);
    if (!needles.length) return [];

    const refs: MediaAssetReference[] = [];
    const repo = db as unknown as {
      landingPage?: PrismaClient['landingPage'];
      autoPost?: PrismaClient['autoPost'];
      adDraft?: PrismaClient['adDraft'];
      contentAiProject?: PrismaClient['contentAiProject'];
      marketingAutopilotDraft?: PrismaClient['marketingAutopilotDraft'];
    };

    if (repo.landingPage?.findMany) {
      const pages = await repo.landingPage.findMany({
        where: { organizationId, archivedAt: null },
        select: {
          id: true,
          name: true,
          status: true,
          ogImage: true,
          draftSpec: true,
          publishedSpec: true,
        },
      });
      for (const page of pages) {
        const inDraft = serializedContainsAny(page.draftSpec, needles);
        const inPublished = serializedContainsAny(page.publishedSpec, needles);
        const inOg = serializedContainsAny(page.ogImage, needles);
        if (!inDraft && !inPublished && !inOg) continue;
        const locs = [
          ...(inPublished ? ['publishedSpec'] : []),
          ...(inDraft ? ['draftSpec'] : []),
          ...(inOg ? ['ogImage'] : []),
        ];
        refs.push({
          module: 'landing_page',
          entityId: page.id,
          title: page.name,
          location: locs.join('+'),
          status: String(page.status),
        });
      }
    }

    if (repo.autoPost?.findMany) {
      const posts = await repo.autoPost.findMany({
        where: {
          organizationId,
          status: { in: [...ACTIVE_AUTO_POST_STATUSES] },
          imageUrl: { not: null },
        },
        select: { id: true, topic: true, status: true, imageUrl: true },
      });
      for (const post of posts) {
        if (!serializedContainsAny(post.imageUrl, needles)) continue;
        refs.push({
          module: 'auto_post',
          entityId: post.id,
          title: post.topic,
          location: 'imageUrl',
          status: String(post.status),
        });
      }
    }

    if (repo.adDraft?.findMany) {
      const ads = await repo.adDraft.findMany({
        where: { organizationId },
        select: {
          id: true,
          headline: true,
          status: true,
          content: true,
          landingPage: true,
          creative: true,
        },
      });
      for (const ad of ads) {
        if (
          !serializedContainsAny(ad.creative, needles) &&
          !serializedContainsAny(ad.content, needles) &&
          !serializedContainsAny(ad.landingPage, needles)
        ) {
          continue;
        }
        refs.push({
          module: 'ad_draft',
          entityId: ad.id,
          title: ad.headline || 'Bản nháp quảng cáo',
          location: 'creative',
          status: String(ad.status),
        });
      }
    }

    if (repo.contentAiProject?.findMany) {
      const contents = await repo.contentAiProject.findMany({
        where: {
          deletedAt: null,
          user: { organizationId },
        },
        select: {
          id: true,
          title: true,
          primaryKeyword: true,
          status: true,
          featuredImageUrl: true,
          content: true,
          payloadJson: true,
        },
      });
      for (const doc of contents) {
        if (
          !serializedContainsAny(doc.featuredImageUrl, needles) &&
          !serializedContainsAny(doc.content, needles) &&
          !serializedContainsAny(doc.payloadJson, needles)
        ) {
          continue;
        }
        refs.push({
          module: 'content_ai',
          entityId: doc.id,
          title: doc.title || doc.primaryKeyword || 'Nội dung AI',
          location: 'featuredImageUrl',
          status: String(doc.status),
        });
      }
    }

    if (repo.marketingAutopilotDraft?.findMany) {
      const drafts = await repo.marketingAutopilotDraft.findMany({
        where: { organizationId },
        select: { id: true, type: true, status: true, payload: true },
      });
      for (const draft of drafts) {
        if (!serializedContainsAny(draft.payload, needles)) continue;
        refs.push({
          module: 'marketing_autopilot',
          entityId: draft.id,
          title: `Autopilot ${String(draft.type)}`,
          location: 'payload',
          status: String(draft.status),
        });
      }
    }

    return refs;
  }

  /**
   * Soft-deletes a tenant-owned MediaAsset (`deletedAt = now`), enforcing reference checks first
   * unless `confirmInUse` is explicitly passed. Never immediately deletes remote B2 objects or
   * PlanStoredFile quota until the configured grace period (`STORAGE_SOFT_DELETE_GRACE_DAYS`) expires.
   */
  async softDeleteMediaAsset(
    db: PrismaClient,
    params: {
      organizationId: string;
      assetId: string;
      confirmInUse?: boolean;
      now?: Date;
    },
  ): Promise<{
    ok: true;
    id: string;
    status: 'SOFT_DELETED';
    deletedAt: string;
    purgeAfter: string;
    references: MediaAssetReference[];
  }> {
    const asset = await db.mediaAsset.findFirst({
      where: { id: params.assetId, organizationId: params.organizationId },
    });
    if (!asset) {
      throw new NotFoundException('Không tìm thấy tài nguyên media thuộc tổ chức này');
    }
    this.storage.assertObjectKeyBelongsToOrg(params.organizationId, asset.objectKey);
    if (asset.purgedAt) {
      throw new BadRequestException('Tài nguyên đã bị xóa vĩnh viễn trước đó');
    }

    const graceMs = this.storage.config.softDeleteGraceDays * 86_400_000;
    if (asset.deletedAt) {
      const purgeAfter = new Date(asset.deletedAt.getTime() + graceMs);
      return {
        ok: true,
        id: asset.id,
        status: 'SOFT_DELETED',
        deletedAt: asset.deletedAt.toISOString(),
        purgeAfter: purgeAfter.toISOString(),
        references: [],
      };
    }

    const resolvedUrl =
      asset.visibility === 'public'
        ? this.storage.resolveAssetPublicUrl({
            storageDriver: asset.storageDriver,
            objectKey: asset.objectKey,
            publicUrl: asset.publicUrl,
          })
        : null;
    const resolvedThumb =
      asset.visibility === 'public' && asset.thumbObjectKey
        ? this.storage.resolveAssetPublicUrl({
            storageDriver: asset.storageDriver,
            objectKey: asset.thumbObjectKey,
            publicUrl: asset.thumbPublicUrl,
          })
        : null;

    const references = await this.findAssetReferences(db, params.organizationId, {
      objectKey: asset.objectKey,
      publicUrl: resolvedUrl ?? asset.publicUrl,
      thumbObjectKey: asset.thumbObjectKey,
      thumbPublicUrl: resolvedThumb ?? asset.thumbPublicUrl,
    });

    if (references.length > 0 && !params.confirmInUse) {
      throw new ConflictException({
        code: 'MEDIA_IN_USE',
        message: `Ảnh đang được sử dụng tại ${references.length} nội dung nên không thể xóa. Vui lòng gỡ ảnh khỏi trang/bài đăng hoặc xác nhận rõ ràng trước khi đưa vào thùng rác.`,
        references,
      });
    }

    const now = params.now ?? new Date();
    const updated = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plan-storage:${params.organizationId}`}))`;
      return tx.mediaAsset.update({
        where: { id: asset.id },
        data: { deletedAt: now },
      });
    });

    const purgeAfter = new Date((updated.deletedAt ?? now).getTime() + graceMs);
    return {
      ok: true,
      id: updated.id,
      status: 'SOFT_DELETED',
      deletedAt: (updated.deletedAt ?? now).toISOString(),
      purgeAfter: purgeAfter.toISOString(),
      references,
    };
  }

  /** Restores a soft-deleted MediaAsset inside its grace period without re-uploading to B2. */
  async restoreMediaAsset(
    db: PrismaClient,
    params: { organizationId: string; assetId: string },
  ): Promise<{ ok: true; id: string; status: 'ACTIVE'; url: string | null }> {
    const asset = await db.mediaAsset.findFirst({
      where: { id: params.assetId, organizationId: params.organizationId },
    });
    if (!asset) {
      throw new NotFoundException('Không tìm thấy tài nguyên media thuộc tổ chức này');
    }
    this.storage.assertObjectKeyBelongsToOrg(params.organizationId, asset.objectKey);
    if (asset.purgedAt) {
      throw new BadRequestException('Tài nguyên đã hết hạn lưu trữ tạm và không thể khôi phục');
    }
    if (!asset.deletedAt) {
      return {
        ok: true,
        id: asset.id,
        status: 'ACTIVE',
        url:
          asset.visibility === 'public'
            ? this.storage.resolveAssetPublicUrl({
                storageDriver: asset.storageDriver,
                objectKey: asset.objectKey,
                publicUrl: asset.publicUrl,
              })
            : null,
      };
    }

    const restored = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plan-storage:${params.organizationId}`}))`;
      return tx.mediaAsset.update({
        where: { id: asset.id },
        data: { deletedAt: null },
      });
    });

    return {
      ok: true,
      id: restored.id,
      status: 'ACTIVE',
      url:
        restored.visibility === 'public'
          ? this.storage.resolveAssetPublicUrl({
              storageDriver: restored.storageDriver,
              objectKey: restored.objectKey,
              publicUrl: restored.publicUrl,
            })
          : null,
    };
  }

  /**
   * Background retention purge: permanently removes B2/R2/Local objects and releases
   * PlanStoredFile quota ONLY for soft-deleted assets past `STORAGE_SOFT_DELETE_GRACE_DAYS`
   * that are still unreferenced.
   */
  async purgeExpiredSoftDeletedAssets(
    db: PrismaClient,
    opts?: { now?: Date; limit?: number; organizationId?: string },
  ): Promise<{
    scanned: number;
    purgedIds: string[];
    skippedReferencedIds: string[];
    failedIds: string[];
    freedBytes: number;
  }> {
    const now = opts?.now ?? new Date();
    const graceMs = this.storage.config.softDeleteGraceDays * 86_400_000;
    const cutoff = new Date(now.getTime() - graceMs);
    const limit = Math.min(100, Math.max(1, opts?.limit ?? 50));

    const candidates = await db.mediaAsset.findMany({
      where: {
        deletedAt: { not: null, lte: cutoff },
        purgedAt: null,
        ...(opts?.organizationId ? { organizationId: opts.organizationId } : {}),
      },
      orderBy: { deletedAt: 'asc' },
      take: limit,
    });

    const purgedIds: string[] = [];
    const skippedReferencedIds: string[] = [];
    const failedIds: string[] = [];
    let freedBytes = 0;

    for (const asset of candidates) {
      try {
        this.storage.assertObjectKeyBelongsToOrg(asset.organizationId, asset.objectKey);
        const refs = await this.findAssetReferences(db, asset.organizationId, asset);
        if (refs.length > 0) {
          skippedReferencedIds.push(asset.id);
          continue;
        }

        const visibility = (
          asset.visibility === 'private' ? 'private' : 'public'
        ) as StorageVisibility;
        const driverOverride =
          asset.storageDriver === 'local' ? ('local' as StorageDriver) : undefined;
        const siblingCount = await db.mediaAsset.count({
          where: {
            organizationId: asset.organizationId,
            objectKey: asset.objectKey,
            deletedAt: null,
            purgedAt: null,
            id: { not: asset.id },
          },
        });
        if (siblingCount === 0) {
          await this.storage.deleteObjectForOrg(
            asset.organizationId,
            visibility,
            asset.objectKey,
            driverOverride,
          );
          if (asset.thumbObjectKey) {
            await this.storage.deleteObjectForOrg(
              asset.organizationId,
              visibility,
              asset.thumbObjectKey,
              driverOverride,
            );
          }
        }

        const planStoredKey = this.storage.resolvePlanStoredFileKey(
          asset.storageDriver,
          visibility,
          asset.bucket,
          asset.objectKey,
        );

        await db.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plan-storage:${asset.organizationId}`}))`;
          if (siblingCount === 0) {
            await tx.planStoredFile.deleteMany({
              where: {
                organizationId: asset.organizationId,
                path: planStoredKey,
              },
            });
          }
          await tx.mediaAsset.update({
            where: { id: asset.id },
            data: { purgedAt: now },
          });
        });

        purgedIds.push(asset.id);
        freedBytes += Number(asset.sizeBytes) + Number(asset.thumbSizeBytes || 0);
      } catch (err) {
        failedIds.push(asset.id);
        const safeErr = redactLogText(err instanceof Error ? err.message : String(err)).replace(
          /(X-Amz-(?:Signature|Credential|Security-Token)=)[^&\s]+/gi,
          '$1[REDACTED]',
        );
        this.logger.error(`[STORAGE_OPS_ALERT] purge failed asset=${asset.id}: ${safeErr}`);
      }
    }

    return {
      scanned: candidates.length,
      purgedIds,
      skippedReferencedIds,
      failedIds,
      freedBytes,
    };
  }
}
