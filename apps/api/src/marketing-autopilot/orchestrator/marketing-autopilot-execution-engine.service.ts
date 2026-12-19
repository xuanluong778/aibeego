/**
 * Execution Engine + Guardrail — after Approval Snapshot, activate assets via existing services.
 * Gate order: Permission → Integration Health → Approval → Guardrail → Execute.
 * Soft-skip BLOCKED_INTEGRATION; never outbound without approval + allow* flags.
 */
import { Injectable, Logger, Optional } from '@nestjs/common';
import { Prisma } from '@marketingspa/database';
import {
  DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL,
  evaluateExecutionGate,
  normalizeGuardrailFromDb,
  resolveExecutionActionForAsset,
  type MarketingAutopilotExecutionAction,
  type MarketingAutopilotGuardrailConfig,
} from '@marketingspa/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AutomationService } from '../../automation/automation.service';
import { MessagingCampaignService } from '../../messaging-campaign/messaging-campaign.service';
import { EmailMarketingService } from '../compat/domain-stubs';
import { ChatbotCskhService } from '../../chatbot-cskh/chatbot-cskh.service';
import { AiAdsManagerService } from '../../ai-ads-manager/ai-ads-manager.service';
import { AutoPostService } from '../../auto-post/auto-post.service';
import { FunnelLifecycleService } from '../compat/domain-stubs';
import { ChatbotBotStatus } from '@marketingspa/database';
import { createHash } from 'node:crypto';
import {
  actionOutcome,
  legacyAssetStatus,
  legacyExecutionResult,
  executionReceipt,
  safeExecutionData,
  safeExecutionText,
  dependencyPhaseForAsset,
  findBlockingDependencyFailure,
  isAutoPostLiveExecutionPermitted,
  sortAssetsByDependencyOrder,
  summarizeMissionExecutionOutcome,
  type ActionOutcome,
  type ExecutionState,
  type ExecutionReceipt,
  type MissionExecutionOutcomeSummary,
} from './execution-outcome';
import { verifyMissionApprovalForExecution } from './approval-snapshot-state.util';

export type ExecutionEngineResult = {
  missionId: string;
  approvalId: string;
  approvalVersion?: number;
  executed: number;
  blocked: number;
  failed: number;
  skipped: number;
  queued: number;
  unsupported: number;
  unknown: number;
  stopped?: number;
  blockedApprovalStatus?: 'REVOKED' | 'EXPIRED' | 'PERMISSION_REVOKED' | 'SCOPE_INVALIDATED';
  approvalValidationReasonCode?: string;
  outcomeSummary?: MissionExecutionOutcomeSummary;
  actions: Array<{
    module: string;
    entityType: string;
    entityId: string;
    action: string | null;
    result: string;
    message: string;
    executionState?: ExecutionState;
    reasonCode?: string;
    receipt?: ExecutionReceipt;
  }>;
};

@Injectable()
export class MarketingAutopilotExecutionEngineService {
  private readonly logger = new Logger(MarketingAutopilotExecutionEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly automation: AutomationService,
    private readonly messaging: MessagingCampaignService,
    private readonly email: EmailMarketingService,
    private readonly chatbot: ChatbotCskhService,
    private readonly aiAds: AiAdsManagerService,
    private readonly funnelLifecycle: FunnelLifecycleService,
    @Optional() private readonly autoPost?: AutoPostService,
  ) {}

  async getOrCreateGuardrail(organizationId: string): Promise<MarketingAutopilotGuardrailConfig> {
    const existing = await this.prisma.marketingAutopilotGuardrail.findUnique({
      where: { organizationId },
    });
    if (existing) return normalizeGuardrailFromDb(existing);

    const created = await this.prisma.marketingAutopilotGuardrail.create({
      data: {
        organizationId,
        maxDailyAdSpend: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.maxDailyAdSpend,
        maxCampaignBudget: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.maxCampaignBudget,
        maxBudgetIncreasePercent: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.maxBudgetIncreasePercent,
        allowedChannels: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowedChannels,
        allowFacebookPublish: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowFacebookPublish,
        allowGoogleAdsPublish: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowGoogleAdsPublish,
        allowEmailSend: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowEmailSend,
        allowZaloSend: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowZaloSend,
        allowAutomationActivation: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.allowAutomationActivation,
        stopLossCpl: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.stopLossCpl,
        stopLossCpa: DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL.stopLossCpa,
      },
    });
    return normalizeGuardrailFromDb(created);
  }

  /**
   * Run execution for an approved mission. Soft-fails per asset; never kills whole mission.
   */
  async executeApprovedMission(input: {
    user: AuthUser;
    missionId: string;
    approvalId: string;
  }): Promise<ExecutionEngineResult> {
    const { user, missionId, approvalId } = input;

    const mission = await this.prisma.marketingMission.findFirst({
      where: { id: missionId, organizationId: user.organizationId },
      include: {
        project: { select: { monthlyBudget: true } },
        assets: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!mission) {
      return {
        missionId,
        approvalId,
        executed: 0,
        blocked: 1,
        failed: 0,
        skipped: 0,
        queued: 0,
        unsupported: 0,
        unknown: 0,
        actions: [
          {
            module: '',
            entityType: 'mission',
            entityId: missionId,
            action: null,
            result: 'BLOCKED_PERMISSION',
            message: 'Mission not found for tenant',
          },
        ],
      };
    }

    const approval = await this.prisma.marketingMissionApproval.findFirst({
      where: {
        id: approvalId,
        missionId,
        organizationId: user.organizationId,
      },
    });
    if (!approval) {
      return {
        missionId,
        approvalId,
        executed: 0,
        blocked: 1,
        failed: 0,
        skipped: 0,
        queued: 0,
        unsupported: 0,
        unknown: 0,
        actions: [
          {
            module: '',
            entityType: 'approval',
            entityId: approvalId,
            action: null,
            result: 'BLOCKED_APPROVAL',
            message: 'Approval snapshot missing or wrong tenant',
          },
        ],
      };
    }

    const snapshot = (approval.snapshotJson ?? {}) as {
      assets?: Array<{ module: string; entityType: string; entityId: string }>;
      budget?: { plan?: { monthlyBudget?: number } };
    };
    const snapshotAssetIds = new Set(
      (snapshot.assets ?? []).map((a) => `${a.entityType}:${a.entityId}`),
    );

    const guardrail = await this.getOrCreateGuardrail(user.organizationId);
    const verification = await verifyMissionApprovalForExecution({
      prisma: this.prisma,
      organizationId: user.organizationId,
      approval,
      mission,
      liveGuardrail: guardrail,
    });

    if (!verification.outcome.valid && verification.outcome.status !== 'VALID') {
      const blockedStatus = verification.outcome.status;
      const nextRunStatus = blockedStatus === 'SCOPE_INVALIDATED' ? 'INVALIDATED' : blockedStatus;
      if (approval.runStatus !== 'REVOKED' || nextRunStatus === 'REVOKED') {
        await this.prisma.marketingMissionApproval.update({
          where: { id: approval.id },
          data: {
            runStatus: nextRunStatus,
            completedAt: new Date(),
          },
        });
      }

      const blockResult =
        verification.outcome.status === 'PERMISSION_REVOKED'
          ? 'BLOCKED_PERMISSION'
          : 'BLOCKED_APPROVAL';

      await this.audit.log({
        organizationId: user.organizationId,
        userId: user.id,
        action: `AUTOPILOT_EXEC_${blockResult}`,
        entityType: 'MARKETING_MISSION_APPROVAL',
        entityId: approval.id,
        metadata: {
          missionId,
          approvalVersion: approval.version,
          validationStatus: verification.outcome.status,
          reasonCode: verification.outcome.reasonCode,
          scopeViolations: verification.outcome.scopeViolations,
          message: safeExecutionText(verification.outcome.message),
        },
      });

      return {
        missionId,
        approvalId,
        executed: 0,
        blocked: mission.assets.length || 1,
        failed: 0,
        skipped: 0,
        queued: 0,
        unsupported: 0,
        unknown: 0,
        blockedApprovalStatus: blockedStatus,
        approvalValidationReasonCode: verification.outcome.reasonCode,
        actions: [
          {
            module: '',
            entityType: 'approval',
            entityId: approvalId,
            action: null,
            result: blockResult,
            message: verification.outcome.message,
            reasonCode: verification.outcome.reasonCode,
          },
        ],
      };
    }

    const proposedBudget =
      typeof snapshot.budget?.plan?.monthlyBudget === 'number'
        ? snapshot.budget.plan.monthlyBudget / 30
        : null;

    const results: ExecutionEngineResult['actions'] = [];
    let executed = 0;
    let blocked = 0;
    let failed = 0;
    let skipped = 0;
    let queued = 0;
    let unsupported = 0;
    let unknown = 0;
    let stopped = 0;

    const orderedAssets = sortAssetsByDependencyOrder(mission.assets);
    const priorOutcomes = new Map<
      string,
      {
        phase: number;
        module: string;
        entityType: string;
        entityId: string;
        executionState?: ExecutionState;
        result: string;
        reasonCode?: string;
      }
    >();

    for (const asset of orderedAssets) {
      const action = resolveExecutionActionForAsset({
        module: asset.module,
        entityType: asset.entityType,
        preferSend: false,
      });

      if (!action) {
        skipped += 1;
        results.push({
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          action: null,
          result: 'SKIPPED',
          message: 'No executable action for module',
        });
        await this.writeLogs({
          user,
          missionId,
          approvalId,
          asset,
          action: 'SKIP',
          before: { status: asset.status },
          gate: {
            ok: false,
            stage: 'EXECUTE',
            result: 'SKIPPED',
            message: 'No executable action',
          },
          after: { status: asset.status },
        });
        continue;
      }

      const assetKey = `${asset.entityType}:${asset.entityId}`;
      const assetPhase = dependencyPhaseForAsset(asset);
      const before = {
        status: asset.status,
        module: asset.module,
        approvalVersion: approval.version,
        dependencyPhase: assetPhase,
        operationId: createHash('sha256')
          .update(JSON.stringify([user.organizationId, missionId, approvalId, asset.id, action]))
          .digest('hex'),
      };

      // Mid-run stop check: dừng bước chưa chạy nhưng giữ nguyên bước đã hoàn tất trước đó
      const liveStopState = await this.prisma.marketingMissionApproval.findFirst({
        where: { id: approvalId, organizationId: user.organizationId },
        select: { runStatus: true },
      });
      if (
        asset.status === 'STOPPED' ||
        liveStopState?.runStatus === 'STOPPED' ||
        liveStopState?.runStatus === 'STOPPED_PARTIAL' ||
        liveStopState?.runStatus === 'REVOKED'
      ) {
        stopped += 1;
        blocked += 1;
        const stopMsg =
          'Bước chưa chạy đã được dừng theo lệnh dừng/thu hồi; không hoàn tác bước đã thực hiện trước đó.';
        await this.writeLogs({
          user,
          missionId,
          approvalId,
          asset,
          action,
          before,
          gate: { ok: false, stage: 'STOP', result: 'STOPPED', message: stopMsg },
          after: { status: 'STOPPED', reasonCode: 'STOPPED_BEFORE_EXECUTION' },
        });
        await this.prisma.marketingMissionAsset.update({
          where: { id: asset.id },
          data: {
            status: 'STOPPED',
            metadataJson: {
              ...((asset.metadataJson as object) ?? {}),
              lastGate: {
                result: 'STOPPED',
                reasonCode: 'STOPPED_BEFORE_EXECUTION',
                stage: 'STOP',
                message: stopMsg,
                at: new Date().toISOString(),
              },
            } as Prisma.InputJsonValue,
          },
        });
        results.push({
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          action,
          result: 'STOPPED',
          message: stopMsg,
          executionState: 'BLOCKED',
          reasonCode: 'STOPPED_BEFORE_EXECUTION',
        });
        continue;
      }

      // Dependency check: bước phụ thuộc chỉ chạy khi bước nền không bị lỗi/chặn
      const depBlock = findBlockingDependencyFailure({ asset, priorOutcomes });
      if (depBlock) {
        blocked += 1;
        await this.writeLogs({
          user,
          missionId,
          approvalId,
          asset,
          action,
          before,
          gate: {
            ok: false,
            stage: 'DEPENDENCY',
            result: 'BLOCKED_DEPENDENCY',
            message: depBlock.message,
          },
          after: {
            status: 'BLOCKED_DEPENDENCY',
            reasonCode: 'DEPENDENCY_FAILED',
            failedDependency: depBlock.depKey,
          },
        });
        await this.prisma.marketingMissionAsset.update({
          where: { id: asset.id },
          data: {
            status: 'BLOCKED_DEPENDENCY',
            metadataJson: {
              ...((asset.metadataJson as object) ?? {}),
              lastGate: {
                result: 'BLOCKED_DEPENDENCY',
                reasonCode: 'DEPENDENCY_FAILED',
                failedDependency: depBlock.depKey,
                stage: 'DEPENDENCY',
                message: depBlock.message,
                at: new Date().toISOString(),
              },
            } as Prisma.InputJsonValue,
          },
        });
        priorOutcomes.set(assetKey, {
          phase: assetPhase,
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          executionState: 'BLOCKED',
          result: 'BLOCKED_DEPENDENCY',
          reasonCode: 'DEPENDENCY_FAILED',
        });
        results.push({
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          action,
          result: 'BLOCKED_DEPENDENCY',
          message: depBlock.message,
          executionState: 'BLOCKED',
          reasonCode: 'DEPENDENCY_FAILED',
        });
        continue;
      }

      const inSnapshot = snapshotAssetIds.has(assetKey);
      const invalidatedAsset = verification.outcome.invalidatedAssets[assetKey];

      const integration = invalidatedAsset
        ? { ok: true, reason: undefined }
        : await this.checkIntegrationHealth(user.organizationId, action, asset);

      const gate = evaluateExecutionGate({
        permissionOk:
          mission.organizationId === user.organizationId && verification.approverAuthority.allowed,
        integrationOk: integration.ok,
        integrationReason: integration.reason,
        approvalOk: !!approval && inSnapshot && !invalidatedAsset,
        approvalReason: invalidatedAsset
          ? invalidatedAsset.message
          : inSnapshot
            ? undefined
            : `Asset không thuộc Approval Snapshot v${approval.version}`,
        guardrail,
        action,
        channel: this.channelForAction(action, asset),
        proposedBudget:
          action === 'ENABLE_ADS_CAMPAIGN' || action === 'PUBLISH_ADS_DRAFT'
            ? proposedBudget
            : null,
      });

      await this.writeLogs({
        user,
        missionId,
        approvalId,
        asset,
        action,
        before,
        gate,
        phaseOnly: 'BEFORE',
      });

      if (!gate.ok) {
        blocked += 1;
        priorOutcomes.set(assetKey, {
          phase: assetPhase,
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          executionState: 'BLOCKED',
          result: gate.result,
          reasonCode: gate.stage,
        });
        results.push({
          module: asset.module,
          entityType: asset.entityType,
          entityId: asset.entityId,
          action,
          result: gate.result,
          message: gate.message,
          executionState: 'BLOCKED',
          reasonCode: gate.stage,
        });
        await this.prisma.marketingMissionAsset.update({
          where: { id: asset.id },
          data: {
            status: gate.result,
            metadataJson: {
              ...((asset.metadataJson as object) ?? {}),
              lastGate: {
                result: gate.result,
                stage: gate.stage,
                message: gate.message,
                at: new Date().toISOString(),
              },
            } as Prisma.InputJsonValue,
          },
        });
        await this.writeLogs({
          user,
          missionId,
          approvalId,
          asset,
          action,
          before,
          gate,
          after: { status: gate.result },
          phaseOnly: 'AFTER',
        });
        // Soft — continue other independent assets
        continue;
      }

      const execAfter = await this.executeOnce({
        user,
        missionId,
        approvalId,
        approvalVersion: approval.version,
        asset,
        action,
      });
      const result = legacyExecutionResult(execAfter.executionState);
      if (execAfter.executionState === 'COMPLETED') executed += 1;
      else if (execAfter.executionState === 'BLOCKED') blocked += 1;
      else if (execAfter.executionState === 'FAILED' || execAfter.executionState === 'UNKNOWN') {
        failed += 1;
        if (execAfter.executionState === 'UNKNOWN') unknown += 1;
      } else if (['QUEUED', 'PROCESSING', 'ACCEPTED'].includes(execAfter.executionState))
        queued += 1;
      else {
        skipped += 1;
        if (execAfter.executionState === 'UNSUPPORTED') unsupported += 1;
      }
      priorOutcomes.set(assetKey, {
        phase: assetPhase,
        module: asset.module,
        entityType: asset.entityType,
        entityId: asset.entityId,
        executionState: execAfter.executionState,
        result,
        reasonCode: execAfter.reasonCode,
      });
      results.push({
        module: asset.module,
        entityType: asset.entityType,
        entityId: asset.entityId,
        action,
        result,
        message: execAfter.message,
        executionState: execAfter.executionState,
        reasonCode: execAfter.reasonCode,
        receipt: execAfter.receipt,
      });
      try {
        await this.writeLogs({
          user,
          missionId,
          approvalId,
          asset,
          action,
          before,
          gate: { ...gate, result, message: execAfter.message },
          after: {
            ...execAfter.after,
            executionState: execAfter.executionState,
            reasonCode: execAfter.reasonCode,
            receipt: execAfter.receipt,
          },
          phaseOnly: 'AFTER',
        });
      } catch {
        // The durable asset receipt is authoritative. Do not repeat an action because audit failed.
        this.logger.warn(`[execution] ${action}: after-log unavailable; inspect asset receipt`);
      }
    }

    const outcomeSummary = summarizeMissionExecutionOutcome({
      executed,
      blocked,
      failed,
      skipped,
      queued,
      unsupported,
      unknown,
      stopped,
      actions: results,
    });

    return {
      missionId,
      approvalId,
      approvalVersion: approval.version,
      executed,
      blocked,
      failed,
      skipped,
      queued,
      unsupported,
      unknown,
      stopped,
      outcomeSummary,
      actions: results,
    };
  }

  /** Persist a claim before side effects. A stale/crashed claim requires reconciliation, never resend. */
  private async executeOnce(input: {
    user: AuthUser;
    missionId: string;
    approvalId: string;
    approvalVersion?: number;
    asset: {
      id: string;
      module: string;
      entityType: string;
      entityId: string;
      status: string;
      metadataJson: unknown;
    };
    action: MarketingAutopilotExecutionAction;
  }): Promise<ActionOutcome & { receipt: ExecutionReceipt }> {
    const { user, missionId, approvalId, approvalVersion, asset, action } = input;
    const operationId = createHash('sha256')
      .update(JSON.stringify([user.organizationId, missionId, approvalId, asset.id, action]))
      .digest('hex');
    const metadata = (
      asset.metadataJson &&
      typeof asset.metadataJson === 'object' &&
      !Array.isArray(asset.metadataJson)
        ? asset.metadataJson
        : {}
    ) as Record<string, unknown>;
    const previous = metadata.lastExecution as
      | {
          operationId?: string;
          executionState?: ExecutionState;
          receipt?: ExecutionReceipt;
          message?: string;
          reasonCode?: string;
        }
      | undefined;
    const identity = {
      operationId,
      organizationId: user.organizationId,
      missionId,
      approvalId,
      ...(approvalVersion ? { approvalVersion } : {}),
      assetId: asset.id,
      action,
      startedAt: new Date().toISOString(),
    };
    const unconfirmed = () => {
      const result = actionOutcome(
        'UNKNOWN',
        'RECONCILIATION_REQUIRED',
        'Kết quả chưa rõ; cần đối soát trước khi thực hiện lại',
      );
      return { ...result, receipt: executionReceipt(identity, result) };
    };
    const replay = (prior: typeof previous) => {
      const receipt = prior?.receipt;
      if (
        prior?.operationId !== operationId ||
        !receipt ||
        receipt.version !== 1 ||
        receipt.operationId !== operationId ||
        receipt.organizationId !== user.organizationId ||
        receipt.assetId !== asset.id ||
        receipt.missionId !== missionId ||
        receipt.approvalId !== approvalId ||
        receipt.action !== action ||
        receipt.executionState !== prior.executionState
      )
        return unconfirmed();
      if (receipt.executionState === 'PROCESSING' || receipt.executionState === 'UNKNOWN')
        return unconfirmed();
      if (
        ['COMPLETED', 'QUEUED', 'ACCEPTED'].includes(receipt.executionState) &&
        (!receipt.recordId || receipt.recordId !== asset.entityId || receipt.source === 'NONE')
      )
        return unconfirmed();
      return {
        ...actionOutcome(
          receipt.executionState,
          receipt.reasonCode,
          safeExecutionText(prior?.message ?? 'Đã có kết quả cho thao tác này'),
        ),
        receipt,
      };
    };
    if (previous?.operationId === operationId) return replay(previous);
    if (
      previous?.executionState === 'UNKNOWN' ||
      previous?.executionState === 'PROCESSING' ||
      (!previous?.receipt && ['EXECUTED', 'QUEUED', 'RUNNING'].includes(asset.status))
    )
      return unconfirmed();

    const freshApproval = await this.prisma.marketingMissionApproval.findFirst({
      where: { id: approvalId, organizationId: user.organizationId, missionId },
      select: { runStatus: true, snapshotJson: true },
    });
    const freshValidity = (
      freshApproval?.snapshotJson as {
        validity?: { expiresAt?: string; revokedAt?: string | null };
      } | null
    )?.validity;
    if (
      !freshApproval ||
      freshApproval.runStatus === 'REVOKED' ||
      freshApproval.runStatus === 'EXPIRED' ||
      freshApproval.runStatus === 'INVALIDATED' ||
      freshValidity?.revokedAt ||
      (freshValidity?.expiresAt && Date.now() > Date.parse(freshValidity.expiresAt))
    ) {
      const blockedOutcome = actionOutcome(
        'BLOCKED',
        'APPROVAL_REVOKED_OR_EXPIRED',
        'Phê duyệt đã bị thu hồi, hết hạn hoặc mất hiệu lực trước thời điểm thực thi.',
      );
      return {
        ...blockedOutcome,
        receipt: executionReceipt(identity, blockedOutcome),
      };
    }

    const processing = actionOutcome(
      'PROCESSING',
      'CLAIMED',
      'Đã nhận xử lý, chưa xác nhận kết quả',
    );
    const claimReceipt = executionReceipt(identity, processing);
    const claimMetadata = {
      ...metadata,
      lastExecution: {
        operationId,
        approvalId,
        action,
        executionState: 'PROCESSING',
        receipt: claimReceipt,
      },
    };
    const claimed = await this.prisma.marketingMissionAsset.updateMany({
      where: {
        id: asset.id,
        organizationId: user.organizationId,
        missionId,
        metadataJson: { equals: asset.metadataJson as Prisma.InputJsonValue },
      },
      data: { status: 'RUNNING', metadataJson: claimMetadata as Prisma.InputJsonValue },
    });
    if (claimed.count !== 1) {
      const current = await this.prisma.marketingMissionAsset.findFirst({
        where: { id: asset.id, organizationId: user.organizationId, missionId },
      });
      return replay(
        (current?.metadataJson as typeof claimMetadata | undefined)
          ?.lastExecution as typeof previous,
      );
    }

    let outcome: ActionOutcome;
    try {
      outcome = await this.performExecute(user, action, asset);
    } catch (error) {
      this.logger.warn(
        `[execution] ${operationId}: ${safeExecutionText(error instanceof Error ? error.message : error)}`,
      );
      outcome = actionOutcome(
        'UNKNOWN',
        'RECONCILIATION_REQUIRED',
        'Chưa xác nhận kết quả thực thi; không tự thử lại trước khi đối soát',
      );
    }
    outcome.message = safeExecutionText(outcome.message);
    const receipt = executionReceipt(identity, outcome);
    try {
      const saved = await this.prisma.marketingMissionAsset.updateMany({
        where: {
          id: asset.id,
          organizationId: user.organizationId,
          missionId,
          metadataJson: { path: ['lastExecution', 'operationId'], equals: operationId },
        },
        data: {
          status: legacyAssetStatus(outcome.executionState),
          metadataJson: {
            ...metadata,
            lastExecution: {
              operationId,
              approvalId,
              action,
              result: legacyExecutionResult(outcome.executionState),
              executionState: outcome.executionState,
              reasonCode: outcome.reasonCode,
              message: outcome.message,
              at: receipt.observedAt,
              receipt,
            },
          } as Prisma.InputJsonValue,
        },
      });
      if (saved.count !== 1) return unconfirmed();
    } catch {
      this.logger.warn(
        `[execution] ${operationId}: receipt persistence unavailable; reconciliation required`,
      );
      return unconfirmed();
    }
    return { ...outcome, receipt };
  }

  /**
   * Explicit pre-approval probe — always BLOCKED_APPROVAL for outbound actions.
   * Used by tests / safety checks; never executes.
   */
  probeWithoutApproval(input: {
    action: MarketingAutopilotExecutionAction;
    organizationId: string;
    actorOrganizationId: string;
    guardrail?: MarketingAutopilotGuardrailConfig;
  }) {
    return evaluateExecutionGate({
      permissionOk: input.organizationId === input.actorOrganizationId,
      integrationOk: true,
      approvalOk: false,
      guardrail: input.guardrail ?? DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL,
      action: input.action,
    });
  }

  private channelForAction(
    action: MarketingAutopilotExecutionAction,
    asset: { module: string },
  ): string | null {
    if (action.includes('ZALO') || asset.module === 'ZALO') return 'ZALO';
    if (action.includes('EMAIL') || asset.module === 'EMAIL') return 'EMAIL';
    if (action.includes('FACEBOOK') || asset.module === 'CONTENT') return 'FACEBOOK';
    if (action === 'ENABLE_ADS_CAMPAIGN' || asset.module === 'ADS') return 'FACEBOOK';
    if (asset.module === 'CAMPAIGN') return 'MESSENGER';
    return null;
  }

  private async checkIntegrationHealth(
    organizationId: string,
    action: MarketingAutopilotExecutionAction,
    _asset: { module: string; entityType: string; entityId: string },
  ): Promise<{ ok: boolean; reason?: string }> {
    // Local-only / DB activations do not need external integrations
    if (
      action === 'ACTIVATE_AUTOMATION' ||
      action === 'ACTIVATE_CHATBOT' ||
      action === 'PUBLISH_FUNNEL' ||
      action === 'PUBLISH_ADS_DRAFT' ||
      action === 'SCHEDULE_EMAIL' ||
      action === 'SCHEDULE_CAMPAIGN'
    ) {
      return { ok: true };
    }

    if (action === 'SCHEDULE_ZALO' || action === 'SEND_ZALO') {
      const oa = await this.prisma.messagingChannelConnection.findFirst({
        where: {
          organizationId,
          providerKind: 'ZALO_OA',
          status: { notIn: ['DISCONNECTED', 'ERROR'] },
        },
      });
      if (!oa) {
        return { ok: false, reason: 'Chưa kết nối Zalo OA' };
      }
      return { ok: true };
    }

    if (action === 'PUBLISH_FACEBOOK_CONTENT' || action === 'SEND_EMAIL') {
      if (action === 'PUBLISH_FACEBOOK_CONTENT') {
        const fbPage = await this.prisma.autoPostFacebookPage.findFirst({
          where: {
            connection: {
              organizationId,
              status: 'CONNECTED',
            },
          },
          select: { id: true },
        });
        const fb = fbPage
          ? null
          : await this.prisma.messagingChannelConnection.findFirst({
              where: {
                organizationId,
                providerKind: 'MESSENGER',
                status: { notIn: ['DISCONNECTED', 'ERROR'] },
              },
            });
        const adMeta =
          fbPage || fb
            ? null
            : await this.prisma.adConnection.findFirst({
                where: {
                  organizationId,
                  provider: 'META',
                  status: 'CONNECTED',
                },
              });
        if (!fbPage && !fb && !adMeta) {
          return { ok: false, reason: 'Chưa kết nối Facebook/Meta' };
        }
        return { ok: true };
      }
      // SEND_EMAIL — require at least a sender domain row if any; else soft-block
      const domain = null as { id: string } | null;
      if (!domain) {
        return { ok: false, reason: 'Chưa cấu hình Email sender domain' };
      }
      return { ok: true };
    }

    if (action === 'ENABLE_ADS_CAMPAIGN') {
      const conn = await this.prisma.adConnection.findFirst({
        where: {
          organizationId,
          status: 'CONNECTED',
          provider: { in: ['META', 'GOOGLE'] },
        },
      });
      if (!conn) {
        return { ok: false, reason: 'Chưa kết nối Meta/Google Ads' };
      }
      return { ok: true };
    }

    return { ok: true };
  }

  private async performExecute(
    user: AuthUser,
    action: MarketingAutopilotExecutionAction,
    asset: { module: string; entityType: string; entityId: string; status: string },
  ): Promise<ActionOutcome> {
    const orgId = user.organizationId;

    switch (action) {
      case 'ACTIVATE_AUTOMATION': {
        const flow = await this.prisma.automationFlow.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!flow) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Automation không tồn tại hoặc không thuộc tổ chức',
          );
        }
        const updated = await this.automation.approveFlow(orgId, asset.entityId, user.id);
        return updated.id === asset.entityId && updated.isActive === true
          ? actionOutcome(
              'COMPLETED',
              'LOCAL_STATE_CONFIRMED',
              'Automation đã được kích hoạt; chưa xác nhận gửi tin',
              { isActive: true, id: updated.id },
            )
          : actionOutcome(
              'UNKNOWN',
              'STATE_NOT_CONFIRMED',
              'Chưa xác nhận trạng thái kích hoạt automation',
            );
      }
      case 'ACTIVATE_CHATBOT': {
        const bot = await this.prisma.chatbotBot.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!bot) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Chatbot không tồn tại hoặc không thuộc tổ chức',
          );
        }
        const updated = await this.chatbot.updateBot(orgId, asset.entityId, {
          status: ChatbotBotStatus.ACTIVE,
        } as any);
        return updated.id === asset.entityId && updated.status === ChatbotBotStatus.ACTIVE
          ? actionOutcome(
              'COMPLETED',
              'LOCAL_STATE_CONFIRMED',
              'Chatbot đã được kích hoạt; chưa xác nhận gửi tin',
              { status: updated.status, id: updated.id },
            )
          : actionOutcome(
              'UNKNOWN',
              'STATE_NOT_CONFIRMED',
              'Chưa xác nhận trạng thái kích hoạt chatbot',
            );
      }
      case 'PUBLISH_FUNNEL': {
        const rec = await this.prisma.marketingAutopilotFunnelSpec.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!rec) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Không tìm thấy bản nháp phễu trong tổ chức',
          );
        }
        if (!rec.completeSpec) {
          return actionOutcome(
            'DRAFT',
            'INCOMPLETE_DRAFT',
            'Phễu thiếu nội dung hoàn chỉnh, vẫn là bản nháp',
            { status: rec.status },
          );
        }
        if (!this.funnelLifecycle.supportsLivePublish) {
          return actionOutcome(
            'UNSUPPORTED',
            'LIVE_ADAPTER_UNAVAILABLE',
            'Tích hợp Autopilot hiện chỉ tạo nháp phễu, chưa hỗ trợ xuất bản',
          );
        }
        const published = await this.funnelLifecycle.publish(
          user,
          asset.entityId,
          'Autopilot approval execution',
          false,
        );
        return published.status === 'ACTIVE' || published.status === 'PUBLISHED'
          ? actionOutcome('COMPLETED', 'LOCAL_STATE_CONFIRMED', 'Dịch vụ phễu xác nhận xuất bản', {
              status: published.status,
              id: asset.entityId,
            })
          : actionOutcome('UNKNOWN', 'STATE_NOT_CONFIRMED', 'Dịch vụ chưa xác nhận xuất bản phễu');
      }
      case 'SCHEDULE_EMAIL': {
        const camp = await this.prisma.marketingAutopilotEmailDraft.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!camp) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Không tìm thấy bản nháp email trong tổ chức',
          );
        }
        return actionOutcome(
          'DRAFT',
          'DRAFT_ONLY',
          'Email vẫn là bản nháp, chưa xếp lịch hoặc gửi',
          { status: camp.status, id: camp.id },
        );
      }
      case 'SEND_EMAIL': {
        // Do not route drafts to the separate live email module implicitly.
        return actionOutcome(
          'UNSUPPORTED',
          'LIVE_ADAPTER_UNAVAILABLE',
          'Tích hợp email Autopilot chưa hỗ trợ gửi',
        );
      }
      case 'SCHEDULE_ZALO':
      case 'SCHEDULE_CAMPAIGN': {
        const camp = await this.prisma.messagingCampaign.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!camp) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Không tìm thấy chiến dịch tin nhắn trong tổ chức',
          );
        }
        const when = new Date(Date.now() + 24 * 3600 * 1000);
        const scheduled = await this.messaging.schedule(
          orgId,
          asset.entityId,
          { scheduledAt: when.toISOString() } as any,
          user.id,
        );
        return scheduled.id === asset.entityId &&
          scheduled.status === 'SCHEDULED' &&
          scheduled.scheduledAt
          ? actionOutcome('QUEUED', 'SCHEDULE_CONFIRMED', 'Chiến dịch đã xếp lịch, chưa gửi', {
              id: scheduled.id,
              status: scheduled.status,
              scheduledAt: new Date(scheduled.scheduledAt).toISOString(),
            })
          : actionOutcome('UNKNOWN', 'STATE_NOT_CONFIRMED', 'Chưa xác nhận lịch gửi chiến dịch');
      }
      case 'SEND_ZALO': {
        const started = await this.messaging.start(orgId, asset.entityId, user.id);
        return started.id === asset.entityId && started.status === 'PLANNING'
          ? actionOutcome(
              'QUEUED',
              'PLANNER_QUEUED',
              'Chiến dịch đang chờ lập danh sách gửi, chưa gửi',
              { id: started.id, status: started.status },
            )
          : actionOutcome(
              'UNKNOWN',
              'STATE_NOT_CONFIRMED',
              'Chưa xác nhận chiến dịch đã vào hàng đợi',
            );
      }
      case 'PUBLISH_FACEBOOK_CONTENT': {
        if (asset.entityType !== 'auto_post') {
          return actionOutcome(
            'UNSUPPORTED',
            'NOT_AN_AUTOPOST_ASSET',
            'Tài nguyên nội dung tham khảo/kịch bản không phải bài Auto-Post Facebook; giữ ở trạng thái nháp',
            { entityType: asset.entityType },
          );
        }
        if (!this.autoPost) {
          return actionOutcome(
            'DEFERRED',
            'EXPLICIT_PUBLISH_REQUIRED',
            'Nội dung Facebook chưa được xuất bản; cần AutoPostService để đăng/xếp lịch',
            { deferred: true },
          );
        }
        const post = await this.prisma.autoPost.findFirst({
          where: { id: asset.entityId, organizationId: orgId },
        });
        if (!post) {
          return actionOutcome(
            'BLOCKED',
            'ENTITY_UNAVAILABLE',
            'Bài Auto-Post không tồn tại hoặc không thuộc tổ chức',
          );
        }
        if (post.status === 'PUBLISHED' && post.facebookPostId) {
          return actionOutcome(
            'COMPLETED',
            'PROVIDER_RECEIPT_CONFIRMED',
            'Bài viết đã có biên nhận xuất bản trên Fanpage; bỏ qua để chống lặp',
            {
              id: post.id,
              status: post.status,
              facebookPostId: post.facebookPostId,
              facebookPermalink: post.facebookPermalink ?? null,
              deduplicated: true,
            },
          );
        }
        if (post.status === 'PUBLISHING') {
          return actionOutcome(
            'UNKNOWN',
            'RECONCILIATION_REQUIRED',
            'Bài viết đang ở trạng thái PUBLISHING / chờ đối soát từ Facebook; không tự đăng lại',
            { id: post.id, status: post.status },
          );
        }
        if (post.status === 'SCHEDULED' && post.scheduledAt) {
          return actionOutcome(
            'QUEUED',
            'SCHEDULE_CONFIRMED',
            'Bài viết đã được lên lịch đăng trước đó; giữ nguyên lịch để chống lặp',
            {
              id: post.id,
              status: post.status,
              scheduledAt: post.scheduledAt.toISOString(),
              deduplicated: true,
            },
          );
        }
        if (!isAutoPostLiveExecutionPermitted(process.env)) {
          return actionOutcome(
            'BLOCKED',
            'PRODUCTION_AUTOPUBLISH_DISABLED',
            'Đang ở môi trường production và chưa bật AUTOPILOT_LIVE_FACEBOOK_PUBLISH=true; chặn tự động chạy chiến dịch production',
            {
              id: post.id,
              status: post.status,
              environment: process.env.NODE_ENV ?? 'unknown',
            },
          );
        }

        if (post.scheduledAt && post.scheduledAt.getTime() > Date.now() + 5_000) {
          try {
            const scheduled = await this.autoPost.schedule(post.userId, orgId, {
              postId: post.id,
              scheduledAt: post.scheduledAt.toISOString(),
              ...(post.fanpageId ? { fanpageIds: [post.fanpageId] } : {}),
            } as any);
            const item = Array.isArray((scheduled as { items?: unknown[] })?.items)
              ? (
                  scheduled as {
                    items: Array<{ id: string; status: string; scheduledAt?: string | null }>;
                  }
                ).items[0]
              : (scheduled as { id: string; status: string; scheduledAt?: string | null });
            if (item?.id === post.id && item?.status === 'SCHEDULED') {
              return actionOutcome(
                'QUEUED',
                'SCHEDULE_CONFIRMED',
                'Đã xếp lịch đăng Fanpage qua AutoPostService (chưa xuất bản thật)',
                {
                  id: item.id,
                  status: item.status,
                  scheduledAt: item.scheduledAt ?? post.scheduledAt.toISOString(),
                  fanpagePageId: post.fanpagePageId ?? null,
                },
              );
            }
            return actionOutcome(
              'UNKNOWN',
              'STATE_NOT_CONFIRMED',
              'Chưa xác nhận được trạng thái lên lịch từ AutoPostService',
              { id: post.id },
            );
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            const refreshed = await this.prisma.autoPost.findFirst({
              where: { id: post.id, organizationId: orgId },
              select: { status: true, errorMessage: true },
            });
            if (refreshed?.status === 'SCHEDULED') {
              return actionOutcome('QUEUED', 'SCHEDULE_CONFIRMED', 'Đã xếp lịch Auto-Post', {
                id: post.id,
                status: refreshed.status,
              });
            }
            if (refreshed?.status === 'FAILED') {
              return actionOutcome('FAILED', 'SCHEDULE_FAILED', refreshed.errorMessage ?? msg);
            }
            return actionOutcome('BLOCKED', 'PRECONDITION_OR_PERMISSION_FAILED', msg);
          }
        }

        try {
          const published = await this.autoPost.publishNow(post.userId, orgId, post.id);
          const pub = published as {
            id?: string;
            status?: string;
            facebookPostId?: string | null;
            facebookPermalink?: string | null;
            errorMessage?: string | null;
          };
          if (pub?.status === 'PUBLISHED' && pub.facebookPostId) {
            return actionOutcome(
              'COMPLETED',
              'PROVIDER_RECEIPT_CONFIRMED',
              'Đã đăng bài lên Fanpage và nhận biên nhận Facebook Graph',
              {
                id: pub.id ?? post.id,
                status: pub.status,
                facebookPostId: pub.facebookPostId,
                facebookPermalink: pub.facebookPermalink ?? null,
                fanpagePageId: post.fanpagePageId ?? null,
              },
            );
          }
          if (pub?.status === 'FAILED') {
            return actionOutcome(
              'FAILED',
              'PROVIDER_PUBLISH_FAILED',
              pub.errorMessage ?? 'Đăng bài Fanpage thất bại',
              { id: post.id, status: pub.status },
            );
          }
          return actionOutcome(
            'UNKNOWN',
            'RECONCILIATION_REQUIRED',
            'AutoPostService không trả về biên nhận facebookPostId; cần đối soát trước khi thử lại',
            { id: post.id, status: pub?.status ?? null },
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const refreshed = await this.prisma.autoPost.findFirst({
            where: { id: post.id, organizationId: orgId },
            select: {
              status: true,
              facebookPostId: true,
              facebookPermalink: true,
              errorMessage: true,
            },
          });
          if (refreshed?.status === 'PUBLISHED' && refreshed.facebookPostId) {
            return actionOutcome(
              'COMPLETED',
              'PROVIDER_RECEIPT_CONFIRMED',
              'Đã xác nhận bài viết xuất bản trên Fanpage',
              {
                id: post.id,
                status: refreshed.status,
                facebookPostId: refreshed.facebookPostId,
                facebookPermalink: refreshed.facebookPermalink ?? null,
              },
            );
          }
          if (
            refreshed?.status === 'PUBLISHING' ||
            refreshed?.errorMessage?.startsWith('RECONCILIATION_REQUIRED:')
          ) {
            return actionOutcome(
              'UNKNOWN',
              'RECONCILIATION_REQUIRED',
              refreshed.errorMessage ??
                'Lỗi không xác định khi gọi Facebook; cần đối soát và không tự đăng lại',
              { id: post.id, status: refreshed.status },
            );
          }
          if (refreshed?.status === 'FAILED') {
            return actionOutcome(
              'FAILED',
              'PROVIDER_PUBLISH_FAILED',
              refreshed.errorMessage ?? msg,
              { id: post.id, status: refreshed.status },
            );
          }
          return actionOutcome('BLOCKED', 'PRECONDITION_OR_PERMISSION_FAILED', msg, {
            id: post.id,
            status: refreshed?.status ?? post.status,
          });
        }
      }
      case 'PUBLISH_ADS_DRAFT': {
        return actionOutcome(
          'UNSUPPORTED',
          'LIVE_ADAPTER_UNAVAILABLE',
          'Autopilot chưa hỗ trợ xuất bản quảng cáo thật; bản nháp được giữ nguyên',
        );
      }
      case 'ENABLE_ADS_CAMPAIGN': {
        return actionOutcome(
          'UNSUPPORTED',
          'LIVE_ADAPTER_UNAVAILABLE',
          'Chưa hỗ trợ tự bật chiến dịch quảng cáo từ bản nháp',
        );
      }
      default:
        return actionOutcome('UNSUPPORTED', 'ACTION_UNSUPPORTED', 'Hành động chưa được hỗ trợ');
    }
  }

  private async writeLogs(input: {
    user: AuthUser;
    missionId: string;
    approvalId: string;
    asset: { module: string; entityType: string; entityId: string };
    action: string;
    before: Record<string, unknown>;
    gate: {
      ok: boolean;
      stage: string;
      result: string;
      message: string;
    };
    after?: Record<string, unknown>;
    phaseOnly?: 'BEFORE' | 'AFTER';
  }) {
    const base = {
      organizationId: input.user.organizationId,
      missionId: input.missionId,
      approvalId: input.approvalId,
      module: input.asset.module,
      entityType: input.asset.entityType,
      entityId: input.asset.entityId,
      action: input.action,
      checkStage: input.gate.stage,
      result: input.gate.result,
      message: safeExecutionText(input.gate.message),
      beforeJson: safeExecutionData(input.before) as Prisma.InputJsonValue,
      afterJson: safeExecutionData(input.after ?? {}) as Prisma.InputJsonValue,
    };

    const phases =
      input.phaseOnly === 'BEFORE'
        ? (['BEFORE'] as const)
        : input.phaseOnly === 'AFTER'
          ? (['AFTER'] as const)
          : (['BEFORE', 'AFTER'] as const);

    for (const phase of phases) {
      await this.prisma.marketingAutopilotExecutionLog.create({
        data: { ...base, phase },
      });
    }

    // Parallel org audit log (redacts secrets)
    await this.audit.log({
      organizationId: input.user.organizationId,
      userId: input.user.id,
      action: `AUTOPILOT_EXEC_${input.phaseOnly ?? 'GATE'}_${input.gate.result}`,
      entityType: 'MARKETING_AUTOPILOT_ASSET',
      entityId: input.asset.entityId,
      metadata: {
        missionId: input.missionId,
        approvalId: input.approvalId,
        module: input.asset.module,
        executionAction: input.action,
        stage: input.gate.stage,
        result: input.gate.result,
        message: safeExecutionText(input.gate.message),
        ...(typeof input.before.operationId === 'string'
          ? { operationId: input.before.operationId }
          : {}),
        // explicitly never include tokens
      },
    });
  }
}
