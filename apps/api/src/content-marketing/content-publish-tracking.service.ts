import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  buildPublishTrackingSpec,
  computeApprovedContentHash,
  inspectEmailHtmlDestinations,
  PUBLISH_TRACKING_CHANNELS,
  reconcilePublishTracking,
  sanitizeTrackingToken,
  validateAndBuildTrackedUrl,
  type PublishFlowTargetType,
  type PublishPublicationStatus,
  type PublishReconciliationResult,
  type PublishTrackingChannel,
  type PublishTrackingRecord,
  type ReconcileConversationInput,
  type ReconcileLeadInput,
  type ReconcileOrderInput,
} from '@marketingspa/shared';
import type { ContentResourceType } from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { ContentContextService } from './content-context.service';
import { AutoPostService } from '../auto-post/auto-post.service';
import { EmailMarketingService } from '../email-marketing/email-marketing.service';

const PUBLISH_TRACKING_REPORT_TYPE = 'CONTENT_PUBLISH_TRACKING';
const APPROVED_ASSET_STATES = new Set(['APPROVED', 'QUEUED', 'RUNNING', 'EXECUTED', 'COMPLETED']);
const REVOKED_APPROVAL_STATES = new Set(['REVOKED', 'EXPIRED', 'INVALIDATED', 'STOPPED']);

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function reportTitle(
  channel: PublishTrackingChannel,
  resourceType: string,
  resourceId: string,
): string {
  return `${channel}:${resourceType}:${resourceId}`;
}

function entityTypesForResource(resourceType: ContentResourceType): string[] {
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

function mapAutoPostStatusToPublication(
  status: string,
  hasFbId: boolean,
): PublishPublicationStatus {
  if (status === 'PUBLISHED' && hasFbId) return 'PUBLISHED';
  if (status === 'SCHEDULED') return 'SCHEDULED';
  if (status === 'FAILED') return 'FAILED';
  return 'LINKED_READY';
}

function mapEmailStatusToPublication(status: string): PublishPublicationStatus {
  if (status === 'COMPLETED') return 'COMPLETED';
  if (status === 'RUNNING') return 'RUNNING';
  if (status === 'SCHEDULED') return 'SCHEDULED';
  if (status === 'CANCELLED') return 'FAILED';
  return 'LINKED_READY';
}

@Injectable()
export class ContentPublishTrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentContext: ContentContextService,
    @Optional() private readonly autoPostService?: AutoPostService,
    @Optional() private readonly emailMarketingService?: EmailMarketingService,
  ) {}

  private normalizeChannel(raw: string): PublishTrackingChannel {
    const up = String(raw ?? '')
      .trim()
      .toUpperCase();
    if (!(PUBLISH_TRACKING_CHANNELS as readonly string[]).includes(up)) {
      throw new BadRequestException(
        `Kênh xuất bản không hợp lệ: ${raw}. Hỗ trợ: ${PUBLISH_TRACKING_CHANNELS.join(', ')}`,
      );
    }
    return up as PublishTrackingChannel;
  }

  private async verifyMissionApprovalForAsset(
    organizationId: string,
    resourceType: ContentResourceType,
    resourceId: string,
    missionId?: string,
  ): Promise<{ approved: boolean; missionId: string | null; approvalVersion: number | null }> {
    const entityTypes = entityTypesForResource(resourceType);
    const asset = await this.prisma.marketingMissionAsset.findFirst({
      where: {
        organizationId,
        ...(missionId ? { missionId } : {}),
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
      orderBy: { createdAt: 'desc' },
    });

    if (missionId && !asset) {
      const mission = await this.prisma.marketingMission.findFirst({
        where: { id: missionId, organizationId },
        include: { approvals: { orderBy: { version: 'desc' }, take: 1 } },
      });
      if (!mission) {
        throw new NotFoundException('Mission không tồn tại trong tổ chức');
      }
      const latest = mission.approvals[0];
      const ok =
        APPROVED_ASSET_STATES.has(mission.status) &&
        (!latest || !REVOKED_APPROVAL_STATES.has(latest.runStatus));
      return { approved: ok, missionId: mission.id, approvalVersion: latest?.version ?? null };
    }

    if (!asset) {
      return { approved: false, missionId: null, approvalVersion: null };
    }

    const latest = asset.mission?.approvals?.[0];
    const approvalValid = !!latest && !REVOKED_APPROVAL_STATES.has(latest.runStatus);
    const statusApproved =
      APPROVED_ASSET_STATES.has(asset.status) ||
      (asset.mission ? APPROVED_ASSET_STATES.has(asset.mission.status) && approvalValid : false);

    return {
      approved: statusApproved,
      missionId: asset.missionId,
      approvalVersion: latest?.version ?? null,
    };
  }

  private async loadAndVerifyApprovedTarget(input: {
    user: AuthUser;
    channel: PublishTrackingChannel;
    resourceType: ContentResourceType;
    resourceId: string;
    targetFlowId?: string;
    recordingId?: string;
    missionId?: string;
  }): Promise<{
    approved: boolean;
    missionId: string | null;
    approvalVersion: number | null;
    targetFlowType: PublishFlowTargetType;
    targetFlowId: string;
    recordingId: string | null;
    contentHash: string;
    inferredDestinationUrl: string | null;
    emailHtmlLinks?: ReturnType<typeof inspectEmailHtmlDestinations>;
    initialStatus: PublishPublicationStatus;
    initialPublishedId: string | null;
    initialPublishedUrl: string | null;
    initialPublishedAt: string | null;
  }> {
    const orgId = input.user.organizationId;
    const missionCheck = await this.verifyMissionApprovalForAsset(
      orgId,
      input.resourceType,
      input.resourceId,
      input.missionId,
    );

    const ctx = await this.contentContext.getResourceContext(
      input.user,
      input.resourceType,
      input.resourceId,
    );

    if (input.channel === 'FACEBOOK') {
      const postId =
        input.resourceType === 'AUTO_POST' ? input.resourceId : input.targetFlowId?.trim();
      if (!postId) {
        throw new BadRequestException(
          'Kênh FACEBOOK cần resource AUTO_POST hoặc targetFlowId trỏ tới AutoPost của tổ chức',
        );
      }
      const post = await this.prisma.autoPost.findFirst({
        where: { id: postId, organizationId: orgId },
        select: {
          id: true,
          topic: true,
          caption: true,
          hashtags: true,
          cta: true,
          linkUrl: true,
          status: true,
          approvedAt: true,
          facebookPostId: true,
          facebookPermalink: true,
          publishedAt: true,
        },
      });
      if (!post) {
        throw new NotFoundException('Không tìm thấy bài AutoPost thuộc tổ chức');
      }

      const nativelyApproved =
        Boolean(post.approvedAt) ||
        ['SCHEDULED', 'PUBLISHING', 'PUBLISHED'].includes(post.status) ||
        ctx.locked;
      return {
        approved: missionCheck.approved || nativelyApproved,
        missionId: missionCheck.missionId,
        approvalVersion: missionCheck.approvalVersion,
        targetFlowType: 'AUTO_POST',
        targetFlowId: post.id,
        recordingId: null,
        contentHash: computeApprovedContentHash([
          post.topic,
          post.caption,
          post.hashtags,
          post.cta,
        ]),
        inferredDestinationUrl: post.linkUrl ?? null,
        initialStatus: mapAutoPostStatusToPublication(post.status, Boolean(post.facebookPostId)),
        initialPublishedId: post.facebookPostId ?? null,
        initialPublishedUrl: post.facebookPermalink ?? null,
        initialPublishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
      };
    }

    if (input.channel === 'VIDEO') {
      if (input.resourceType !== 'VIDEO_SCRIPT' && input.resourceType !== 'AUTO_POST') {
        throw new BadRequestException(
          'Kênh VIDEO chỉ hỗ trợ resourceType VIDEO_SCRIPT hoặc AUTO_POST',
        );
      }

      if (input.resourceType === 'VIDEO_SCRIPT') {
        const src = await this.prisma.contentTeleprompterSource.findFirst({
          where: { id: input.resourceId, organizationId: orgId },
          select: {
            id: true,
            sourceTitle: true,
            originalScript: true,
            editedScript: true,
            videoHook: true,
            facebookPost: true,
          },
        });
        if (!src) {
          throw new NotFoundException('Không tìm thấy kịch bản video trong tổ chức');
        }

        let recording: { id: string; status: string } | null = null;
        if (input.recordingId?.trim()) {
          recording = await this.prisma.contentTeleprompterRecording.findFirst({
            where: {
              id: input.recordingId.trim(),
              organizationId: orgId,
              deletedAt: null,
            },
            select: { id: true, status: true },
          });
          if (!recording) {
            throw new NotFoundException('Không tìm thấy bản ghi video thuộc tổ chức');
          }
        }

        let linkedAutoPost: {
          id: string;
          status: string;
          approvedAt: Date | null;
          linkUrl: string | null;
          facebookPostId: string | null;
          facebookPermalink: string | null;
          publishedAt: Date | null;
        } | null = null;

        if (input.targetFlowId?.trim()) {
          linkedAutoPost = await this.prisma.autoPost.findFirst({
            where: { id: input.targetFlowId.trim(), organizationId: orgId },
            select: {
              id: true,
              status: true,
              approvedAt: true,
              linkUrl: true,
              facebookPostId: true,
              facebookPermalink: true,
              publishedAt: true,
            },
          });
        }

        const contextApproved =
          ctx.locked ||
          Boolean(linkedAutoPost?.approvedAt) ||
          (linkedAutoPost
            ? ['SCHEDULED', 'PUBLISHING', 'PUBLISHED'].includes(linkedAutoPost.status)
            : false);

        return {
          approved: missionCheck.approved || contextApproved,
          missionId: missionCheck.missionId,
          approvalVersion: missionCheck.approvalVersion,
          targetFlowType: linkedAutoPost ? 'AUTO_POST' : 'VIDEO_RECORDING',
          targetFlowId: linkedAutoPost?.id ?? recording?.id ?? src.id,
          recordingId: recording?.id ?? null,
          contentHash: computeApprovedContentHash([
            src.sourceTitle,
            src.originalScript,
            src.editedScript,
            src.videoHook,
            src.facebookPost,
          ]),
          inferredDestinationUrl: linkedAutoPost?.linkUrl ?? null,
          initialStatus: linkedAutoPost
            ? mapAutoPostStatusToPublication(
                linkedAutoPost.status,
                Boolean(linkedAutoPost.facebookPostId),
              )
            : 'LINKED_READY',
          initialPublishedId: linkedAutoPost?.facebookPostId ?? null,
          initialPublishedUrl: linkedAutoPost?.facebookPermalink ?? null,
          initialPublishedAt: linkedAutoPost?.publishedAt
            ? linkedAutoPost.publishedAt.toISOString()
            : null,
        };
      }

      // VIDEO via AUTO_POST (postType === VIDEO)
      const post = await this.prisma.autoPost.findFirst({
        where: { id: input.resourceId, organizationId: orgId },
        select: {
          id: true,
          topic: true,
          caption: true,
          hashtags: true,
          cta: true,
          linkUrl: true,
          status: true,
          approvedAt: true,
          facebookPostId: true,
          facebookPermalink: true,
          publishedAt: true,
        },
      });
      if (!post) throw new NotFoundException('Không tìm thấy bài video AutoPost');
      const nativelyApproved =
        Boolean(post.approvedAt) ||
        ['SCHEDULED', 'PUBLISHING', 'PUBLISHED'].includes(post.status) ||
        ctx.locked;
      return {
        approved: missionCheck.approved || nativelyApproved,
        missionId: missionCheck.missionId,
        approvalVersion: missionCheck.approvalVersion,
        targetFlowType: 'AUTO_POST',
        targetFlowId: post.id,
        recordingId: input.recordingId?.trim() || null,
        contentHash: computeApprovedContentHash([
          post.topic,
          post.caption,
          post.hashtags,
          post.cta,
        ]),
        inferredDestinationUrl: post.linkUrl ?? null,
        initialStatus: mapAutoPostStatusToPublication(post.status, Boolean(post.facebookPostId)),
        initialPublishedId: post.facebookPostId ?? null,
        initialPublishedUrl: post.facebookPermalink ?? null,
        initialPublishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
      };
    }

    // EMAIL channel
    const campaignId =
      input.resourceType === 'EMAIL' ? input.resourceId : input.targetFlowId?.trim();
    if (!campaignId) {
      throw new BadRequestException(
        'Kênh EMAIL cần resource EMAIL (EmailCampaign) hoặc targetFlowId trỏ tới EmailCampaign của tổ chức',
      );
    }

    const camp = await this.prisma.emailCampaign.findFirst({
      where: { id: campaignId, organizationId: orgId },
      include: {
        template: { select: { id: true, subject: true, htmlBody: true } },
      },
    });
    if (!camp) {
      throw new NotFoundException('Không tìm thấy chiến dịch Email thuộc tổ chức');
    }

    const nativelyApproved =
      ['SCHEDULED', 'RUNNING', 'COMPLETED'].includes(camp.status) || ctx.locked;

    return {
      approved: missionCheck.approved || nativelyApproved,
      missionId: missionCheck.missionId,
      approvalVersion: missionCheck.approvalVersion,
      targetFlowType: 'EMAIL_CAMPAIGN',
      targetFlowId: camp.id,
      recordingId: null,
      contentHash: computeApprovedContentHash([
        camp.name,
        camp.subject,
        camp.template?.subject,
        camp.template?.htmlBody,
      ]),
      inferredDestinationUrl: null,
      initialStatus: mapEmailStatusToPublication(camp.status),
      initialPublishedId: ['RUNNING', 'COMPLETED'].includes(camp.status) ? camp.id : null,
      initialPublishedUrl: null,
      initialPublishedAt: camp.startedAt ? camp.startedAt.toISOString() : null,
      ...(camp.template?.htmlBody ? {} : {}),
    };
  }

  /**
   * Liên kết tài nguyên đã duyệt với luồng đăng Facebook, video hoặc email,
   * gắn mã chiến dịch/nguồn theo dõi nhất quán, kiểm tra URL hợp lệ và không sửa nội dung đã duyệt.
   */
  async linkApprovedResource(
    user: AuthUser,
    dto: {
      channel: string;
      resourceType: string;
      resourceId: string;
      targetFlowId?: string;
      recordingId?: string;
      missionId?: string;
      campaignKey?: string;
      campaignCode?: string;
      destinationUrl?: string;
    },
  ) {
    const channel = this.normalizeChannel(dto.channel);
    const resourceType = String(dto.resourceType ?? '')
      .trim()
      .toUpperCase() as ContentResourceType;
    const target = await this.loadAndVerifyApprovedTarget({
      user,
      channel,
      resourceType,
      resourceId: dto.resourceId,
      targetFlowId: dto.targetFlowId,
      recordingId: dto.recordingId,
      missionId: dto.missionId,
    });

    if (!target.approved) {
      throw new ForbiddenException(
        'Tài nguyên chưa được duyệt; chỉ tài nguyên đã duyệt mới được nối sang luồng xuất bản có theo dõi.',
      );
    }

    const resCtx = await this.contentContext.getResourceContext(user, resourceType, dto.resourceId);
    const resolvedCampaignKey =
      dto.campaignCode?.trim() ||
      dto.campaignKey?.trim() ||
      resCtx.context.campaignKey ||
      resCtx.context.campaignId ||
      (target.missionId ? `mission-${target.missionId.slice(0, 8)}` : null);

    const spec = buildPublishTrackingSpec({
      channel,
      resourceId: dto.resourceId,
      campaignKey: resolvedCampaignKey,
      campaignName: resCtx.context.campaignName,
    });

    let emailDestCheck: ReturnType<typeof inspectEmailHtmlDestinations> | null = null;
    if (channel === 'EMAIL') {
      const camp = await this.prisma.emailCampaign.findFirst({
        where: { id: target.targetFlowId, organizationId: user.organizationId },
        include: { template: { select: { htmlBody: true } } },
      });
      if (camp?.template?.htmlBody) {
        emailDestCheck = inspectEmailHtmlDestinations(camp.template.htmlBody, spec);
        if (emailDestCheck.invalidLinks.length > 0 && !dto.destinationUrl) {
          throw new BadRequestException(
            `Mẫu email có đường dẫn đích không hợp lệ: ${emailDestCheck.invalidLinks[0]!.href}`,
          );
        }
      }
    }

    const rawDestUrl =
      dto.destinationUrl?.trim() ||
      target.inferredDestinationUrl ||
      emailDestCheck?.primaryDestinationUrl ||
      null;

    const urlValidation = validateAndBuildTrackedUrl(rawDestUrl, spec, {
      requireUrl: Boolean(dto.destinationUrl),
    });
    if (!urlValidation.valid) {
      throw new BadRequestException(urlValidation.reason ?? 'Đường dẫn đích không hợp lệ');
    }

    const now = new Date().toISOString();
    const title = reportTitle(channel, resourceType, dto.resourceId);
    const existing = await this.prisma.aiReport.findFirst({
      where: {
        organizationId: user.organizationId,
        type: PUBLISH_TRACKING_REPORT_TYPE,
        title,
      },
      orderBy: { createdAt: 'desc' },
    });

    const prevContent = existing
      ? (asObj(existing.content) as Partial<PublishTrackingRecord>)
      : null;
    const record: PublishTrackingRecord = {
      id: existing?.id ?? '',
      organizationId: user.organizationId,
      channel,
      resourceType,
      resourceId: dto.resourceId,
      targetFlowType: target.targetFlowType,
      targetFlowId: target.targetFlowId,
      missionId: target.missionId,
      approvalVersion: target.approvalVersion,
      campaignCode: spec.campaignCode,
      trackingCode: spec.trackingCode,
      utmSource: spec.utmSource,
      utmMedium: spec.utmMedium,
      utmCampaign: spec.utmCampaign,
      utmContent: spec.utmContent,
      messengerRefPayload: spec.messengerRefPayload,
      destinationUrl: urlValidation.cleanUrl,
      trackedUrl: urlValidation.trackedUrl,
      contentHash: target.contentHash,
      publicationStatus:
        target.initialStatus !== 'LINKED_READY'
          ? target.initialStatus
          : (prevContent?.publicationStatus ?? 'LINKED_READY'),
      actualPublishedId: target.initialPublishedId ?? prevContent?.actualPublishedId ?? null,
      publishedUrl: target.initialPublishedUrl ?? prevContent?.publishedUrl ?? null,
      publishedAt: target.initialPublishedAt ?? prevContent?.publishedAt ?? null,
      recordingId: target.recordingId ?? prevContent?.recordingId ?? null,
      createdAt: prevContent?.createdAt ?? now,
      updatedAt: now,
    };

    let savedId: string;
    if (existing) {
      record.id = existing.id;
      await this.prisma.aiReport.update({
        where: { id: existing.id },
        data: { content: record as unknown as Prisma.InputJsonValue },
      });
      savedId = existing.id;
    } else {
      const created = await this.prisma.aiReport.create({
        data: {
          organizationId: user.organizationId,
          type: PUBLISH_TRACKING_REPORT_TYPE,
          title,
          content: record as unknown as Prisma.InputJsonValue,
        },
      });
      savedId = created.id;
      record.id = savedId;
      await this.prisma.aiReport.update({
        where: { id: savedId },
        data: { content: record as unknown as Prisma.InputJsonValue },
      });
    }

    if (target.missionId) {
      const missionAsset = await this.prisma.marketingMissionAsset.findFirst({
        where: {
          organizationId: user.organizationId,
          missionId: target.missionId,
          entityType: { in: entityTypesForResource(resourceType) },
          entityId: dto.resourceId,
        },
      });
      if (missionAsset) {
        const meta = asObj(missionAsset.metadataJson);
        await this.prisma.marketingMissionAsset.update({
          where: { id: missionAsset.id },
          data: {
            metadataJson: {
              ...meta,
              publishTracking: {
                trackingId: savedId,
                channel,
                campaignCode: record.campaignCode,
                trackingCode: record.trackingCode,
                trackedUrl: record.trackedUrl,
                actualPublishedId: record.actualPublishedId,
              },
            } as Prisma.InputJsonValue,
          },
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        action: 'CONTENT_PUBLISH_TRACKING_LINKED',
        entityType: 'CONTENT_PUBLISH_TRACKING',
        entityId: savedId,
        metadata: {
          channel,
          resourceType,
          resourceId: dto.resourceId,
          targetFlowType: target.targetFlowType,
          targetFlowId: target.targetFlowId,
          campaignCode: record.campaignCode,
          trackingCode: record.trackingCode,
          trackedUrl: record.trackedUrl,
          contentHash: record.contentHash,
        } as Prisma.InputJsonValue,
      },
    });

    return {
      ...record,
      contentIntegrityVerified: true,
      approvedContentMutated: false,
      emailTrackedDestinations: emailDestCheck?.validLinks ?? [],
    };
  }

  private async requireOwnedTrackingReport(organizationId: string, trackingId: string) {
    const report = await this.prisma.aiReport.findFirst({
      where: {
        id: trackingId,
        organizationId,
        type: PUBLISH_TRACKING_REPORT_TYPE,
      },
    });
    if (!report) {
      throw new NotFoundException('Không tìm thấy liên kết xuất bản-đo lường trong tổ chức');
    }
    const content = asObj(report.content) as unknown as PublishTrackingRecord;
    return { report, record: { ...content, id: report.id } };
  }

  private async verifyLiveContentHashUnchanged(
    user: AuthUser,
    record: PublishTrackingRecord,
  ): Promise<boolean> {
    const live = await this.loadAndVerifyApprovedTarget({
      user,
      channel: record.channel,
      resourceType: record.resourceType,
      resourceId: record.resourceId,
      targetFlowId: record.targetFlowId,
      recordingId: record.recordingId ?? undefined,
      missionId: record.missionId ?? undefined,
    });
    return live.contentHash === record.contentHash;
  }

  /**
   * Thực thi (hoặc đồng bộ biên nhận thực tế) qua luồng đăng Facebook, video, email hiện có
   * và đảm bảo nội dung đã duyệt không bị biến đổi.
   */
  async executeLinkedPublish(
    user: AuthUser,
    dto: {
      trackingId: string;
      executePublish?: boolean;
      scheduledAt?: string;
      fanpageIds?: string[];
      externalPublicationId?: string;
      publishedUrl?: string;
    },
  ) {
    const { record } = await this.requireOwnedTrackingReport(user.organizationId, dto.trackingId);
    const intactBefore = await this.verifyLiveContentHashUnchanged(user, record);
    if (!intactBefore) {
      throw new ForbiddenException(
        'Nội dung tài nguyên đã duyệt bị thay đổi so với bản gốc được khóa; từ chối xuất bản.',
      );
    }

    let nextStatus = record.publicationStatus;
    let actualPublishedId = record.actualPublishedId;
    let publishedUrl = record.publishedUrl;
    let publishedAt = record.publishedAt;

    const shouldExecute = dto.executePublish !== false;

    if (
      record.channel === 'FACEBOOK' ||
      (record.channel === 'VIDEO' && record.targetFlowType === 'AUTO_POST')
    ) {
      if (shouldExecute && this.autoPostService) {
        if (dto.scheduledAt) {
          await this.autoPostService.schedule(user.id, user.organizationId, {
            postId: record.targetFlowId,
            scheduledAt: dto.scheduledAt,
            fanpageIds: dto.fanpageIds,
          });
        } else {
          await this.autoPostService.publishNow(user.id, user.organizationId, {
            postId: record.targetFlowId,
            fanpageIds: dto.fanpageIds,
          });
        }
      }
      const post = await this.prisma.autoPost.findFirst({
        where: { id: record.targetFlowId, organizationId: user.organizationId },
        select: {
          status: true,
          facebookPostId: true,
          facebookPermalink: true,
          publishedAt: true,
        },
      });
      if (post) {
        nextStatus = mapAutoPostStatusToPublication(post.status, Boolean(post.facebookPostId));
        actualPublishedId =
          post.facebookPostId ?? dto.externalPublicationId?.trim() ?? actualPublishedId;
        publishedUrl = post.facebookPermalink ?? dto.publishedUrl?.trim() ?? publishedUrl;
        publishedAt = post.publishedAt ? post.publishedAt.toISOString() : publishedAt;
      }
    } else if (record.channel === 'EMAIL') {
      if (shouldExecute && this.emailMarketingService) {
        if (dto.scheduledAt) {
          await this.emailMarketingService.scheduleCampaign(
            user.organizationId,
            record.targetFlowId,
            {
              scheduledAt: dto.scheduledAt,
            },
          );
        } else {
          await this.emailMarketingService.sendCampaign(user.organizationId, record.targetFlowId);
        }
      }
      const camp = await this.prisma.emailCampaign.findFirst({
        where: { id: record.targetFlowId, organizationId: user.organizationId },
        select: { id: true, status: true, startedAt: true },
      });
      if (camp) {
        nextStatus = mapEmailStatusToPublication(camp.status);
        if (['RUNNING', 'COMPLETED'].includes(camp.status)) {
          actualPublishedId = camp.id;
          publishedAt = (camp.startedAt ?? new Date()).toISOString();
        }
      }
    } else if (record.channel === 'VIDEO') {
      if (dto.externalPublicationId?.trim()) {
        actualPublishedId = dto.externalPublicationId.trim();
        publishedUrl = dto.publishedUrl?.trim() || publishedUrl;
        publishedAt = publishedAt ?? new Date().toISOString();
        nextStatus = 'PUBLISHED';
      }
    }

    const intactAfter = await this.verifyLiveContentHashUnchanged(user, record);
    if (!intactAfter) {
      throw new ForbiddenException('Phát hiện nội dung đã duyệt bị sửa trong quá trình xuất bản.');
    }

    const updated: PublishTrackingRecord = {
      ...record,
      publicationStatus: nextStatus,
      actualPublishedId,
      publishedUrl,
      publishedAt,
      updatedAt: new Date().toISOString(),
    };

    await this.prisma.aiReport.update({
      where: { id: record.id },
      data: { content: updated as unknown as Prisma.InputJsonValue },
    });

    await this.prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        action: 'CONTENT_PUBLISH_TRACKING_EXECUTED',
        entityType: 'CONTENT_PUBLISH_TRACKING',
        entityId: record.id,
        metadata: {
          channel: updated.channel,
          publicationStatus: updated.publicationStatus,
          actualPublishedId: updated.actualPublishedId,
          publishedUrl: updated.publishedUrl,
          contentIntegrityVerified: true,
        } as Prisma.InputJsonValue,
      },
    });

    return {
      ...updated,
      contentIntegrityVerified: true,
      approvedContentMutated: false,
    };
  }

  /**
   * Ghi nhận hoặc cập nhật mã xuất bản thực tế sau khi đăng Facebook / Video / Email.
   */
  async recordPublicationReceipt(
    user: AuthUser,
    dto: {
      trackingId: string;
      actualPublishedId: string;
      publishedUrl?: string;
      publishedAt?: string;
      publicationStatus?: PublishPublicationStatus;
    },
  ) {
    const { record } = await this.requireOwnedTrackingReport(user.organizationId, dto.trackingId);
    const actualId = String(dto.actualPublishedId ?? '').trim();
    if (!actualId) {
      throw new BadRequestException('Thiếu mã xuất bản thực tế (actualPublishedId)');
    }

    if (dto.publishedUrl?.trim()) {
      const check = validateAndBuildTrackedUrl(dto.publishedUrl, record, { requireUrl: true });
      if (!check.valid) {
        throw new BadRequestException(check.reason ?? 'publishedUrl không hợp lệ');
      }
    }

    const intact = await this.verifyLiveContentHashUnchanged(user, record);
    if (!intact) {
      throw new ForbiddenException('Nội dung tài nguyên đã duyệt bị thay đổi.');
    }

    const parsedDate = dto.publishedAt ? new Date(dto.publishedAt) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      throw new BadRequestException('publishedAt không đúng định dạng ngày giờ');
    }

    const updated: PublishTrackingRecord = {
      ...record,
      actualPublishedId: actualId,
      publishedUrl: dto.publishedUrl?.trim() || record.publishedUrl,
      publishedAt: parsedDate.toISOString(),
      publicationStatus: dto.publicationStatus ?? 'PUBLISHED',
      updatedAt: new Date().toISOString(),
    };

    await this.prisma.aiReport.update({
      where: { id: record.id },
      data: { content: updated as unknown as Prisma.InputJsonValue },
    });

    await this.prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        action: 'CONTENT_PUBLISH_RECEIPT_RECORDED',
        entityType: 'CONTENT_PUBLISH_TRACKING',
        entityId: record.id,
        metadata: {
          actualPublishedId: updated.actualPublishedId,
          publishedUrl: updated.publishedUrl,
          publishedAt: updated.publishedAt,
        } as Prisma.InputJsonValue,
      },
    });

    return {
      ...updated,
      contentIntegrityVerified: true,
    };
  }

  private async syncReceiptFromLiveTarget(
    organizationId: string,
    record: PublishTrackingRecord,
  ): Promise<PublishTrackingRecord> {
    if (record.targetFlowType === 'AUTO_POST') {
      const post = await this.prisma.autoPost.findFirst({
        where: { id: record.targetFlowId, organizationId },
        select: { status: true, facebookPostId: true, facebookPermalink: true, publishedAt: true },
      });
      if (post && (post.facebookPostId || post.status !== record.publicationStatus)) {
        const synced: PublishTrackingRecord = {
          ...record,
          actualPublishedId: post.facebookPostId ?? record.actualPublishedId,
          publishedUrl: post.facebookPermalink ?? record.publishedUrl,
          publishedAt: post.publishedAt ? post.publishedAt.toISOString() : record.publishedAt,
          publicationStatus: post.facebookPostId
            ? mapAutoPostStatusToPublication(post.status, true)
            : record.publicationStatus,
        };
        if (
          synced.actualPublishedId !== record.actualPublishedId ||
          synced.publishedUrl !== record.publishedUrl ||
          synced.publicationStatus !== record.publicationStatus
        ) {
          await this.prisma.aiReport.update({
            where: { id: record.id },
            data: { content: synced as unknown as Prisma.InputJsonValue },
          });
        }
        return synced;
      }
    } else if (record.targetFlowType === 'EMAIL_CAMPAIGN') {
      const camp = await this.prisma.emailCampaign.findFirst({
        where: { id: record.targetFlowId, organizationId },
        select: { id: true, status: true, startedAt: true },
      });
      if (camp) {
        const nextStatus = mapEmailStatusToPublication(camp.status);
        const pubId = ['RUNNING', 'COMPLETED'].includes(camp.status)
          ? camp.id
          : record.actualPublishedId;
        const pubAt = camp.startedAt ? camp.startedAt.toISOString() : record.publishedAt;
        if (
          nextStatus !== record.publicationStatus ||
          pubId !== record.actualPublishedId ||
          pubAt !== record.publishedAt
        ) {
          const synced: PublishTrackingRecord = {
            ...record,
            publicationStatus: nextStatus,
            actualPublishedId: pubId,
            publishedAt: pubAt,
          };
          await this.prisma.aiReport.update({
            where: { id: record.id },
            data: { content: synced as unknown as Prisma.InputJsonValue },
          });
          return synced;
        }
      }
    }
    return record;
  }

  private async loadOrgReconciliationDataset(organizationId: string, emailCampaignIds: string[]) {
    const [leads, conversations, orders, salesOrders, emailClicks] = await Promise.all([
      this.prisma.lead.findMany({
        where: { organizationId },
        select: {
          id: true,
          customerId: true,
          email: true,
          createdAt: true,
          attribution: {
            select: {
              utmCampaign: true,
              utmContent: true,
              utmSource: true,
              landingPage: true,
              externalAdId: true,
            },
          },
        },
        take: 2000,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.chatbotConversation.findMany({
        where: { organizationId },
        select: {
          id: true,
          channel: true,
          channelRef: true,
          linkedLeadId: true,
          conversationState: true,
          createdAt: true,
        },
        take: 2000,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.findMany({
        where: { organizationId },
        select: {
          id: true,
          leadId: true,
          customerId: true,
          note: true,
          total: true,
          orderedAt: true,
          payments: { select: { amount: true, status: true } },
        },
        take: 2000,
        orderBy: { orderedAt: 'desc' },
      }),
      this.prisma.salesOrder.findMany({
        where: { organizationId, status: { notIn: ['CANCELLED', 'RETURNED'] } },
        select: {
          id: true,
          customerId: true,
          source: true,
          note: true,
          total: true,
          createdAt: true,
          payments: { select: { amount: true, kind: true } },
        },
        take: 2000,
        orderBy: { createdAt: 'desc' },
      }),
      emailCampaignIds.length
        ? this.prisma.emailEvent.findMany({
            where: {
              organizationId,
              campaignId: { in: emailCampaignIds },
              type: 'CLICK',
            },
            select: {
              campaignId: true,
              contact: { select: { email: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    const mappedLeads: ReconcileLeadInput[] = leads.map((l) => ({
      id: l.id,
      customerId: l.customerId,
      email: l.email,
      createdAt: l.createdAt.toISOString(),
      attribution: l.attribution,
    }));

    const mappedConversations: ReconcileConversationInput[] = conversations.map((c) => ({
      id: c.id,
      channel: c.channel,
      channelRef: c.channelRef,
      linkedLeadId: c.linkedLeadId,
      conversationState: c.conversationState,
      createdAt: c.createdAt.toISOString(),
    }));

    const mappedOrders: ReconcileOrderInput[] = [
      ...orders.map((o) => {
        const paid = o.payments
          .filter((p) => p.status === 'COMPLETED')
          .reduce((s, p) => s + Number(p.amount ?? 0), 0);
        const refunded = o.payments
          .filter((p) => p.status === 'REFUNDED')
          .reduce((s, p) => s + Number(p.amount ?? 0), 0);
        return {
          id: o.id,
          sourceKind: 'ORDER' as const,
          leadId: o.leadId,
          customerId: o.customerId,
          source: null,
          note: o.note,
          totalAmount: Number(o.total ?? 0),
          paidAmount: paid,
          refundedAmount: refunded,
          occurredAt: o.orderedAt.toISOString(),
        };
      }),
      ...salesOrders.map((so) => {
        const collected = so.payments
          .filter((p) => p.kind === 'PAYMENT')
          .reduce((s, p) => s + Number(p.amount ?? 0), 0);
        const refunded = so.payments
          .filter((p) => p.kind === 'REFUND')
          .reduce((s, p) => s + Number(p.amount ?? 0), 0);
        return {
          id: so.id,
          sourceKind: 'SALES_ORDER' as const,
          leadId: null,
          customerId: so.customerId,
          source: so.source,
          note: so.note,
          totalAmount: Number(so.total ?? 0),
          paidAmount: Math.max(0, collected - refunded),
          refundedAmount: refunded,
          occurredAt: so.createdAt.toISOString(),
        };
      }),
    ];

    const clickEmailByCampaign = new Map<string, Set<string>>();
    for (const ev of emailClicks) {
      const cid = ev.campaignId;
      const email = ev.contact?.email?.trim().toLowerCase();
      if (!cid || !email) continue;
      if (!clickEmailByCampaign.has(cid)) clickEmailByCampaign.set(cid, new Set());
      clickEmailByCampaign.get(cid)!.add(email);
    }

    return { mappedLeads, mappedConversations, mappedOrders, clickEmailByCampaign };
  }

  /**
   * Đối chiếu hội thoại, lead và giao dịch gắn với một bản ghi xuất bản cụ thể.
   * Không quy toàn bộ doanh thu sau đăng bài cho nội dung đó.
   */
  async reconcileTrackingLink(user: AuthUser, trackingId: string) {
    const { record } = await this.requireOwnedTrackingReport(user.organizationId, trackingId);
    const synced = await this.syncReceiptFromLiveTarget(user.organizationId, record);
    const contentIntegrityVerified = await this.verifyLiveContentHashUnchanged(user, synced);

    const emailCampaignIds = synced.channel === 'EMAIL' ? [synced.targetFlowId] : [];
    const dataset = await this.loadOrgReconciliationDataset(user.organizationId, emailCampaignIds);
    const clickEmails =
      synced.channel === 'EMAIL'
        ? dataset.clickEmailByCampaign.get(synced.targetFlowId)
        : undefined;

    const reconciliation = reconcilePublishTracking({
      link: synced,
      leads: dataset.mappedLeads,
      conversations: dataset.mappedConversations,
      orders: dataset.mappedOrders,
      emailClickEmails: clickEmails,
    });

    return {
      link: synced,
      contentIntegrityVerified,
      reconciliation,
    };
  }

  /**
   * Tổng hợp đối chiếu toàn chiến dịch (nhiều kênh Facebook / Video / Email), chống tính trùng.
   */
  async reconcileCampaignTracking(user: AuthUser, campaignKeyOrCode: string) {
    const code = sanitizeTrackingToken(campaignKeyOrCode, '');
    if (!code) {
      throw new BadRequestException('Thiếu mã chiến dịch');
    }

    const reports = await this.prisma.aiReport.findMany({
      where: {
        organizationId: user.organizationId,
        type: PUBLISH_TRACKING_REPORT_TYPE,
      },
      orderBy: { createdAt: 'desc' },
    });

    const matchedRecords: PublishTrackingRecord[] = [];
    for (const rep of reports) {
      const rec = { ...(asObj(rep.content) as unknown as PublishTrackingRecord), id: rep.id };
      if (
        rec.campaignCode === code ||
        rec.utmCampaign === code ||
        rec.campaignCode === campaignKeyOrCode.trim()
      ) {
        matchedRecords.push(await this.syncReceiptFromLiveTarget(user.organizationId, rec));
      }
    }

    const emailCampaignIds = matchedRecords
      .filter((r) => r.channel === 'EMAIL')
      .map((r) => r.targetFlowId);
    const dataset = await this.loadOrgReconciliationDataset(user.organizationId, emailCampaignIds);

    const items: Array<{
      link: PublishTrackingRecord;
      reconciliation: PublishReconciliationResult;
    }> = [];
    const uniqueConvIds = new Set<string>();
    const uniqueLeadIds = new Set<string>();
    const uniqueOrderRevenue = new Map<string, number>();

    for (const rec of matchedRecords) {
      const clickEmails =
        rec.channel === 'EMAIL' ? dataset.clickEmailByCampaign.get(rec.targetFlowId) : undefined;
      const reconciliation = reconcilePublishTracking({
        link: rec,
        leads: dataset.mappedLeads,
        conversations: dataset.mappedConversations,
        orders: dataset.mappedOrders,
        emailClickEmails: clickEmails,
      });
      items.push({ link: rec, reconciliation });
      for (const c of reconciliation.conversations) uniqueConvIds.add(c.conversationId);
      for (const l of reconciliation.leads) uniqueLeadIds.add(l.leadId);
      for (const t of reconciliation.transactions) {
        uniqueOrderRevenue.set(`${t.sourceKind}:${t.orderId}`, t.paidAmount);
      }
    }

    const deduplicatedPaidRevenue =
      Math.round([...uniqueOrderRevenue.values()].reduce((s, v) => s + v, 0) * 100) / 100;

    return {
      campaignCode: code,
      linkedResourcesCount: items.length,
      deduplicatedSummary: {
        conversationsCount: uniqueConvIds.size,
        leadsCount: uniqueLeadIds.size,
        ordersCount: uniqueOrderRevenue.size,
        reconciledPaidRevenue: deduplicatedPaidRevenue,
      },
      attributionPolicy: {
        mode: 'EVIDENCE_LINKED_RECONCILIATION_ONLY',
        excludesUnattributedPostPublishRevenue: true,
        nonCausalDisclaimer:
          'Chỉ tổng hợp hội thoại, lead và giao dịch có mã chiến dịch/nguồn khớp và chống đếm trùng; không quy toàn bộ doanh thu sau đăng bài cho chiến dịch.',
      },
      items,
    };
  }
}
