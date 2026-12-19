import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  buildNextContentContextVersion,
  CONTENT_BUYING_STAGES,
  CONTENT_RESOURCE_TYPES,
  isContentResourceLocked,
  normalizeContentContextMetadata,
  type ContentBuyingStage,
  type ContentContextMetadata,
  type ContentResourceType,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';

const AI_REPORT_TYPE = 'CONTENT_RESOURCE_CONTEXT';

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function reportTitle(resourceType: ContentResourceType, resourceId: string): string {
  return `${resourceType}:${resourceId}`;
}

function entityTypeForResource(resourceType: ContentResourceType): string[] {
  switch (resourceType) {
    case 'ARTICLE':
      return ['content_ai_project', 'article'];
    case 'AUTO_POST':
      return ['auto_post'];
    case 'VIDEO_SCRIPT':
      return ['content_teleprompter_source'];
    case 'EMAIL':
      return ['email_campaign', 'marketing_autopilot_email_draft'];
    case 'LANDING_PAGE':
      return ['landing_page', 'funnel_recommendation'];
  }
}

export type ResolvedContentResourceContext = {
  resourceType: ContentResourceType;
  resourceId: string;
  title: string;
  status: string;
  locked: boolean;
  lockReason: string | null;
  backwardCompatible: true;
  hasExplicitContext: boolean;
  context: ContentContextMetadata;
};

@Injectable()
export class ContentContextService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeResourceType(raw: string): ContentResourceType {
    const up = String(raw ?? '')
      .trim()
      .toUpperCase();
    if (!(CONTENT_RESOURCE_TYPES as readonly string[]).includes(up)) {
      throw new BadRequestException(
        `Loại tài nguyên không hợp lệ: ${raw}. Hỗ trợ: ${CONTENT_RESOURCE_TYPES.join(', ')}`,
      );
    }
    return up as ContentResourceType;
  }

  private async isLinkedToActiveApproval(
    organizationId: string,
    resourceType: ContentResourceType,
    resourceId: string,
  ): Promise<boolean> {
    const entityTypes = entityTypeForResource(resourceType);
    const asset = await this.prisma.marketingMissionAsset.findFirst({
      where: {
        organizationId,
        entityType: { in: entityTypes },
        entityId: resourceId,
      },
      include: {
        mission: {
          include: {
            approvals: { orderBy: { version: 'desc' }, take: 1 },
          },
        },
      },
    });
    if (!asset) return false;
    if (['APPROVED', 'QUEUED', 'RUNNING', 'EXECUTED'].includes(asset.status)) return true;
    const latest = asset.mission?.approvals?.[0];
    if (!latest) return false;
    return !['REVOKED', 'EXPIRED', 'INVALIDATED', 'STOPPED'].includes(latest.runStatus);
  }

  private async loadOwnedResource(
    organizationId: string,
    resourceType: ContentResourceType,
    resourceId: string,
  ) {
    switch (resourceType) {
      case 'ARTICLE': {
        const row = await this.prisma.contentAiProject.findFirst({
          where: {
            id: resourceId,
            deletedAt: null,
            user: { organizationId },
          },
          select: {
            id: true,
            title: true,
            primaryKeyword: true,
            brandName: true,
            status: true,
            payloadJson: true,
            wpPostId: true,
            publishedAt: true,
          },
        });
        if (!row) throw new NotFoundException('Không tìm thấy bài viết trong tổ chức');
        const payload = asObj(row.payloadJson);
        return {
          title: row.title || row.primaryKeyword,
          status: row.status,
          payloadJson: row.payloadJson,
          storedRaw: payload.contentContext ?? null,
          hasExplicitContext: payload.contentContext != null,
          legacyDefaults: {
            productName:
              typeof payload.productName === 'string' ? payload.productName : row.brandName,
            goal: typeof payload.goal === 'string' ? payload.goal : null,
          },
          lockInput: {
            resourceType,
            status: row.status,
            wpPostId: row.wpPostId,
            publishedAt: row.publishedAt,
          },
        };
      }
      case 'AUTO_POST': {
        const row = await this.prisma.autoPost.findFirst({
          where: { id: resourceId, organizationId },
          select: {
            id: true,
            topic: true,
            spaService: true,
            targetAudience: true,
            cta: true,
            status: true,
            approvedAt: true,
            publishedAt: true,
            facebookPostId: true,
          },
        });
        if (!row) throw new NotFoundException('Không tìm thấy bài đăng Auto-Post trong tổ chức');
        const report = await this.prisma.aiReport.findFirst({
          where: {
            organizationId,
            type: AI_REPORT_TYPE,
            title: reportTitle(resourceType, resourceId),
          },
        });
        return {
          title: row.topic,
          status: row.status,
          reportId: report?.id ?? null,
          storedRaw: report?.content ?? null,
          hasExplicitContext: report != null,
          legacyDefaults: {
            productName: row.spaService,
            audienceSegment: row.targetAudience,
            goal: row.cta,
          },
          lockInput: {
            resourceType,
            status: row.status,
            approvedAt: row.approvedAt,
            publishedAt: row.publishedAt,
            facebookPostId: row.facebookPostId,
          },
        };
      }
      case 'VIDEO_SCRIPT': {
        const row = await this.prisma.contentTeleprompterSource.findFirst({
          where: { id: resourceId, organizationId },
          select: {
            id: true,
            sourceTitle: true,
            sourceType: true,
          },
        });
        if (!row) throw new NotFoundException('Không tìm thấy kịch bản video trong tổ chức');
        const report = await this.prisma.aiReport.findFirst({
          where: {
            organizationId,
            type: AI_REPORT_TYPE,
            title: reportTitle(resourceType, resourceId),
          },
        });
        return {
          title: row.sourceTitle,
          status: 'DRAFT',
          reportId: report?.id ?? null,
          storedRaw: report?.content ?? null,
          hasExplicitContext: report != null,
          legacyDefaults: {},
          lockInput: {
            resourceType,
            status: 'DRAFT',
          },
        };
      }
      case 'EMAIL': {
        const row = await this.prisma.emailCampaign.findFirst({
          where: { id: resourceId, organizationId },
          select: {
            id: true,
            name: true,
            subject: true,
            status: true,
          },
        });
        if (!row) throw new NotFoundException('Không tìm thấy chiến dịch email trong tổ chức');
        const report = await this.prisma.aiReport.findFirst({
          where: {
            organizationId,
            type: AI_REPORT_TYPE,
            title: reportTitle(resourceType, resourceId),
          },
        });
        return {
          title: row.name,
          status: row.status,
          reportId: report?.id ?? null,
          storedRaw: report?.content ?? null,
          hasExplicitContext: report != null,
          legacyDefaults: {
            goal: row.subject,
          },
          lockInput: {
            resourceType,
            status: row.status,
          },
        };
      }
      case 'LANDING_PAGE': {
        const row = await this.prisma.landingPage.findFirst({
          where: { id: resourceId, organizationId, archivedAt: null },
          select: {
            id: true,
            name: true,
            status: true,
            trackingConfig: true,
            publishedAt: true,
            publishedSpec: true,
          },
        });
        if (!row) throw new NotFoundException('Không tìm thấy landing page trong tổ chức');
        const tracking = asObj(row.trackingConfig);
        return {
          title: row.name,
          status: row.status,
          trackingConfig: row.trackingConfig,
          storedRaw: tracking.contentContext ?? null,
          hasExplicitContext: tracking.contentContext != null,
          legacyDefaults: {},
          lockInput: {
            resourceType,
            status: row.status,
            publishedAt: row.publishedAt,
            publishedSpec: row.publishedSpec,
          },
        };
      }
    }
  }

  /**
   * Đọc metadata ngữ cảnh theo chuẩn tương thích ngược (trả version=1 cho dữ liệu cũ chưa có metadata).
   */
  async getResourceContext(
    user: AuthUser,
    resourceTypeRaw: string,
    resourceId: string,
  ): Promise<ResolvedContentResourceContext> {
    const resourceType = this.normalizeResourceType(resourceTypeRaw);
    const [res, inActiveApprovalSnapshot] = await Promise.all([
      this.loadOwnedResource(user.organizationId, resourceType, resourceId),
      this.isLinkedToActiveApproval(user.organizationId, resourceType, resourceId),
    ]);
    const lock = isContentResourceLocked({
      ...res.lockInput,
      inActiveApprovalSnapshot,
    });
    const context = normalizeContentContextMetadata(res.storedRaw, res.legacyDefaults);

    return {
      resourceType,
      resourceId,
      title: res.title,
      status: res.status,
      locked: lock.locked,
      lockReason: lock.reason,
      backwardCompatible: true,
      hasExplicitContext: res.hasExplicitContext,
      context,
    };
  }

  /**
   * Gắn / cập nhật metadata ngữ cảnh và tăng phiên bản nội dung nháp.
   * Nghiêm cấm tự sửa nội dung, ép xuất bản lại hoặc ghi đè tài nguyên đã duyệt/đã xuất bản.
   */
  async upsertResourceContext(
    user: AuthUser & { isAi?: boolean },
    input: {
      resourceType: string;
      resourceId: string;
      productId?: string | null;
      productName?: string | null;
      audienceSegment?: string | null;
      buyingStage?: string | null;
      goal?: string | null;
      campaignId?: string | null;
      campaignKey?: string | null;
      campaignName?: string | null;
      autoRepublish?: boolean;
      contentEdit?: unknown;
    },
  ): Promise<ResolvedContentResourceContext> {
    if (input.autoRepublish || input.contentEdit !== undefined) {
      throw new ForbiddenException(
        'Thao tác gắn ngữ cảnh không được phép tự sửa nội dung hoặc xuất bản lại tài nguyên.',
      );
    }

    const resourceType = this.normalizeResourceType(input.resourceType);
    let buyingStage: ContentBuyingStage | null | undefined = undefined;
    if (input.buyingStage !== undefined) {
      if (input.buyingStage === null || input.buyingStage === '') {
        buyingStage = null;
      } else {
        const up = input.buyingStage.trim().toUpperCase();
        if (!(CONTENT_BUYING_STAGES as readonly string[]).includes(up)) {
          throw new BadRequestException(
            `Giai đoạn mua không hợp lệ: ${input.buyingStage}. Hỗ trợ: ${CONTENT_BUYING_STAGES.join(', ')}`,
          );
        }
        buyingStage = up as ContentBuyingStage;
      }
    }

    const [res, inActiveApprovalSnapshot] = await Promise.all([
      this.loadOwnedResource(user.organizationId, resourceType, input.resourceId),
      this.isLinkedToActiveApproval(user.organizationId, resourceType, input.resourceId),
    ]);
    const lock = isContentResourceLocked({
      ...res.lockInput,
      inActiveApprovalSnapshot,
    });

    if (lock.locked) {
      throw new ForbiddenException(
        lock.reason ||
          'Nội dung đã duyệt hoặc đã xuất bản: không được phép tự sửa hoặc xuất bản lại.',
      );
    }

    const nextContext = buildNextContentContextVersion({
      existingRaw: res.storedRaw ?? normalizeContentContextMetadata(null, res.legacyDefaults),
      patch: {
        productId: input.productId,
        productName: input.productName,
        audienceSegment: input.audienceSegment,
        buyingStage,
        goal: input.goal,
        campaignId: input.campaignId,
        campaignKey: input.campaignKey,
        campaignName: input.campaignName,
      },
      hasStoredRecord: res.hasExplicitContext,
      actorId: user.id,
    });

    await this.prisma.$transaction(async (tx) => {
      if (resourceType === 'ARTICLE') {
        const existingPayload = asObj((res as { payloadJson?: unknown }).payloadJson);
        await tx.contentAiProject.update({
          where: { id: input.resourceId },
          data: {
            payloadJson: {
              ...existingPayload,
              contentContext: nextContext,
            } as unknown as Prisma.InputJsonValue,
          },
        });
      } else if (resourceType === 'LANDING_PAGE') {
        const existingTracking = asObj((res as { trackingConfig?: unknown }).trackingConfig);
        await tx.landingPage.update({
          where: { id: input.resourceId },
          data: {
            trackingConfig: {
              ...existingTracking,
              contentContext: nextContext,
            } as unknown as Prisma.InputJsonValue,
          },
        });
      } else {
        const reportId = (res as { reportId?: string | null }).reportId;
        if (reportId) {
          await tx.aiReport.update({
            where: { id: reportId },
            data: {
              content: nextContext as unknown as Prisma.InputJsonValue,
              generatedAt: new Date(),
            },
          });
        } else {
          await tx.aiReport.create({
            data: {
              organizationId: user.organizationId,
              type: AI_REPORT_TYPE,
              title: reportTitle(resourceType, input.resourceId),
              content: nextContext as unknown as Prisma.InputJsonValue,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          action: 'CONTENT_CONTEXT_UPDATED',
          entityType: resourceType,
          entityId: input.resourceId,
          metadata: {
            version: nextContext.version,
            campaignKey: nextContext.campaignKey,
            buyingStage: nextContext.buyingStage,
            productName: nextContext.productName,
            aiTriggered: Boolean(user.isAi),
          } as Prisma.InputJsonValue,
        },
      });
    });

    return {
      resourceType,
      resourceId: input.resourceId,
      title: res.title,
      status: res.status,
      locked: false,
      lockReason: null,
      backwardCompatible: true,
      hasExplicitContext: true,
      context: nextContext,
    };
  }

  /**
   * Liên kết bài viết, kịch bản video, email và landing page trong cùng một chiến dịch.
   * Tự động bỏ qua (không ghi đè / không xuất bản lại) những tài nguyên đã duyệt hoặc đã xuất bản.
   */
  async linkCampaignAssets(
    user: AuthUser & { isAi?: boolean },
    input: {
      campaignKey: string;
      campaignId?: string | null;
      campaignName?: string | null;
      productId?: string | null;
      productName?: string | null;
      audienceSegment?: string | null;
      buyingStage?: string | null;
      goal?: string | null;
      resources: Array<{ resourceType: string; resourceId: string }>;
    },
  ) {
    const key = (input.campaignKey || '').trim();
    if (!key) {
      throw new BadRequestException(
        'Cần truyền campaignKey để liên kết các tài nguyên cùng chiến dịch',
      );
    }

    const linked: ResolvedContentResourceContext[] = [];
    const skippedLocked: Array<{
      resourceType: ContentResourceType;
      resourceId: string;
      reason: string;
    }> = [];

    for (const item of input.resources) {
      const rType = this.normalizeResourceType(item.resourceType);
      const current = await this.getResourceContext(user, rType, item.resourceId);
      if (current.locked) {
        skippedLocked.push({
          resourceType: rType,
          resourceId: item.resourceId,
          reason:
            current.lockReason ??
            'Tài nguyên đã duyệt hoặc đã xuất bản; giữ nguyên không sửa hay xuất bản lại.',
        });
        continue;
      }

      const updated = await this.upsertResourceContext(user, {
        resourceType: rType,
        resourceId: item.resourceId,
        campaignKey: key,
        campaignId: input.campaignId,
        campaignName: input.campaignName,
        productId: input.productId,
        productName: input.productName,
        audienceSegment: input.audienceSegment,
        buyingStage: input.buyingStage,
        goal: input.goal,
      });
      linked.push(updated);
    }

    const overview = await this.getCampaignLinkedResources(user, key);
    return {
      ...overview,
      campaignKey: key,
      linkedCount: linked.length,
      linked,
      skippedLocked,
    };
  }

  /**
   * Truy xuất toàn bộ bài viết, auto-post, kịch bản video, email và landing page thuộc cùng chiến dịch.
   */
  async getCampaignLinkedResources(user: AuthUser, campaignKeyOrId: string) {
    const target = (campaignKeyOrId || '').trim();
    if (!target) {
      throw new BadRequestException('Thiếu campaignKey hoặc campaignId');
    }

    const [articles, pages, reports] = await Promise.all([
      this.prisma.contentAiProject.findMany({
        where: { deletedAt: null, user: { organizationId: user.organizationId } },
        select: {
          id: true,
          title: true,
          primaryKeyword: true,
          brandName: true,
          status: true,
          payloadJson: true,
          wpPostId: true,
          publishedAt: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.landingPage.findMany({
        where: { organizationId: user.organizationId, archivedAt: null },
        select: {
          id: true,
          name: true,
          status: true,
          trackingConfig: true,
          publishedAt: true,
          publishedSpec: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.aiReport.findMany({
        where: { organizationId: user.organizationId, type: AI_REPORT_TYPE },
        select: { title: true, content: true },
      }),
    ]);

    const matchesTarget = (ctx: ContentContextMetadata) =>
      ctx.campaignKey === target || ctx.campaignId === target;

    const resultArticles: ResolvedContentResourceContext[] = [];
    for (const a of articles) {
      const payload = asObj(a.payloadJson);
      const ctx = normalizeContentContextMetadata(payload.contentContext, {
        productName: a.brandName,
      });
      if (!payload.contentContext || !matchesTarget(ctx)) continue;
      const lock = isContentResourceLocked({
        resourceType: 'ARTICLE',
        status: a.status,
        wpPostId: a.wpPostId,
        publishedAt: a.publishedAt,
      });
      resultArticles.push({
        resourceType: 'ARTICLE',
        resourceId: a.id,
        title: a.title || a.primaryKeyword,
        status: a.status,
        locked: lock.locked,
        lockReason: lock.reason,
        backwardCompatible: true,
        hasExplicitContext: true,
        context: ctx,
      });
    }

    const resultLandingPages: ResolvedContentResourceContext[] = [];
    for (const p of pages) {
      const tracking = asObj(p.trackingConfig);
      const ctx = normalizeContentContextMetadata(tracking.contentContext);
      if (!tracking.contentContext || !matchesTarget(ctx)) continue;
      const lock = isContentResourceLocked({
        resourceType: 'LANDING_PAGE',
        status: p.status,
        publishedAt: p.publishedAt,
        publishedSpec: p.publishedSpec,
      });
      resultLandingPages.push({
        resourceType: 'LANDING_PAGE',
        resourceId: p.id,
        title: p.name,
        status: p.status,
        locked: lock.locked,
        lockReason: lock.reason,
        backwardCompatible: true,
        hasExplicitContext: true,
        context: ctx,
      });
    }

    const autoPosts: ResolvedContentResourceContext[] = [];
    const videoScripts: ResolvedContentResourceContext[] = [];
    const emails: ResolvedContentResourceContext[] = [];

    for (const rep of reports) {
      const ctx = normalizeContentContextMetadata(rep.content);
      if (!matchesTarget(ctx)) continue;
      const idx = rep.title.indexOf(':');
      if (idx <= 0) continue;
      const rType = rep.title.slice(0, idx) as ContentResourceType;
      const rId = rep.title.slice(idx + 1);
      if (!['AUTO_POST', 'VIDEO_SCRIPT', 'EMAIL'].includes(rType)) continue;
      try {
        const resolved = await this.getResourceContext(user, rType, rId);
        if (rType === 'AUTO_POST') autoPosts.push(resolved);
        else if (rType === 'VIDEO_SCRIPT') videoScripts.push(resolved);
        else if (rType === 'EMAIL') emails.push(resolved);
      } catch {
        // Bỏ qua tài nguyên đã xóa khỏi tổ chức
      }
    }

    return {
      campaignKey: target,
      totalLinked:
        resultArticles.length +
        autoPosts.length +
        videoScripts.length +
        emails.length +
        resultLandingPages.length,
      articles: resultArticles,
      autoPosts,
      videoScripts,
      emails,
      landingPages: resultLandingPages,
    };
  }
}
