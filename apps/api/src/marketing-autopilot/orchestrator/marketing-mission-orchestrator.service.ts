import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  MARKETING_MISSION_STEP_LABELS,
  buildImmutableApprovalSnapshot,
  buildMissionApprovalSummary,
  emptyMissionStepsMap,
  evaluateApprovalSnapshotValidity,
  resolveMissionIdempotencyKey,
  type MarketingMissionApprovalSnapshot,
  type MarketingMissionStep,
} from '@marketingspa/shared';
import type { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueEnqueueService } from '../../common/services/queue-enqueue.service';
import { MARKETING_AUTOPILOT_MISSION_QUEUE } from '../../queue/queue.constants';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { MarketingAutopilotDraftAdapter } from '../marketing-autopilot-draft.adapter';
import { MarketingContextEngineService } from '../context/marketing-context-engine.service';
import { MarketingAutopilotExecutorService } from './marketing-autopilot-executor.service';
import { MarketingAutopilotExecutionEngineService } from './marketing-autopilot-execution-engine.service';
import { MarketingAutopilotOutcomeLoopService } from '../outcome/marketing-autopilot-outcome-loop.service';
import { AutoPostService } from '../../auto-post/auto-post.service';
import { runMarketingMissionPipeline } from './mission-pipeline.runner';
import {
  executionApprovalRunStatus,
  safeExecutionText,
  type ExecutionState,
} from './execution-outcome';
import { inspectMissionReadiness } from './approval-package-readiness.util';
import {
  assertCanApproveMission,
  loadApproverAuthority,
  loadLiveAssetSnapshotStates,
  markApprovalSnapshotRevoked,
  verifyMissionApprovalForExecution,
} from './approval-snapshot-state.util';

@Injectable()
export class MarketingMissionOrchestratorService {
  private readonly logger = new Logger(MarketingMissionOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly enqueue: QueueEnqueueService,
    @Inject(MARKETING_AUTOPILOT_MISSION_QUEUE) private readonly missionQueue: Queue,
    private readonly draftAdapter: MarketingAutopilotDraftAdapter,
    private readonly contextEngine: MarketingContextEngineService,
    private readonly executor: MarketingAutopilotExecutorService,
    private readonly executionEngine: MarketingAutopilotExecutionEngineService,
    private readonly outcomeLoop: MarketingAutopilotOutcomeLoopService,
    @Optional() private readonly autoPost?: AutoPostService,
  ) {}

  /**
   * Additive hook after classic create(): open mission + enqueue BullMQ (+ inline kick).
   * Does not change create() response contract beyond optional `mission` field.
   */
  async startMissionAfterCreate(
    user: AuthUser,
    project: { id: string },
    opts?: { idempotencyKey?: string },
  ) {
    const idempotencyKey = resolveMissionIdempotencyKey({
      clientKey: opts?.idempotencyKey,
      projectId: project.id,
    });

    const existing = await this.prisma.marketingMission.findFirst({
      where: { organizationId: user.organizationId, idempotencyKey },
    });
    if (existing) {
      this.kickMissionPipeline(existing.id, user.organizationId, project.id);
      return this.toPublicMission(existing);
    }

    const mission = await this.prisma.marketingMission.create({
      data: {
        organizationId: user.organizationId,
        createdById: user.id,
        projectId: project.id,
        idempotencyKey,
        status: 'DRAFT',
        currentStep: 'BRIEF',
        progressPercent: 0,
        stepsJson: emptyMissionStepsMap() as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.marketingAutopilotProject.update({
      where: { id: project.id },
      data: { status: 'ORCHESTRATING' },
    });

    // Inline first — BullMQ jobId must not contain ":"; enqueue must never block the pipeline.
    this.kickMissionPipeline(mission.id, user.organizationId, project.id);

    return this.toPublicMission(mission);
  }

  /** BullMQ rejects custom ids that contain ":". */
  private missionJobId(missionId: string) {
    return `marketing-mission-${missionId}`;
  }

  kickMissionPipeline(missionId: string, organizationId: string, projectId: string) {
    void this.processMission(missionId).catch((err) => {
      this.logger.warn(
        `Inline mission ${missionId} failed (worker may retry): ${safeExecutionText(err instanceof Error ? err.message : err)}`,
      );
    });
    void this.enqueueMission(missionId, organizationId, projectId).catch((err) => {
      this.logger.warn(
        `Enqueue mission ${missionId} failed: ${safeExecutionText(err instanceof Error ? err.message : err)}`,
      );
    });
  }

  async enqueueMission(missionId: string, organizationId: string, projectId: string) {
    await this.enqueue.add(
      this.missionQueue,
      'run-marketing-mission',
      { missionId, organizationId, projectId },
      {
        jobId: this.missionJobId(missionId),
        attempts: 5,
        backoff: { type: 'exponential', delay: 3000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    );
  }

  async processMission(missionId: string) {
    return runMarketingMissionPipeline(missionId, {
      prisma: this.prisma as any,
      logger: this.logger,
      getContext: async (organizationId, user) => {
        const res = await this.contextEngine.getContext(organizationId, { user });
        return { snapshotId: res.snapshotId };
      },
      createDraft: (type, user, plan, project) =>
        this.draftAdapter.createDraft(type, user, plan, project),
      executeAssets: (input) => this.executor.executeMissionAssets(input),
    });
  }

  async getLatestMissionForProject(organizationId: string, projectId: string) {
    const mission = await this.prisma.marketingMission.findFirst({
      where: { organizationId, projectId },
      orderBy: { createdAt: 'desc' },
      include: {
        drafts: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        assets: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        approvals: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });
    if (!mission) return null;
    return this.toPublicMissionDetailed(mission);
  }

  async getMission(organizationId: string, missionId: string) {
    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId },
      include: {
        drafts: { orderBy: { createdAt: 'desc' }, take: 20 },
        assets: { orderBy: { createdAt: 'desc' }, take: 50 },
        approvals: { orderBy: { version: 'desc' }, take: 1 },
      },
    });
    if (!mission) {
      throw new NotFoundException('Không tìm thấy Marketing Mission');
    }
    return this.toPublicMissionDetailed(mission);
  }

  /** Resume failed mission (additive). */
  async resumeMission(user: AuthUser, missionId: string) {
    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId: user.organizationId },
    });
    if (!mission) {
      throw new NotFoundException('Không tìm thấy Marketing Mission');
    }
    if (
      mission.status === 'READY_FOR_APPROVAL' ||
      mission.status === 'APPROVED' ||
      mission.status === 'QUEUED' ||
      (mission.status === 'RUNNING' && mission.readyAt)
    ) {
      return this.getMission(user.organizationId, mission.id);
    }
    await this.prisma.marketingMission.update({
      where: { id: mission.id },
      data: { status: 'DRAFT', errorJson: Prisma.DbNull },
    });
    this.kickMissionPipeline(mission.id, user.organizationId, mission.projectId);
    return this.getMission(user.organizationId, mission.id);
  }

  /**
   * Approval-first: one-click approve all drafts — immutable versioned/scoped snapshot + QUEUED → RUNNING.
   * Enforces live DB RBAC, rejects AI self-approval, handles duplicate & concurrent approvals, and supports re-approval after revoke/expiry.
   */
  async approveAndRun(
    user: AuthUser & { isAi?: boolean },
    missionId: string,
    opts?: { ttlHours?: number },
  ) {
    const approver = await assertCanApproveMission(this.prisma, user.organizationId, user);

    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId: user.organizationId },
      include: {
        assets: { orderBy: { createdAt: 'asc' } },
        approvals: { orderBy: { version: 'desc' }, take: 1 },
      },
    });
    if (!mission) {
      throw new NotFoundException('Không tìm thấy Marketing Mission');
    }

    const latestApproval = mission.approvals?.[0] ?? null;

    // Idempotent: already approved & still valid → return latest without duplicating version/run
    if (
      mission.status === 'APPROVED' ||
      mission.status === 'QUEUED' ||
      (mission.status === 'RUNNING' && mission.readyAt)
    ) {
      if (
        latestApproval &&
        (latestApproval.runStatus === 'REVOKED' ||
          latestApproval.runStatus === 'EXPIRED' ||
          latestApproval.runStatus === 'INVALIDATED')
      ) {
        throw new BadRequestException(
          `Phê duyệt v${latestApproval.version} đã ở trạng thái ${latestApproval.runStatus}; hãy đưa mission về READY_FOR_APPROVAL để duyệt phiên bản mới.`,
        );
      }
      if (latestApproval) {
        const validity = evaluateApprovalSnapshotValidity({
          snapshot: latestApproval.snapshotJson as MarketingMissionApprovalSnapshot,
          runStatus: latestApproval.runStatus,
          now: new Date(),
        });
        if (!validity.valid) {
          throw new BadRequestException(validity.message);
        }
      }
      return this.getMission(user.organizationId, mission.id);
    }

    if (mission.status !== 'READY_FOR_APPROVAL') {
      throw new BadRequestException(
        `Mission chưa READY_FOR_APPROVAL (hiện: ${mission.status}). Đợi AI hoàn tất trước khi duyệt.`,
      );
    }

    const analysis = await this.prisma.marketingAutopilotAnalysis.findFirst({
      where: { projectId: mission.projectId, organizationId: user.organizationId },
      orderBy: { createdAt: 'desc' },
    });
    const analysisJson = (analysis?.recommendationJson ?? {}) as Record<string, unknown>;
    const plan = analysisJson.plan ?? analysisJson;
    const planObj = (plan && typeof plan === 'object' ? plan : {}) as Record<string, unknown>;
    const offerObj = (
      planObj.offer && typeof planObj.offer === 'object' ? planObj.offer : {}
    ) as Record<string, unknown>;

    const [readiness, liveAssetStates] = await Promise.all([
      inspectMissionReadiness(this.prisma, {
        organizationId: user.organizationId,
        productName: typeof offerObj.productName === 'string' ? offerObj.productName : null,
        assets: mission.assets,
      }),
      loadLiveAssetSnapshotStates(this.prisma, user.organizationId, mission.assets),
    ]);

    const nextVersion = (mission.approvalVersion ?? 0) + 1;
    const approvedAt = new Date();
    const snapshot = buildImmutableApprovalSnapshot({
      version: nextVersion,
      missionId: mission.id,
      projectId: mission.projectId,
      organizationId: user.organizationId,
      plan,
      analysis: analysisJson,
      blueprint: mission.blueprintJson,
      readiness,
      ttlHours: opts?.ttlHours,
      assets: mission.assets.map((a) => {
        const liveState = liveAssetStates[`${a.entityType}:${a.entityId}`];
        return {
          module: a.module,
          entityType: a.entityType,
          entityId: a.entityId,
          status: a.status,
          adapter: a.adapter,
          metadataJson: a.metadataJson,
          assetVersion: liveState?.assetVersion ?? 1,
          contentHash: liveState?.contentHash,
          updatedAt: liveState?.updatedAt ?? null,
        };
      }),
      approver: {
        id: approver.id,
        email: approver.email,
        name: approver.name,
        role: approver.role,
        permissions: approver.permissions,
      },
      approvedAt: approvedAt.toISOString(),
    });

    let approval: { id: string };
    try {
      approval = await this.prisma.$transaction(async (tx) => {
        // Optimistic concurrency: only one approver wins READY_FOR_APPROVAL → APPROVED
        const claimed = await tx.marketingMission.updateMany({
          where: {
            id: mission.id,
            organizationId: user.organizationId,
            status: 'READY_FOR_APPROVAL',
          },
          data: {
            status: 'APPROVED',
            approvedAt,
            approvalVersion: nextVersion,
          },
        });
        if (claimed.count !== 1) {
          throw new BadRequestException(
            'Mission đã được duyệt bởi phiên khác hoặc không còn READY_FOR_APPROVAL.',
          );
        }

        const row = await tx.marketingMissionApproval.create({
          data: {
            organizationId: user.organizationId,
            missionId: mission.id,
            projectId: mission.projectId,
            version: nextVersion,
            approvedById: approver.id,
            approvedAt,
            snapshotJson: snapshot as unknown as Prisma.InputJsonValue,
            runStatus: 'APPROVED',
          },
        });

        await tx.marketingAutopilotProject.update({
          where: { id: mission.projectId },
          data: { status: 'APPROVED' },
        });

        await tx.auditLog.create({
          data: {
            organizationId: user.organizationId,
            userId: approver.id,
            action: 'AUTOPILOT_APPROVAL_GRANTED',
            entityType: 'MARKETING_MISSION',
            entityId: mission.id,
            metadata: {
              approvalId: row.id,
              approvalVersion: nextVersion,
              approverRole: approver.role,
              grantedBy: snapshot.authorization?.grantedByRoleOrPermission ?? null,
              expiresAt: snapshot.validity?.expiresAt ?? null,
              aiAuthorityExpanded: false,
              assetCount: snapshot.assets.length,
            } as Prisma.InputJsonValue,
          },
        });

        return row;
      });
    } catch (err) {
      // Unique (missionId, version) or optimistic race → treat as idempotent concurrent approval
      const code = (err as { code?: string })?.code;
      if (code === 'P2002') {
        return this.getMission(user.organizationId, mission.id);
      }
      if (err instanceof BadRequestException) {
        const latest = await this.getMission(user.organizationId, mission.id);
        if (
          latest.status === 'APPROVED' ||
          latest.status === 'QUEUED' ||
          latest.status === 'RUNNING'
        ) {
          return latest;
        }
        throw err;
      }
      throw err;
    }

    // APPROVED → QUEUED → RUNNING (gated by ExecutionEngine pre-execution verification)
    void this.runApprovedMission(mission.id, approval.id).catch((err) => {
      this.logger.warn(
        `Approved run ${mission.id} failed: ${safeExecutionText(err instanceof Error ? err.message : err)}`,
      );
    });

    return this.getMission(user.organizationId, mission.id);
  }

  /**
   * Thu hồi phê duyệt hiện hành — hủy lịch / tạm dừng tài nguyên đang chờ chạy và đưa mission về READY_FOR_APPROVAL.
   * Giữ nguyên lịch sử phiên bản approval cũ và audit log.
   */
  async revokeApproval(user: AuthUser & { isAi?: boolean }, missionId: string, reason?: string) {
    const actor = await assertCanApproveMission(this.prisma, user.organizationId, user);

    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId: user.organizationId },
      include: {
        assets: true,
        approvals: { orderBy: { version: 'desc' }, take: 1 },
      },
    });
    if (!mission) {
      throw new NotFoundException('Không tìm thấy Marketing Mission');
    }

    const latestApproval = mission.approvals?.[0] ?? null;
    if (!latestApproval) {
      throw new BadRequestException('Mission chưa có bản phê duyệt nào để thu hồi.');
    }

    if (latestApproval.runStatus === 'REVOKED') {
      const detail = await this.getMission(user.organizationId, mission.id);
      return {
        ...detail,
        revoked: true,
        alreadyRevoked: true,
        revokedVersion: latestApproval.version,
      };
    }

    const revokedAt = new Date();
    const updatedSnapshot = markApprovalSnapshotRevoked(
      latestApproval.snapshotJson as MarketingMissionApprovalSnapshot,
      {
        revokedById: actor.id,
        revokedAt: revokedAt.toISOString(),
        reason: reason?.trim() || 'Thu hồi phê duyệt theo yêu cầu người quản trị',
      },
    );

    const autoPostIds = mission.assets
      .filter((a) => a.entityType === 'auto_post')
      .map((a) => a.entityId);
    const campaignIds = mission.assets
      .filter((a) => a.entityType === 'messaging_campaign')
      .map((a) => a.entityId);
    const automationIds = mission.assets
      .filter((a) => a.entityType === 'automation_flow')
      .map((a) => a.entityId);

    await this.prisma.$transaction(async (tx) => {
      await tx.marketingMissionApproval.update({
        where: { id: latestApproval.id },
        data: {
          runStatus: 'REVOKED',
          completedAt: revokedAt,
          snapshotJson: updatedSnapshot as unknown as Prisma.InputJsonValue,
        },
      });

      if (autoPostIds.length > 0) {
        await tx.autoPost.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: autoPostIds },
            status: 'SCHEDULED',
          },
          data: { status: 'DRAFT', scheduledAt: null },
        });
      }

      if (campaignIds.length > 0) {
        await tx.messagingCampaign.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: campaignIds },
            status: { in: ['PLANNING', 'SCHEDULED', 'RUNNING'] },
          },
          data: { status: 'PAUSED', pausedAt: revokedAt },
        });
      }

      if (automationIds.length > 0) {
        await tx.automationFlow.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: automationIds },
            isActive: true,
          },
          data: { isActive: false, isPaused: true },
        });
      }

      await tx.marketingMissionAsset.updateMany({
        where: {
          missionId: mission.id,
          status: { in: ['APPROVED', 'QUEUED', 'RUNNING'] },
        },
        data: { status: 'DRAFT' },
      });

      await tx.marketingMission.update({
        where: { id: mission.id },
        data: {
          status: 'READY_FOR_APPROVAL',
          approvedAt: null,
        },
      });

      await tx.marketingAutopilotProject.update({
        where: { id: mission.projectId },
        data: { status: 'READY_FOR_APPROVAL' },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: actor.id,
          action: 'AUTOPILOT_APPROVAL_REVOKED',
          entityType: 'MARKETING_MISSION',
          entityId: mission.id,
          metadata: {
            approvalId: latestApproval.id,
            approvalVersion: latestApproval.version,
            reason: updatedSnapshot.validity?.revocationReason ?? null,
          } as Prisma.InputJsonValue,
        },
      });
    });

    const detail = await this.getMission(user.organizationId, mission.id);
    return {
      ...detail,
      revoked: true,
      alreadyRevoked: false,
      revokedVersion: latestApproval.version,
      revokedAt: revokedAt.toISOString(),
    };
  }

  /**
   * Dừng toàn bộ các bước chưa chạy / đang chờ lịch mà KHÔNG tuyên bố hoàn tác
   * các email, tin nhắn hoặc bài viết đã gửi/đã xuất bản trên nền tảng ngoài.
   */
  async stopUnexecutedSteps(
    user: AuthUser & { isAi?: boolean },
    missionId: string,
    reason?: string,
  ) {
    const actor = await assertCanApproveMission(this.prisma, user.organizationId, user);

    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId: user.organizationId },
      include: {
        assets: true,
        approvals: { orderBy: { version: 'desc' }, take: 1 },
      },
    });
    if (!mission) {
      throw new NotFoundException('Không tìm thấy Marketing Mission');
    }
    const latestApproval = mission.approvals?.[0] ?? null;
    if (!latestApproval) {
      throw new BadRequestException('Mission chưa có bản phê duyệt nào để dừng.');
    }

    const stoppedAt = new Date();
    const stopReason = reason?.trim() || 'Người quản trị dừng các bước chưa chạy';

    const autoPostIds = mission.assets
      .filter((a) => a.entityType === 'auto_post')
      .map((a) => a.entityId);
    const campaignIds = mission.assets
      .filter((a) => a.entityType === 'messaging_campaign')
      .map((a) => a.entityId);
    const automationIds = mission.assets
      .filter((a) => a.entityType === 'automation_flow')
      .map((a) => a.entityId);
    const emailIds = mission.assets
      .filter((a) => a.entityType === 'email_campaign')
      .map((a) => a.entityId);

    const [autoPosts, campaigns, emailDrafts] = await Promise.all([
      autoPostIds.length
        ? this.prisma.autoPost.findMany({
            where: { organizationId: user.organizationId, id: { in: autoPostIds } },
            select: { id: true, userId: true, status: true, facebookPostId: true },
          })
        : Promise.resolve([]),
      campaignIds.length
        ? this.prisma.messagingCampaign.findMany({
            where: { organizationId: user.organizationId, id: { in: campaignIds } },
            select: { id: true, status: true, sentCount: true },
          })
        : Promise.resolve([]),
      emailIds.length
        ? this.prisma.marketingAutopilotEmailDraft.findMany({
            where: { organizationId: user.organizationId, id: { in: emailIds } },
            select: { id: true, status: true, sentCount: true },
          })
        : Promise.resolve([]),
    ]);

    const postMap = new Map(autoPosts.map((p) => [p.id, p]));
    const campMap = new Map(campaigns.map((c) => [c.id, c]));
    const emailMap = new Map(emailDrafts.map((e) => [e.id, e]));

    const alreadyDispatchedIrreversible: Array<{
      module: string;
      entityType: string;
      entityId: string;
      status: string;
      reason: string;
    }> = [];
    const assetIdsToStop: string[] = [];
    const scheduledPostRows: Array<{ id: string; userId: string }> = [];
    const pendingCampaignIds: string[] = [];
    const pendingAutomationIds: string[] = [];

    for (const asset of mission.assets) {
      const meta = (
        asset.metadataJson && typeof asset.metadataJson === 'object' ? asset.metadataJson : {}
      ) as { lastExecution?: { executionState?: ExecutionState; reasonCode?: string } };
      const lastState = meta.lastExecution?.executionState;

      let irreversibleReason: string | null = null;
      if (asset.entityType === 'auto_post') {
        const post = postMap.get(asset.entityId);
        if (post?.status === 'PUBLISHED' && post.facebookPostId) {
          irreversibleReason =
            'Bài Facebook đã xuất bản (có facebookPostId); không thể thu hồi tự động.';
        } else if (post?.status === 'SCHEDULED') {
          scheduledPostRows.push({ id: post.id, userId: post.userId });
        }
      } else if (asset.entityType === 'messaging_campaign') {
        const camp = campMap.get(asset.entityId);
        if (
          camp &&
          (camp.status === 'RUNNING' || camp.status === 'COMPLETED' || camp.sentCount > 0)
        ) {
          irreversibleReason =
            'Chiến dịch tin nhắn đã phát/đang phát; không tuyên bố hoàn tác tin đã gửi.';
        } else if (
          camp &&
          (camp.status === 'PLANNING' || camp.status === 'SCHEDULED' || camp.status === 'DRAFT')
        ) {
          pendingCampaignIds.push(camp.id);
        }
      } else if (asset.entityType === 'email_campaign') {
        const em = emailMap.get(asset.entityId);
        if (
          (em && em.sentCount > 0) ||
          (lastState === 'COMPLETED' && meta.lastExecution?.reasonCode !== 'DRAFT_ONLY')
        ) {
          irreversibleReason = 'Email đã gửi không thể hoàn tác.';
        }
      } else if (asset.entityType === 'automation_flow') {
        if (asset.status === 'EXECUTED' || lastState === 'COMPLETED') {
          irreversibleReason =
            'Automation đã kích hoạt; các tin đã phát trước đó không thể hoàn tác.';
        } else if (automationIds.includes(asset.entityId)) {
          pendingAutomationIds.push(asset.entityId);
        }
      } else if (asset.status === 'EXECUTED' || lastState === 'COMPLETED') {
        irreversibleReason = 'Bước đã hoàn tất trước thời điểm dừng.';
      }

      if (irreversibleReason) {
        alreadyDispatchedIrreversible.push({
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          status: asset.status,
          reason: irreversibleReason,
        });
      } else if (asset.status !== 'STOPPED') {
        assetIdsToStop.push(asset.id);
      }
    }

    // Cancel scheduled AutoPosts via real AutoPostService when possible
    const postIdsFallbackDb: string[] = [];
    for (const sp of scheduledPostRows) {
      if (this.autoPost) {
        try {
          await this.autoPost.cancelSchedule(sp.userId, user.organizationId, sp.id);
          continue;
        } catch {
          postIdsFallbackDb.push(sp.id);
        }
      } else {
        postIdsFallbackDb.push(sp.id);
      }
    }

    const nextRunStatus = alreadyDispatchedIrreversible.length > 0 ? 'STOPPED_PARTIAL' : 'STOPPED';
    const nextMissionStatus =
      alreadyDispatchedIrreversible.length > 0 ? 'BLOCKED' : 'READY_FOR_APPROVAL';

    await this.prisma.$transaction(async (tx) => {
      if (postIdsFallbackDb.length > 0) {
        await tx.autoPost.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: postIdsFallbackDb },
            status: 'SCHEDULED',
          },
          data: { status: 'CANCELLED', scheduledAt: null },
        });
      }

      if (pendingCampaignIds.length > 0) {
        await tx.messagingCampaign.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: pendingCampaignIds },
            status: { in: ['PLANNING', 'SCHEDULED'] },
          },
          data: { status: 'PAUSED', pausedAt: stoppedAt },
        });
      }

      if (pendingAutomationIds.length > 0) {
        await tx.automationFlow.updateMany({
          where: {
            organizationId: user.organizationId,
            id: { in: pendingAutomationIds },
            isActive: true,
          },
          data: { isActive: false, isPaused: true },
        });
      }

      if (assetIdsToStop.length > 0) {
        await tx.marketingMissionAsset.updateMany({
          where: {
            missionId: mission.id,
            id: { in: assetIdsToStop },
          },
          data: { status: 'STOPPED' },
        });
      }

      await tx.marketingMissionApproval.update({
        where: { id: latestApproval.id },
        data: {
          runStatus: nextRunStatus,
          completedAt: stoppedAt,
        },
      });

      const stopSummaryPayload = {
        outcomeStatus: nextRunStatus,
        stoppedAt: stoppedAt.toISOString(),
        reason: stopReason,
        stoppedAssetCount: assetIdsToStop.length,
        alreadyDispatchedIrreversible,
        canUndoDispatchedOutbound: false,
      };

      await tx.marketingMission.update({
        where: { id: mission.id },
        data: {
          status: nextMissionStatus,
          errorJson: stopSummaryPayload as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.marketingAutopilotProject.update({
        where: { id: mission.projectId },
        data: { status: nextMissionStatus },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: actor.id,
          action: 'AUTOPILOT_STEPS_STOPPED',
          entityType: 'MARKETING_MISSION',
          entityId: mission.id,
          metadata: {
            approvalId: latestApproval.id,
            approvalVersion: latestApproval.version,
            runStatus: nextRunStatus,
            stoppedAssetIds: assetIdsToStop,
            alreadyDispatchedIrreversible,
            canUndoDispatchedOutbound: false,
            reason: stopReason,
          } as Prisma.InputJsonValue,
        },
      });
    });

    const detail = await this.getMission(user.organizationId, mission.id);
    return {
      ...detail,
      stopped: true,
      runStatus: nextRunStatus,
      stoppedAssetIds: assetIdsToStop,
      alreadyDispatchedIrreversible,
      rollbackPolicy: {
        canUndoDispatchedOutbound: false,
        irreversibleChannels: ['EMAIL', 'ZALO', 'MESSENGER', 'PUBLISHED_FACEBOOK_POST'],
        note: 'Không tuyên bố hoàn tác email/tin nhắn đã gửi hoặc bài Facebook đã xuất bản; chỉ dừng các bước chưa chạy.',
      },
    };
  }

  /** Post-approval runner: QUEUED → RUNNING → Execution Engine (gated). */
  async runApprovedMission(missionId: string, approvalId: string) {
    const [mission, approval] = await Promise.all([
      this.prisma.marketingMission.findFirst({ where: { id: missionId } }),
      this.prisma.marketingMissionApproval.findFirst({ where: { id: approvalId, missionId } }),
    ]);
    if (!mission || !approval) return;
    if (
      approval.runStatus === 'REVOKED' ||
      approval.runStatus === 'EXPIRED' ||
      approval.runStatus === 'INVALIDATED' ||
      approval.runStatus === 'STOPPED' ||
      approval.runStatus === 'STOPPED_PARTIAL'
    ) {
      return;
    }

    const queuedClaim = await this.prisma.marketingMissionApproval.updateMany({
      where: {
        id: approvalId,
        runStatus: { notIn: ['REVOKED', 'EXPIRED', 'INVALIDATED', 'STOPPED', 'STOPPED_PARTIAL'] },
      },
      data: { runStatus: 'QUEUED' },
    });
    if (queuedClaim.count !== 1) return;

    await this.prisma.marketingMission.update({
      where: { id: missionId },
      data: { status: 'QUEUED' },
    });
    await this.prisma.marketingAutopilotProject.update({
      where: { id: mission.projectId },
      data: { status: 'QUEUED' },
    });

    const runningClaim = await this.prisma.marketingMissionApproval.updateMany({
      where: {
        id: approvalId,
        runStatus: { notIn: ['REVOKED', 'EXPIRED', 'INVALIDATED', 'STOPPED', 'STOPPED_PARTIAL'] },
      },
      data: { runStatus: 'RUNNING', startedAt: new Date() },
    });
    if (runningClaim.count !== 1) return;

    await this.prisma.marketingMission.update({
      where: { id: missionId },
      data: { status: 'RUNNING' },
    });
    await this.prisma.marketingAutopilotProject.update({
      where: { id: mission.projectId },
      data: { status: 'RUNNING' },
    });

    // Mark registry assets as APPROVED before execution gates
    await this.prisma.marketingMissionAsset.updateMany({
      where: { missionId, status: 'DRAFT' },
      data: { status: 'APPROVED' },
    });

    const snap = (approval.snapshotJson ?? {}) as Partial<MarketingMissionApprovalSnapshot>;
    const approverAuth = await loadApproverAuthority(this.prisma, mission.organizationId, {
      id: approval.approvedById,
      email: snap.approver?.email ?? '',
      name: snap.approver?.name ?? '',
      role: snap.approver?.role ?? '',
      permissions: snap.approver?.permissions ?? [],
    });

    const user: AuthUser = {
      id: approval.approvedById,
      organizationId: mission.organizationId,
      email: approverAuth.email,
      name: approverAuth.name,
      role: approverAuth.role,
      permissions: approverAuth.permissions,
    };

    let execResult: Awaited<
      ReturnType<MarketingAutopilotExecutionEngineService['executeApprovedMission']>
    > | null = null;
    try {
      execResult = await this.executionEngine.executeApprovedMission({
        user,
        missionId,
        approvalId,
      });
      this.logger.log(
        `[execution] mission ${missionId} executed=${execResult.executed} blocked=${execResult.blocked} failed=${execResult.failed} skipped=${execResult.skipped}`,
      );
    } catch (err) {
      this.logger.warn(
        `[execution] mission ${missionId} outcome unconfirmed: ${safeExecutionText(err instanceof Error ? err.message : err)}`,
      );
    }

    // Do not overwrite terminal REVOKED / STOPPED status if updated concurrently while executing
    const latestApproval = await this.prisma.marketingMissionApproval.findFirst({
      where: { id: approvalId },
      select: { runStatus: true },
    });
    if (
      latestApproval?.runStatus === 'REVOKED' ||
      latestApproval?.runStatus === 'STOPPED' ||
      latestApproval?.runStatus === 'STOPPED_PARTIAL'
    ) {
      return execResult;
    }

    if (execResult?.blockedApprovalStatus) {
      const blockedRunStatus =
        execResult.blockedApprovalStatus === 'SCOPE_INVALIDATED'
          ? 'INVALIDATED'
          : execResult.blockedApprovalStatus;
      const blockedMissionStatus =
        execResult.blockedApprovalStatus === 'PERMISSION_REVOKED'
          ? 'BLOCKED'
          : 'READY_FOR_APPROVAL';
      await this.prisma.marketingMissionApproval.update({
        where: { id: approvalId },
        data: { runStatus: blockedRunStatus, completedAt: new Date() },
      });
      await this.prisma.marketingMission.update({
        where: { id: missionId },
        data: { status: blockedMissionStatus },
      });
      await this.prisma.marketingAutopilotProject.update({
        where: { id: mission.projectId },
        data: { status: blockedMissionStatus },
      });
      return execResult;
    }

    const summary = execResult?.outcomeSummary;
    const runStatus = summary ? summary.outcomeStatus : executionApprovalRunStatus(execResult);
    const terminalStates = new Set([
      'COMPLETED',
      'FAILED',
      'BLOCKED',
      'UNKNOWN',
      'STOPPED',
      'PARTIAL_FAILURE',
      'PARTIAL_BLOCKED',
      'PARTIAL_UNKNOWN',
    ]);
    await this.prisma.marketingMissionApproval.update({
      where: { id: approvalId },
      data: {
        runStatus,
        completedAt: terminalStates.has(runStatus) ? new Date() : null,
      },
    });

    const hasStartedAction = !!execResult && (execResult.executed > 0 || execResult.queued > 0);
    const status =
      runStatus === 'FAILED'
        ? 'FAILED'
        : runStatus === 'BLOCKED' || runStatus === 'UNKNOWN' || runStatus === 'STOPPED'
          ? 'BLOCKED'
          : hasStartedAction
            ? 'RUNNING'
            : 'APPROVED';
    const nextErrorJson =
      summary &&
      (summary.partialFailure || ['FAILED', 'BLOCKED', 'UNKNOWN', 'STOPPED'].includes(runStatus))
        ? (summary as unknown as Prisma.InputJsonValue)
        : undefined;
    await this.prisma.marketingMission.update({
      where: { id: missionId },
      data: {
        status,
        ...(nextErrorJson !== undefined ? { errorJson: nextErrorJson } : {}),
      },
    });
    await this.prisma.marketingAutopilotProject.update({
      where: { id: mission.projectId },
      data: { status },
    });

    this.logger.log(
      `[approval] mission ${missionId} runStatus=${runStatus}; confirmed actions=${execResult?.executed ?? 0}`,
    );

    if (hasStartedAction)
      void this.outcomeLoop
        .startMissionLoop({
          organizationId: mission.organizationId,
          missionId,
          projectId: mission.projectId,
          approvalId,
        })
        .catch((err) => {
          this.logger.warn(
            `[outcome-loop] start failed for ${missionId}: ${safeExecutionText(err instanceof Error ? err.message : err)}`,
          );
        });

    return execResult;
  }

  /**
   * Public enricher for list/detail — pass analysisJson when already loaded (findAll).
   */
  async toPublicMissionDetailed(
    mission: {
      id: string;
      organizationId: string;
      createdById: string;
      projectId: string;
      idempotencyKey: string;
      status: string;
      currentStep: string;
      progressPercent: number;
      stepsJson: unknown;
      blueprintJson?: unknown;
      errorJson?: unknown;
      attemptCount?: number;
      readyAt?: Date | null;
      approvedAt?: Date | null;
      approvalVersion?: number;
      createdAt: Date;
      updatedAt: Date;
      drafts?: unknown[];
      assets?: Array<{
        id: string;
        module: string;
        entityType: string;
        entityId: string;
        status: string;
        adapter?: string;
        missionId?: string;
        metadataJson?: unknown;
      }>;
      approvals?: Array<{
        id: string;
        version: number;
        approvedAt: Date;
        approvedById: string;
        runStatus: string;
        snapshotJson?: unknown;
      }>;
    },
    analysisJsonHint?: Record<string, unknown> | null,
  ) {
    const base = this.toPublicMission(mission);
    let analysisJson = analysisJsonHint ?? null;
    if (!analysisJson) {
      const analysis = await this.prisma.marketingAutopilotAnalysis.findFirst({
        where: {
          projectId: mission.projectId,
          organizationId: mission.organizationId,
        },
        orderBy: { createdAt: 'desc' },
      });
      analysisJson = (analysis?.recommendationJson ?? {}) as Record<string, unknown>;
    }
    const plan = analysisJson.plan ?? analysisJson;
    const planObj = (plan && typeof plan === 'object' ? plan : {}) as Record<string, unknown>;
    const offerObj = (
      planObj.offer && typeof planObj.offer === 'object' ? planObj.offer : {}
    ) as Record<string, unknown>;
    const latestApproval = mission.approvals?.[0] ?? null;

    const readiness = await inspectMissionReadiness(this.prisma, {
      organizationId: mission.organizationId,
      productName: typeof offerObj.productName === 'string' ? offerObj.productName : null,
      assets: mission.assets ?? [],
    });

    const approvalSummary = buildMissionApprovalSummary({
      status: mission.status,
      currentStep: mission.currentStep,
      currentStepLabel: base.currentStepLabel,
      progressPercent: mission.progressPercent,
      plan,
      analysis: analysisJson,
      blueprint: mission.blueprintJson,
      assets: mission.assets ?? [],
      readiness,
      approval: latestApproval
        ? {
            id: latestApproval.id,
            version: latestApproval.version,
            approvedAt: latestApproval.approvedAt,
            approvedById: latestApproval.approvedById,
            runStatus: latestApproval.runStatus,
          }
        : null,
    });

    let approvalValidity: Record<string, unknown> | null = null;
    if (latestApproval) {
      const guard = await this.prisma.marketingAutopilotGuardrail.findFirst({
        where: { organizationId: mission.organizationId },
        select: { emergencyStop: true, maxDailyAdSpend: true, maxCampaignBudget: true },
      });
      const check = await verifyMissionApprovalForExecution({
        prisma: this.prisma,
        organizationId: mission.organizationId,
        approval: latestApproval,
        mission: {
          id: mission.id,
          blueprintJson: mission.blueprintJson,
          assets: mission.assets ?? [],
        },
        liveGuardrail: guard
          ? {
              emergencyStop: guard.emergencyStop,
              maxDailyAdSpend: guard.maxDailyAdSpend != null ? Number(guard.maxDailyAdSpend) : null,
              maxCampaignBudget:
                guard.maxCampaignBudget != null ? Number(guard.maxCampaignBudget) : null,
            }
          : null,
      });
      const snap = (latestApproval.snapshotJson ?? {}) as Partial<MarketingMissionApprovalSnapshot>;
      approvalValidity = {
        version: latestApproval.version,
        valid: check.outcome.valid,
        status: check.outcome.status,
        reasonCode: check.outcome.reasonCode,
        message: check.outcome.message,
        scopeViolations: check.outcome.scopeViolations,
        invalidatedAssets: check.outcome.invalidatedAssets,
        expiresAt: snap.validity?.expiresAt ?? null,
        revokedAt: snap.validity?.revokedAt ?? null,
        approver: snap.approver ?? null,
        aiAuthorityExpanded: snap.authorization?.aiAuthorityExpanded ?? false,
      };
    }

    return {
      ...base,
      approvedAt: mission.approvedAt ?? null,
      approvalVersion: mission.approvalVersion ?? 0,
      approval: latestApproval
        ? {
            id: latestApproval.id,
            version: latestApproval.version,
            approvedAt: latestApproval.approvedAt,
            approvedById: latestApproval.approvedById,
            runStatus: latestApproval.runStatus,
            snapshot: latestApproval.snapshotJson ?? null,
          }
        : null,
      approvalValidity,
      executionOutcome:
        mission.errorJson && typeof mission.errorJson === 'object'
          ? mission.errorJson
          : latestApproval
            ? {
                outcomeStatus: latestApproval.runStatus,
                canUndoDispatchedOutbound: false,
              }
            : null,
      approvalSummary,
      planPreview: plan,
    };
  }

  toPublicMission(mission: {
    id: string;
    organizationId: string;
    createdById: string;
    projectId: string;
    idempotencyKey: string;
    status: string;
    currentStep: string;
    progressPercent: number;
    stepsJson: unknown;
    blueprintJson?: unknown;
    errorJson?: unknown;
    attemptCount?: number;
    readyAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
    drafts?: unknown[];
  }) {
    const step = mission.currentStep as MarketingMissionStep;
    return {
      id: mission.id,
      organizationId: mission.organizationId,
      createdById: mission.createdById,
      projectId: mission.projectId,
      idempotencyKey: mission.idempotencyKey,
      status: mission.status,
      currentStep: mission.currentStep,
      currentStepLabel: MARKETING_MISSION_STEP_LABELS[step] ?? mission.currentStep,
      progressPercent: mission.progressPercent,
      steps: mission.stepsJson,
      blueprint: mission.blueprintJson,
      error: mission.errorJson ?? null,
      attemptCount: mission.attemptCount ?? 0,
      readyAt: mission.readyAt ?? null,
      createdAt: mission.createdAt,
      updatedAt: mission.updatedAt,
      drafts: mission.drafts ?? [],
      assets: (mission as { assets?: unknown[] }).assets ?? [],
      orchestrator: 'marketing-autopilot-a-z',
      draftOnly: true,
      liveActionsEnabled: false,
    };
  }
}
