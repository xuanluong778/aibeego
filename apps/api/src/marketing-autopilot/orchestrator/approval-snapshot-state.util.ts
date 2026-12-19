import { ForbiddenException } from '@nestjs/common';
import {
  canRoleOrPermissionsApproveAutopilot,
  evaluateApprovalSnapshotValidity,
  markApprovalSnapshotRevoked,
  stableSnapshotHash,
  type ApprovalValidationOutcome,
  type LiveApprovalValidationAsset,
  type MarketingMissionApprovalSnapshot,
} from '@marketingspa/shared';
import type { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';

export type ResolvedApproverAuthority = {
  found: boolean;
  isActive: boolean;
  allowed: boolean;
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
};

export type LiveAssetSnapshotState = {
  entityType: string;
  entityId: string;
  assetVersion: number;
  contentHash: string;
  updatedAt: string | null;
  deleted: boolean;
};

type MinimalMissionAsset = {
  module: string;
  entityType: string;
  entityId: string;
  status: string;
  adapter?: string | null;
  metadataJson?: unknown;
};

function asObj(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function stripRuntimeMetadata(metadataJson: unknown): Record<string, unknown> {
  const obj = { ...asObj(metadataJson) };
  delete obj.lastExecution;
  delete obj.lastGate;
  return obj;
}

export function extractAssetVersion(metadataJson: unknown): number {
  const raw = asObj(metadataJson).assetVersion;
  return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 ? raw : 1;
}

/**
 * Tải quyền hiện hành từ DB của người duyệt (không tin JWT cũ hoặc cờ AI tự cấp).
 */
export async function loadApproverAuthority(
  prisma: PrismaService,
  organizationId: string,
  actor: Pick<AuthUser, 'id' | 'email' | 'name' | 'role' | 'permissions'> & { isAi?: boolean },
): Promise<ResolvedApproverAuthority> {
  if (actor.isAi) {
    return {
      found: false,
      isActive: false,
      allowed: false,
      id: actor.id,
      email: actor.email,
      name: actor.name,
      role: actor.role ?? '',
      permissions: actor.permissions ?? [],
    };
  }

  const row = await prisma.user.findFirst({
    where: {
      id: actor.id,
      organizationId,
      deletedAt: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      role: {
        select: {
          code: true,
          permissions: {
            select: {
              permission: { select: { code: true } },
            },
          },
        },
      },
    },
  });

  if (!row) {
    return {
      found: false,
      isActive: false,
      allowed: false,
      id: actor.id,
      email: actor.email,
      name: actor.name,
      role: '',
      permissions: [],
    };
  }

  const role = row.role?.code ?? actor.role ?? '';
  const permissions = (row.role?.permissions ?? []).map((rp) => rp.permission.code);
  const allowed = canRoleOrPermissionsApproveAutopilot({
    role,
    permissions,
    isActive: row.isActive,
    isAi: false,
  });

  return {
    found: true,
    isActive: row.isActive,
    allowed,
    id: row.id,
    email: row.email,
    name: row.name,
    role,
    permissions,
  };
}

/**
 * Kiểm tra thẩm quyền duyệt mission trực tiếp từ DB — chặn AI và role không đủ quyền.
 */
export async function assertCanApproveMission(
  prisma: PrismaService,
  organizationId: string,
  actor: Pick<AuthUser, 'id' | 'email' | 'name' | 'role' | 'permissions'> & { isAi?: boolean },
): Promise<ResolvedApproverAuthority> {
  if (actor.isAi) {
    throw new ForbiddenException(
      'AI chỉ được tạo đề xuất và bản nháp, không được tự phê duyệt hoặc tự mở rộng quyền hạn.',
    );
  }
  const auth = await loadApproverAuthority(prisma, organizationId, actor);
  if (!auth.allowed) {
    throw new ForbiddenException(
      'Chỉ Chủ sở hữu / Quản lý hoặc tài khoản đang hoạt động có quyền duyệt chiến dịch mới được phê duyệt/thu hồi Autopilot.',
    );
  }
  return auth;
}

/**
 * Tải version & contentHash live của từng tài nguyên thuộc mission để khóa khi duyệt
 * và đối chiếu lại ngay trước khi thực thi.
 */
export async function loadLiveAssetSnapshotStates(
  prisma: PrismaService,
  organizationId: string,
  assets: MinimalMissionAsset[],
): Promise<Record<string, LiveAssetSnapshotState>> {
  const byType = new Map<string, MinimalMissionAsset[]>();
  for (const a of assets) {
    const list = byType.get(a.entityType) ?? [];
    list.push(a);
    byType.set(a.entityType, list);
  }

  const idsOf = (type: string) =>
    Array.from(new Set((byType.get(type) ?? []).map((a) => a.entityId)));

  const autoPostIds = idsOf('auto_post');
  const campaignIds = idsOf('messaging_campaign');
  const automationIds = idsOf('automation_flow');
  const chatbotIds = idsOf('chatbot_bot');
  const adDraftIds = idsOf('ad_draft');
  const funnelIds = idsOf('funnel_recommendation');
  const emailDraftIds = idsOf('email_campaign');

  const [
    autoPosts,
    campaigns,
    automations,
    chatbots,
    adDrafts,
    funnelSpecs,
    funnelRecs,
    emailDrafts,
  ] = await Promise.all([
    autoPostIds.length
      ? prisma.autoPost.findMany({
          where: { organizationId, id: { in: autoPostIds } },
          select: {
            id: true,
            topic: true,
            caption: true,
            fanpageId: true,
            fanpagePageId: true,
            scheduledAt: true,
            targetAudience: true,
            promotion: true,
            cta: true,
            hashtags: true,
            imageUrl: true,
            linkUrl: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    campaignIds.length
      ? prisma.messagingCampaign.findMany({
          where: { organizationId, id: { in: campaignIds } },
          select: {
            id: true,
            name: true,
            channel: true,
            channelConnectionId: true,
            integrationId: true,
            messageTemplateId: true,
            scheduledAt: true,
            segmentConfig: true,
            variables: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    automationIds.length
      ? prisma.automationFlow.findMany({
          where: { organizationId, id: { in: automationIds } },
          select: {
            id: true,
            name: true,
            triggerType: true,
            channel: true,
            delayMinutes: true,
            triggerConfig: true,
            actions: true,
            quietHoursStart: true,
            quietHoursEnd: true,
            maxSendsPerDay: true,
            cooldownMinutes: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    chatbotIds.length
      ? prisma.chatbotBot.findMany({
          where: { organizationId, id: { in: chatbotIds } },
          select: {
            id: true,
            botName: true,
            greeting: true,
            consultationTone: true,
            mainServices: true,
            websiteUrl: true,
            allowedDomains: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    adDraftIds.length
      ? prisma.adDraft.findMany({
          where: { organizationId, id: { in: adDraftIds } },
          select: {
            id: true,
            platform: true,
            objective: true,
            budget: true,
            audience: true,
            headline: true,
            content: true,
            cta: true,
            landingPage: true,
            creative: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    funnelIds.length
      ? prisma.marketingAutopilotFunnelSpec.findMany({
          where: { organizationId, id: { in: funnelIds } },
          select: {
            id: true,
            prompt: true,
            selectedSlug: true,
            completeSpec: true,
            chatbotBotId: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    funnelIds.length
      ? prisma.funnelRecommendation.findMany({
          where: { organizationId, id: { in: funnelIds } },
          select: {
            id: true,
            prompt: true,
            selectedSlug: true,
            completeSpec: true,
            chatbotBotId: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    emailDraftIds.length
      ? prisma.marketingAutopilotEmailDraft.findMany({
          where: { organizationId, id: { in: emailDraftIds } },
          select: {
            id: true,
            name: true,
            subject: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const autoPostMap = new Map(autoPosts.map((r) => [r.id, r]));
  const campaignMap = new Map(campaigns.map((r) => [r.id, r]));
  const automationMap = new Map(automations.map((r) => [r.id, r]));
  const chatbotMap = new Map(chatbots.map((r) => [r.id, r]));
  const adDraftMap = new Map(adDrafts.map((r) => [r.id, r]));
  const funnelSpecMap = new Map(funnelSpecs.map((r) => [r.id, r]));
  const funnelRecMap = new Map(funnelRecs.map((r) => [r.id, r]));
  const emailDraftMap = new Map(emailDrafts.map((r) => [r.id, r]));

  const out: Record<string, LiveAssetSnapshotState> = {};

  for (const asset of assets) {
    const key = `${asset.entityType}:${asset.entityId}`;
    const assetVersion = extractAssetVersion(asset.metadataJson);
    const metaPayload = stripRuntimeMetadata(asset.metadataJson);

    let entityPayload: Record<string, unknown> | null = null;
    let updatedAt: string | null = null;
    let deleted = false;

    switch (asset.entityType) {
      case 'auto_post': {
        const row = autoPostMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            topic: row.topic,
            caption: row.caption,
            fanpageId: row.fanpageId,
            fanpagePageId: row.fanpagePageId,
            scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
            targetAudience: row.targetAudience,
            promotion: row.promotion,
            cta: row.cta,
            hashtags: row.hashtags,
            imageUrl: row.imageUrl,
            linkUrl: row.linkUrl,
          };
        }
        break;
      }
      case 'messaging_campaign': {
        const row = campaignMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            name: row.name,
            channel: row.channel,
            channelConnectionId: row.channelConnectionId,
            integrationId: row.integrationId,
            messageTemplateId: row.messageTemplateId,
            scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
            segmentConfig: row.segmentConfig,
            variables: row.variables,
          };
        }
        break;
      }
      case 'automation_flow': {
        const row = automationMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            name: row.name,
            triggerType: row.triggerType,
            channel: row.channel,
            delayMinutes: row.delayMinutes,
            triggerConfig: row.triggerConfig,
            actions: row.actions,
            quietHoursStart: row.quietHoursStart,
            quietHoursEnd: row.quietHoursEnd,
            maxSendsPerDay: row.maxSendsPerDay,
            cooldownMinutes: row.cooldownMinutes,
          };
        }
        break;
      }
      case 'chatbot_bot': {
        const row = chatbotMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            botName: row.botName,
            greeting: row.greeting,
            consultationTone: row.consultationTone,
            mainServices: row.mainServices,
            websiteUrl: row.websiteUrl,
            allowedDomains: row.allowedDomains,
          };
        }
        break;
      }
      case 'ad_draft': {
        const row = adDraftMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            platform: row.platform,
            objective: row.objective,
            budget: row.budget != null ? Number(row.budget) : null,
            audience: row.audience,
            headline: row.headline,
            content: row.content,
            cta: row.cta,
            landingPage: row.landingPage,
            creative: row.creative,
          };
        }
        break;
      }
      case 'funnel_recommendation': {
        const spec = funnelSpecMap.get(asset.entityId);
        const rec = funnelRecMap.get(asset.entityId);
        if (!spec && !rec) {
          deleted = true;
        } else if (spec) {
          updatedAt = spec.updatedAt.toISOString();
          entityPayload = {
            prompt: spec.prompt,
            selectedSlug: spec.selectedSlug,
            completeSpec: spec.completeSpec,
            chatbotBotId: spec.chatbotBotId,
          };
        } else if (rec) {
          updatedAt = rec.updatedAt.toISOString();
          entityPayload = {
            prompt: rec.prompt,
            selectedSlug: rec.selectedSlug,
            completeSpec: rec.completeSpec,
            chatbotBotId: rec.chatbotBotId,
          };
        }
        break;
      }
      case 'email_campaign': {
        const row = emailDraftMap.get(asset.entityId);
        if (!row) {
          deleted = true;
        } else {
          updatedAt = row.updatedAt.toISOString();
          entityPayload = {
            name: row.name,
            subject: row.subject,
          };
        }
        break;
      }
      default: {
        entityPayload = metaPayload;
        break;
      }
    }

    out[key] = {
      entityType: asset.entityType,
      entityId: asset.entityId,
      assetVersion,
      deleted,
      updatedAt,
      contentHash: stableSnapshotHash({
        entityType: asset.entityType,
        entityId: asset.entityId,
        assetVersion,
        entity: entityPayload,
        metadata: metaPayload,
      }),
    };
  }

  return out;
}

/**
 * Trích xuất scope hiện hành từ mission + project + blueprint + domain assets
 * để đối chiếu với Approval Snapshot trước khi thực thi.
 */
export function extractLiveMissionScope(input: {
  snapshot: MarketingMissionApprovalSnapshot;
  projectMonthlyBudget?: number | null;
  blueprintJson?: unknown;
  assets?: MinimalMissionAsset[];
  autoPostFanpagePageId?: string | null;
  autoPostScheduledAt?: string | null;
}): {
  audience: unknown;
  channels: string[];
  fanpageTargetPageId: string | null;
  monthlyBudgetVnd: number | null;
  plannedPublishAt: string | null;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
} {
  const bp = asObj(input.blueprintJson);
  const plan = asObj(bp.plan);
  const analysis = asObj(bp.analysis);
  const pkg = input.snapshot.approvalPackage;

  const livePlanAudience = plan.customersTarget ?? null;
  const audienceChanged =
    livePlanAudience !== null &&
    stableSnapshotHash(livePlanAudience) !== stableSnapshotHash(input.snapshot.audience);
  const audience = audienceChanged
    ? livePlanAudience
    : (pkg?.audienceTargeting ?? plan.customersTarget ?? input.snapshot.audience);

  const rawChannels: string[] =
    Array.isArray(bp.channels) && bp.channels.length > 0
      ? bp.channels.map(String)
      : Array.isArray(plan.channels) && plan.channels.length > 0
        ? plan.channels.map(String)
        : Array.isArray(analysis.suggestedChannels) && analysis.suggestedChannels.length > 0
          ? analysis.suggestedChannels.map(String)
          : (input.snapshot.scope?.allowedChannels ?? input.snapshot.channels ?? []);

  const planBudgetObj = asObj(plan.budget);
  const planMonthlyBudget =
    typeof planBudgetObj.monthlyBudget === 'number' ? planBudgetObj.monthlyBudget : null;

  const monthlyBudgetVnd =
    typeof planMonthlyBudget === 'number'
      ? planMonthlyBudget
      : typeof input.projectMonthlyBudget === 'number' && !('monthlyBudget' in planBudgetObj)
        ? input.projectMonthlyBudget
        : (input.snapshot.scope?.monthlyBudgetVnd ?? null);

  const auto = asObj(plan.automation);
  const quietHoursStart =
    typeof auto.quietHoursStart === 'string'
      ? auto.quietHoursStart
      : (input.snapshot.scope?.quietHoursStart ?? null);
  const quietHoursEnd =
    typeof auto.quietHoursEnd === 'string'
      ? auto.quietHoursEnd
      : (input.snapshot.scope?.quietHoursEnd ?? null);

  const fanpageTargetPageId =
    input.autoPostFanpagePageId !== undefined
      ? input.autoPostFanpagePageId
      : (input.snapshot.scope?.fanpageTargetPageId ?? null);

  const plannedPublishAt =
    input.autoPostScheduledAt !== undefined
      ? input.autoPostScheduledAt
      : (input.snapshot.scope?.plannedPublishAt ?? null);

  return {
    audience,
    channels: rawChannels.map((c) => c.toUpperCase()),
    fanpageTargetPageId,
    monthlyBudgetVnd,
    plannedPublishAt,
    quietHoursStart,
    quietHoursEnd,
  };
}

/**
 * Kiểm tra toàn diện hiệu lực phê duyệt trước thực thi hoặc khi trả trạng thái chi tiết.
 */
export async function verifyMissionApprovalForExecution(input: {
  prisma: PrismaService;
  organizationId: string;
  approval: {
    id: string;
    version: number;
    approvedById: string;
    approvedAt: Date;
    runStatus: string;
    snapshotJson?: unknown;
  };
  mission: {
    id: string;
    blueprintJson: unknown;
    project?: { monthlyBudget?: unknown } | null;
    assets: MinimalMissionAsset[];
  };
  liveGuardrail?: {
    emergencyStop?: boolean;
    maxDailyAdSpend?: number | null;
    maxCampaignBudget?: number | null;
  } | null;
  now?: Date;
}): Promise<{
  outcome: ApprovalValidationOutcome;
  liveAssetStates: Record<string, LiveAssetSnapshotState>;
  approverAuthority: ResolvedApproverAuthority;
}> {
  const snapshot = (input.approval.snapshotJson ?? {}) as MarketingMissionApprovalSnapshot;

  const snapAutoPostIds = (snapshot.assets ?? [])
    .filter((a) => a.entityType === 'auto_post')
    .map((a) => a.entityId);

  const [approverAuthority, liveAssetStates, autoPostRows] = await Promise.all([
    loadApproverAuthority(input.prisma, input.organizationId, {
      id: input.approval.approvedById,
      email: snapshot.approver?.email ?? '',
      name: snapshot.approver?.name ?? '',
      role: snapshot.approver?.role ?? '',
      permissions: snapshot.approver?.permissions ?? [],
    }),
    loadLiveAssetSnapshotStates(input.prisma, input.organizationId, input.mission.assets),
    snapAutoPostIds.length > 0
      ? input.prisma.autoPost.findMany({
          where: { id: { in: snapAutoPostIds }, organizationId: input.organizationId },
          select: { id: true, status: true, fanpagePageId: true, scheduledAt: true },
        })
      : Promise.resolve([]),
  ]);

  const autoPostById = new Map(autoPostRows.map((p) => [p.id, p]));
  const orderedSnapPosts = snapAutoPostIds
    .map((id) => autoPostById.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const primaryAutoPost = orderedSnapPosts[0] ?? null;
  const scheduledAutoPost = orderedSnapPosts.find((p) => p.scheduledAt != null) ?? primaryAutoPost;
  const allSnapPostsPublished =
    orderedSnapPosts.length > 0 && orderedSnapPosts.every((p) => p.status === 'PUBLISHED');

  const liveAssets: LiveApprovalValidationAsset[] = Object.values(liveAssetStates).map((s) => ({
    entityType: s.entityType,
    entityId: s.entityId,
    assetVersion: s.assetVersion,
    contentHash: s.contentHash,
    deleted: s.deleted,
  }));

  const projectMonthlyBudget =
    input.mission.project?.monthlyBudget != null
      ? Number(input.mission.project.monthlyBudget)
      : undefined;

  const liveScope = extractLiveMissionScope({
    snapshot,
    projectMonthlyBudget,
    blueprintJson: input.mission.blueprintJson,
    assets: input.mission.assets,
    autoPostFanpagePageId: primaryAutoPost
      ? (primaryAutoPost.fanpagePageId ?? null)
      : (snapshot.scope?.fanpageTargetPageId ?? null),
    autoPostScheduledAt: scheduledAutoPost?.scheduledAt
      ? scheduledAutoPost.scheduledAt.toISOString()
      : allSnapPostsPublished
        ? (snapshot.scope?.plannedPublishAt ?? null)
        : (snapshot.scope?.plannedPublishAt ?? null),
  });

  const outcome = evaluateApprovalSnapshotValidity({
    snapshot,
    runStatus: input.approval.runStatus,
    liveApproverActive: approverAuthority.found ? approverAuthority.isActive : false,
    liveApproverRole: approverAuthority.role,
    liveApproverPermissions: approverAuthority.permissions,
    liveGuardrail: input.liveGuardrail ?? null,
    liveScope,
    liveAssets,
    now: input.now ?? new Date(),
  });

  return { outcome, liveAssetStates, approverAuthority };
}

export { markApprovalSnapshotRevoked };
