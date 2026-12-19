/**
 * Approval-first Autopilot — mission lifecycle + immutable approval snapshot helpers.
 * Additive; keeps legacy PENDING/RUNNING generation statuses readable.
 */
import { z } from 'zod';

/** Full approval-first lifecycle (generation + post-approve run). */
export const MARKETING_MISSION_LIFECYCLE_STATUSES = [
  'DRAFT',
  'GENERATING',
  'READY_FOR_APPROVAL',
  'APPROVED',
  'QUEUED',
  'RUNNING',
  'FAILED',
  'BLOCKED',
  // Legacy aliases kept for backward compatibility
  'PENDING',
] as const;

export type MarketingMissionLifecycleStatus = (typeof MARKETING_MISSION_LIFECYCLE_STATUSES)[number];

/** Statuses while AI is still building drafts (poll UI). */
export const MARKETING_MISSION_GENERATING_STATUSES = [
  'DRAFT',
  'PENDING',
  'GENERATING',
  'RUNNING', // legacy: used during generation before GENERATING existed
] as const;

export function isMarketingMissionGenerating(status: string): boolean {
  return (MARKETING_MISSION_GENERATING_STATUSES as readonly string[]).includes(status);
}

/** Terminal for generation phase (show approve actions). */
export function isMarketingMissionReadyForApproval(status: string): boolean {
  return status === 'READY_FOR_APPROVAL';
}

export function isMarketingMissionPostApproval(status: string): boolean {
  return status === 'APPROVED' || status === 'QUEUED' || status === 'RUNNING';
}

export const autopilotReadinessGapSchema = z.object({
  code: z.string(),
  module: z.string(),
  severity: z.enum(['BLOCKING', 'WARNING', 'UNSUPPORTED']),
  label: z.string(),
  reason: z.string(),
  unsupported: z.boolean().optional(),
});

export type AutopilotReadinessGap = z.infer<typeof autopilotReadinessGapSchema>;

export const autopilotCostItemSchema = z.object({
  amountVnd: z.number().nonnegative(),
  isEstimated: z.literal(true),
  note: z.string(),
});

export const autopilotCapacityCheckSchema = z.object({
  inventory: z.object({
    checked: z.boolean(),
    status: z.enum(['SUFFICIENT', 'LOW_STOCK', 'OUT_OF_STOCK', 'NO_DATA']),
    matchedProductName: z.string().nullable().optional(),
    stockQty: z.number().nullable().optional(),
    message: z.string(),
  }),
  scheduleAvailability: z.object({
    checked: z.boolean(),
    status: z.enum(['AVAILABLE', 'LIMITED', 'CONFLICT_OR_FULL', 'NO_DATA']),
    matchedServiceName: z.string().nullable().optional(),
    upcomingBookedCount: z.number().int().nonnegative().nullable().optional(),
    activeStaffCount: z.number().int().nonnegative().nullable().optional(),
    windowDays: z.number().int().positive(),
    message: z.string(),
  }),
});

export type AutopilotCapacityCheck = z.infer<typeof autopilotCapacityCheckSchema>;

export const marketingAutopilotApprovalPackageSchema = z.object({
  version: z.literal(2).default(2),
  outboundActivatedOnCreate: z.literal(false),
  goal: z.object({
    primaryGoal: z.string(),
    productName: z.string(),
    kpi: z.string(),
  }),
  audienceTargeting: z.object({
    include: z.object({
      targetProfile: z.string(),
      targetArea: z.string(),
    }),
    exclude: z.array(z.string()),
  }),
  content: z.object({
    totalCount: z.number().int().nonnegative(),
    autoPostCount: z.number().int().nonnegative(),
    teleprompterCount: z.number().int().nonnegative(),
    adsCopyCount: z.number().int().nonnegative(),
    fanpageTarget: z
      .object({
        id: z.string().optional(),
        pageId: z.string(),
        pageName: z.string(),
      })
      .nullable(),
  }),
  funnel: z.object({
    stages: z.array(z.string()),
    funnelAssetId: z.string().nullable(),
    livePublishSupported: z.boolean(),
  }),
  schedule: z.object({
    timezone: z.string(),
    plannedPublishAt: z.string().nullable(),
    plannedCampaignStartAt: z.string().nullable(),
    quietHours: z.object({
      start: z.string().nullable(),
      end: z.string().nullable(),
    }),
  }),
  channelReadiness: z.array(
    z.object({
      channel: z.string(),
      status: z.enum(['READY_DRAFT', 'MISSING_CONNECTION', 'UNSUPPORTED', 'DRAFT_ONLY']),
      detail: z.string(),
    }),
  ),
  costBreakdown: z.object({
    currency: z.literal('VND'),
    allEstimated: z.literal(true),
    aiCost: autopilotCostItemSchema.extend({
      creditsEstimated: z.number().nonnegative(),
    }),
    messagingCost: autopilotCostItemSchema.extend({
      estimatedRecipients: z.number().int().nonnegative(),
      channelUnitCostVnd: z.number().nonnegative(),
    }),
    adsCost: autopilotCostItemSchema.extend({
      monthlyBudgetVnd: z.number().nonnegative(),
      dailyBudgetVnd: z.number().nonnegative(),
    }),
    totalEstimatedCostVnd: z.number().nonnegative(),
  }),
  stopConditions: z.object({
    maxDailyAdSpend: z.number().nullable(),
    maxCampaignBudget: z.number().nullable(),
    stopLossCpl: z.number().nullable(),
    stopLossCpa: z.number().nullable(),
    emergencyStop: z.boolean(),
    outboundStops: z.array(z.string()),
  }),
  capacityCheck: autopilotCapacityCheckSchema,
  gaps: z.array(autopilotReadinessGapSchema),
});

export type MarketingAutopilotApprovalPackage = z.infer<
  typeof marketingAutopilotApprovalPackageSchema
>;

export const APPROVAL_VALIDITY_DEFAULT_TTL_HOURS = 72;

export const AUTOPILOT_APPROVER_ROLES = ['OWNER', 'SUPER_ADMIN', 'MANAGER'] as const;
export const AUTOPILOT_APPROVER_PERMISSIONS = [
  'campaign.send',
  'automation.campaign.approve',
] as const;

/** Kiểm tra actor con người có quyền phê duyệt / thu hồi Autopilot (AI không bao giờ tự mở rộng quyền). */
export function canRoleOrPermissionsApproveAutopilot(actor: {
  role?: string | null;
  permissions?: string[] | null;
  isActive?: boolean | null;
  isAi?: boolean | null;
}): boolean {
  if (actor.isAi === true) return false;
  if (actor.isActive === false) return false;
  const role = String(actor.role ?? '').trim().toUpperCase();
  if ((AUTOPILOT_APPROVER_ROLES as readonly string[]).includes(role)) return true;
  const perms = Array.isArray(actor.permissions) ? actor.permissions : [];
  return perms.some((p) => (AUTOPILOT_APPROVER_PERMISSIONS as readonly string[]).includes(p));
}

function stableSortValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stableSortValue);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      const val = (v as Record<string, unknown>)[k];
      if (val !== undefined) out[k] = stableSortValue(val);
    }
    return out;
  }
  return v;
}

/** Hash ổn định 64-bit FNV-1a thuần JS (chạy được cả browser lẫn Node) để khóa phiên bản/phạm vi. */
export function stableSnapshotHash(input: unknown): string {
  const json = JSON.stringify(stableSortValue(input)) ?? 'null';
  let h1 = 0xcbf29ce484222325n;
  let h2 = 0x100000001b3n;
  for (let i = 0; i < json.length; i += 1) {
    const c = BigInt(json.charCodeAt(i));
    h1 ^= c;
    h1 = (h1 * 0x100000001b3n) & 0xffffffffffffffffn;
    h2 ^= c + BigInt(i & 0xff);
    h2 = (h2 * 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
  }
  return `${h1.toString(16).padStart(16, '0')}${h2.toString(16).padStart(16, '0')}`;
}

export const marketingMissionApprovalSnapshotSchema = z.object({
  version: z.number().int().positive(),
  missionId: z.string().uuid(),
  projectId: z.string().uuid(),
  organizationId: z.string().uuid(),
  strategy: z.record(z.string(), z.unknown()),
  assets: z.array(
    z.object({
      module: z.string(),
      entityType: z.string(),
      entityId: z.string(),
      status: z.string(),
      adapter: z.string().optional(),
      assetVersion: z.number().int().positive().optional(),
      contentHash: z.string().optional(),
      updatedAt: z.string().nullable().optional(),
    }),
  ),
  budget: z.record(z.string(), z.unknown()),
  channels: z.array(z.string()),
  kpi: z.unknown().optional(),
  confidence: z.unknown().optional(),
  risks: z.array(z.string()).optional(),
  audience: z.unknown().optional(),
  funnel: z.unknown().optional(),
  contentCount: z.number().int().nonnegative().optional(),
  automation: z.unknown().optional(),
  campaign: z.unknown().optional(),
  email: z.unknown().optional(),
  zalo: z.unknown().optional(),
  ads: z.unknown().optional(),
  approvalPackage: marketingAutopilotApprovalPackageSchema.optional(),
  approver: z.object({
    id: z.string().uuid(),
    email: z.string().optional(),
    name: z.string().optional(),
    role: z.string().optional(),
    permissions: z.array(z.string()).optional(),
  }),
  authorization: z
    .object({
      verifiedAt: z.string(),
      grantedByRoleOrPermission: z.string(),
      aiAuthorityExpanded: z.literal(false),
    })
    .optional(),
  scope: z
    .object({
      audienceHash: z.string(),
      allowedChannels: z.array(z.string()),
      fanpageTargetPageId: z.string().nullable(),
      monthlyBudgetVnd: z.number().nonnegative(),
      maxDailyAdSpendVnd: z.number().nullable(),
      maxCampaignBudgetVnd: z.number().nullable(),
      plannedPublishAt: z.string().nullable(),
      quietHoursStart: z.string().nullable(),
      quietHoursEnd: z.string().nullable(),
    })
    .optional(),
  validity: z
    .object({
      ttlHours: z.number().positive(),
      approvedAt: z.string(),
      expiresAt: z.string(),
      revokedAt: z.string().nullable(),
      revokedById: z.string().nullable(),
      revocationReason: z.string().nullable(),
    })
    .optional(),
  approvedAt: z.string(),
  draftOnlyAtApproval: z.literal(true).optional(),
  liveActionsEnabled: z.literal(false).optional(),
});

export type MarketingMissionApprovalSnapshot = z.infer<
  typeof marketingMissionApprovalSnapshotSchema
>;

export type MissionApprovalSummary = {
  progressPercent: number;
  status: string;
  currentStep: string;
  currentStepLabel?: string;
  strategy: string;
  audience: string;
  funnel: string;
  contentCount: number;
  automation: string;
  campaign: string;
  email: string;
  zalo: string;
  ads: string;
  budget: string;
  kpi: string;
  confidence: string;
  risk: string;
  canApprove: boolean;
  approvalPackage?: MarketingAutopilotApprovalPackage;
  approval?: {
    id: string;
    version: number;
    approvedAt: string;
    approvedById: string;
    runStatus: string;
  } | null;
};

export type AutopilotReadinessFacts = {
  fanpageTarget?: { id?: string; pageId: string; pageName: string } | null;
  hasZaloOa?: boolean;
  hasMessengerConnection?: boolean;
  hasVerifiedEmailDomain?: boolean;
  hasMetaOrGoogleAdsConnection?: boolean;
  supportsFunnelLivePublish?: boolean;
  supportsEmailLiveSend?: boolean;
  supportsAdsLivePublish?: boolean;
  branchCount?: number;
  ragDocumentCount?: number;
  optedInMessagingCustomerCount?: number;
  subscribedEmailContactCount?: number;
  creditAvailable?: number | null;
  capacityCheck?: AutopilotCapacityCheck;
  guardrail?: {
    maxDailyAdSpend?: number | null;
    maxCampaignBudget?: number | null;
    stopLossCpl?: number | null;
    stopLossCpa?: number | null;
    emergencyStop?: boolean;
  } | null;
  estimatedRecipients?: number;
  plannedPublishAt?: string | null;
  plannedCampaignStartAt?: string | null;
  quietHours?: { start: string | null; end: string | null };
  extraGaps?: AutopilotReadinessGap[];
};

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asStr(v: unknown, fallback = '—'): string {
  if (typeof v === 'string' && v.trim()) return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}

function countByModule(assets: Array<{ module?: string }>, module: string): number {
  return assets.filter((a) => String(a.module ?? '').toUpperCase() === module).length;
}

export function buildAutopilotApprovalPackage(input: {
  plan?: unknown;
  analysis?: unknown;
  blueprint?: unknown;
  assets?: Array<{
    module?: string;
    entityType?: string;
    entityId?: string;
    status?: string;
    metadataJson?: unknown;
  }>;
  readiness?: AutopilotReadinessFacts | null;
}): MarketingAutopilotApprovalPackage {
  const plan = asObj(input.plan);
  const analysis = asObj(input.analysis);
  const blueprint = asObj(input.blueprint);
  const offer = asObj(plan.offer);
  const customers = asObj(plan.customersTarget);
  const funnel = asObj(plan.funnel);
  const budget = asObj(plan.budget);
  const kpi = asObj(plan.kpi);
  const assets = input.assets ?? [];
  const readiness = input.readiness ?? {};

  const funnelStages = Array.isArray(funnel.stages)
    ? funnel.stages
        .map((s) => asObj(s).name)
        .filter((n): n is string => typeof n === 'string' && !!n)
    : Array.isArray(blueprint.funnelStages)
      ? (blueprint.funnelStages as Array<Record<string, unknown>>)
          .map((s) => asStr(s.name, ''))
          .filter(Boolean)
      : [];

  const rawChannels = Array.isArray(blueprint.channels)
    ? (blueprint.channels as unknown[]).filter((c): c is string => typeof c === 'string')
    : Array.isArray(analysis.suggestedChannels)
      ? (analysis.suggestedChannels as unknown[]).filter((c): c is string => typeof c === 'string')
      : [];
  const channels = rawChannels.length ? rawChannels : ['FACEBOOK', 'ZALO', 'EMAIL'];

  const autoPostAssets = assets.filter((a) => a.entityType === 'auto_post');
  const teleprompterCount = assets.filter(
    (a) => a.entityType === 'content_teleprompter_source',
  ).length;
  const adsCopyCount = assets.filter(
    (a) =>
      a.entityType === 'content_teleprompter_source' &&
      asObj(a.metadataJson).kind === 'ads_copy',
  ).length;
  const funnelAsset = assets.find((a) => a.entityType === 'funnel_recommendation');

  const fanpageTarget = readiness.fanpageTarget ?? null;
  const gaps: AutopilotReadinessGap[] = [...(readiness.extraGaps ?? [])];

  if (!fanpageTarget) {
    gaps.push({
      code: 'MISSING_FANPAGE_CONNECTION',
      module: 'CONTENT',
      severity: 'WARNING',
      label: 'Chưa chọn / kết nối Fanpage đăng bài',
      reason:
        'Các bài Auto-Post Facebook mới ở dạng nháp; cần kết nối Fanpage trước khi duyệt đăng thật.',
    });
  }

  const supportsFunnel = readiness.supportsFunnelLivePublish ?? false;
  if (funnelAsset && !supportsFunnel) {
    gaps.push({
      code: 'FUNNEL_PUBLISH_UNSUPPORTED',
      module: 'FUNNEL',
      severity: 'UNSUPPORTED',
      label: 'Phễu mới ở trạng thái bản nháp (stub)',
      reason: 'Autopilot hiện tạo spec nháp phễu, chưa nối live publish sang FunnelBuilder.',
      unsupported: true,
    });
  }

  const supportsEmail = readiness.supportsEmailLiveSend ?? false;
  if (!supportsEmail) {
    gaps.push({
      code: 'EMAIL_SEND_UNSUPPORTED',
      module: 'EMAIL',
      severity: 'UNSUPPORTED',
      label: 'Email Autopilot chưa nối luồng gửi thật',
      reason:
        'Bản nháp Email nằm ở bảng nháp Autopilot; chưa hỗ trợ gửi live qua module Email Marketing.',
      unsupported: true,
    });
  } else if (!readiness.hasVerifiedEmailDomain) {
    gaps.push({
      code: 'MISSING_VERIFIED_EMAIL_DOMAIN',
      module: 'EMAIL',
      severity: 'WARNING',
      label: 'Chưa có tên miền gửi Email đã xác minh',
      reason: 'Cần xác thực tên miền gửi Email trước khi chạy chiến dịch Email.',
    });
  }

  if (channels.some((c) => /zalo/i.test(c)) && readiness.hasZaloOa === false) {
    gaps.push({
      code: 'MISSING_ZALO_OA',
      module: 'ZALO',
      severity: 'WARNING',
      label: 'Chưa kết nối Zalo OA',
      reason: 'Kênh Zalo OA chưa sẵn sàng — các bước gửi Zalo sẽ bị chặn ở cổng integration.',
    });
  }

  const supportsAds = readiness.supportsAdsLivePublish ?? false;
  if (!supportsAds) {
    gaps.push({
      code: 'ADS_LIVE_PUBLISH_UNSUPPORTED',
      module: 'ADS',
      severity: 'UNSUPPORTED',
      label: 'Chưa hỗ trợ tự bật quảng cáo thật từ bản nháp',
      reason: 'Các mẫu AdDraft chỉ lưu ở trạng thái DRAFT; không tự kích hoạt tiêu tiền Ads.',
      unsupported: true,
    });
  }

  const cap = readiness.capacityCheck ?? {
    inventory: {
      checked: false,
      status: 'NO_DATA' as const,
      matchedProductName: null,
      stockQty: null,
      message: 'Chưa có dữ liệu tồn kho sản phẩm tương ứng để đối chiếu.',
    },
    scheduleAvailability: {
      checked: false,
      status: 'NO_DATA' as const,
      matchedServiceName: null,
      upcomingBookedCount: null,
      activeStaffCount: null,
      windowDays: 7,
      message: 'Chưa có dữ liệu lịch hẹn / nhân sự dịch vụ để kiểm tra chỗ trống.',
    },
  };

  if (cap.inventory.status === 'OUT_OF_STOCK') {
    gaps.push({
      code: 'INVENTORY_OUT_OF_STOCK',
      module: 'CAPACITY',
      severity: 'BLOCKING',
      label: `Hết tồn kho: ${cap.inventory.matchedProductName ?? 'sản phẩm'}`,
      reason: cap.inventory.message,
    });
  } else if (cap.inventory.status === 'LOW_STOCK') {
    gaps.push({
      code: 'INVENTORY_LOW_STOCK',
      module: 'CAPACITY',
      severity: 'WARNING',
      label: `Tồn kho thấp (${cap.inventory.stockQty ?? 0})`,
      reason: cap.inventory.message,
    });
  }

  if (cap.scheduleAvailability.status === 'CONFLICT_OR_FULL') {
    gaps.push({
      code: 'SCHEDULE_FULL_OR_LIMITED',
      module: 'CAPACITY',
      severity: 'WARNING',
      label: 'Lịch hẹn sắp tới đang kín chỗ',
      reason: cap.scheduleAvailability.message,
    });
  }

  if (typeof readiness.ragDocumentCount === 'number' && readiness.ragDocumentCount === 0) {
    gaps.push({
      code: 'MISSING_KNOWLEDGE_BASE',
      module: 'KNOWLEDGE',
      severity: 'WARNING',
      label: 'Chưa nạp tài liệu tri thức (Knowledge Base)',
      reason:
        'Chưa có tài liệu RAG/KB để AI bám đúng dịch vụ, bảng giá và chính sách doanh nghiệp.',
    });
  }

  if (
    typeof readiness.optedInMessagingCustomerCount === 'number' &&
    readiness.optedInMessagingCustomerCount === 0 &&
    (readiness.hasZaloOa || readiness.hasMessengerConnection)
  ) {
    gaps.push({
      code: 'NO_OPTED_IN_MESSAGING_CONTACTS',
      module: 'CUSTOMER',
      severity: 'WARNING',
      label: 'Chưa có khách hàng cấp quyền nhận tin (OPTED_IN)',
      reason:
        'Chưa có khách đồng ý nhận tin; hệ thống không tự cấp OPTED_IN thay người dùng.',
    });
  }

  if (readiness.guardrail === null) {
    gaps.push({
      code: 'MISSING_GUARDRAIL_CONFIG',
      module: 'GUARDRAIL',
      severity: 'WARNING',
      label: 'Chưa cấu hình hạn mức an toàn (Guardrail)',
      reason:
        'Doanh nghiệp chưa tự lưu ngân sách trần / stop-loss; hệ thống không tự chấp nhận điều khoản thay.',
    });
  }

  if (typeof readiness.creditAvailable === 'number' && readiness.creditAvailable <= 0) {
    gaps.push({
      code: 'LOW_OR_ZERO_AI_CREDITS',
      module: 'BILLING',
      severity: 'WARNING',
      label: 'Số dư AI Credit hiện không đủ (<= 0)',
      reason: 'Ví AI Credit hiện hết số dư khả dụng; cần nạp thêm trước khi chạy quy trình.',
    });
  }

  // Tách 3 loại chi phí rõ ràng và luôn đánh dấu ước tính
  const monthlyAdsBudget =
    typeof budget.monthlyBudget === 'number' && Number.isFinite(budget.monthlyBudget)
      ? Math.max(0, Math.round(budget.monthlyBudget))
      : 0;
  const dailyAdsBudget = monthlyAdsBudget > 0 ? Math.round(monthlyAdsBudget / 30) : 0;

  const estimatedAiCredits = Math.max(10, assets.length * 5);
  const aiCostVnd = estimatedAiCredits * 500;
  const estRecipients = Math.max(0, readiness.estimatedRecipients ?? 0);
  const unitMsgCost = readiness.hasZaloOa ? 200 : 0;
  const messagingCostVnd = estRecipients * unitMsgCost;

  const customExclusions = Array.isArray(customers.exclude)
    ? (customers.exclude as unknown[]).filter((x): x is string => typeof x === 'string' && !!x)
    : [];
  const defaultExclusions = [
    'Khách đã từ chối nhận tin / bị chặn (OPTED_OUT / SUPPRESSED)',
    'Khách đang khiếu nại hoặc nhân viên thật đã tiếp quản',
    'Khách đã mua sản phẩm/gói trong chiến dịch này',
  ];

  const channelReadiness = channels.map((ch) => {
    const up = ch.toUpperCase();
    if (up.includes('FACEBOOK')) {
      return fanpageTarget
        ? {
            channel: ch,
            status: 'READY_DRAFT' as const,
            detail: `Đã gắn nháp cho Fanpage "${fanpageTarget.pageName}"`,
          }
        : {
            channel: ch,
            status: 'MISSING_CONNECTION' as const,
            detail: 'Chưa kết nối Fanpage Facebook',
          };
    }
    if (up.includes('ZALO')) {
      return readiness.hasZaloOa
        ? { channel: ch, status: 'READY_DRAFT' as const, detail: 'Có kết nối Zalo OA ở bản nháp' }
        : { channel: ch, status: 'MISSING_CONNECTION' as const, detail: 'Chưa kết nối Zalo OA' };
    }
    if (up.includes('MESSENGER')) {
      return readiness.hasMessengerConnection
        ? { channel: ch, status: 'READY_DRAFT' as const, detail: 'Có kết nối Messenger' }
        : { channel: ch, status: 'MISSING_CONNECTION' as const, detail: 'Chưa kết nối Messenger' };
    }
    if (up.includes('EMAIL')) {
      return supportsEmail
        ? { channel: ch, status: 'READY_DRAFT' as const, detail: 'Đã nối Email Marketing' }
        : {
            channel: ch,
            status: 'UNSUPPORTED' as const,
            detail: 'Email Autopilot chỉ lưu nháp, chưa hỗ trợ gửi thật',
          };
    }
    if (up.includes('GOOGLE') || up.includes('ADS')) {
      return {
        channel: ch,
        status: 'UNSUPPORTED' as const,
        detail: 'Quảng cáo chỉ tạo AdDraft nháp, chưa hỗ trợ tự kích hoạt',
      };
    }
    return { channel: ch, status: 'DRAFT_ONLY' as const, detail: 'Bản nháp chờ duyệt' };
  });

  const guardrail = readiness.guardrail ?? {};

  return {
    version: 2,
    outboundActivatedOnCreate: false,
    goal: {
      primaryGoal: asStr(offer.primaryGoal || analysis.summary || blueprint.primaryGoal, '—'),
      productName: asStr(offer.productName, '—'),
      kpi: asStr(kpi.primary || kpi.northStar || kpi.bookingTarget || analysis.score, '—'),
    },
    audienceTargeting: {
      include: {
        targetProfile: asStr(customers.targetProfile, '—'),
        targetArea: asStr(customers.targetArea, '—'),
      },
      exclude: Array.from(new Set([...customExclusions, ...defaultExclusions])),
    },
    content: {
      totalCount: assets.length,
      autoPostCount: autoPostAssets.length,
      teleprompterCount,
      adsCopyCount,
      fanpageTarget,
    },
    funnel: {
      stages: funnelStages,
      funnelAssetId: funnelAsset?.entityId ?? null,
      livePublishSupported: supportsFunnel,
    },
    schedule: {
      timezone: 'Asia/Ho_Chi_Minh',
      plannedPublishAt: readiness.plannedPublishAt ?? null,
      plannedCampaignStartAt: readiness.plannedCampaignStartAt ?? null,
      quietHours: readiness.quietHours ?? { start: '21:30', end: '08:00' },
    },
    channelReadiness,
    costBreakdown: {
      currency: 'VND',
      allEstimated: true,
      aiCost: {
        amountVnd: aiCostVnd,
        creditsEstimated: estimatedAiCredits,
        isEstimated: true,
        note: `Ước tính ~${estimatedAiCredits} AI credit cho tạo nội dung/phân tích (chưa trừ thật cho tới khi chạy).`,
      },
      messagingCost: {
        amountVnd: messagingCostVnd,
        estimatedRecipients: estRecipients,
        channelUnitCostVnd: unitMsgCost,
        isEstimated: true,
        note:
          estRecipients > 0
            ? `Ước tính gửi tin cho ~${estRecipients} người nhận (${unitMsgCost.toLocaleString('vi-VN')}đ/tin).`
            : 'Ước tính 0đ (chưa có tập người nhận hoặc chỉ dùng kênh miễn phí trong cửa sổ).',
      },
      adsCost: {
        amountVnd: monthlyAdsBudget,
        monthlyBudgetVnd: monthlyAdsBudget,
        dailyBudgetVnd: dailyAdsBudget,
        isEstimated: true,
        note:
          monthlyAdsBudget > 0
            ? `Ngân sách quảng cáo dự kiến ~${dailyAdsBudget.toLocaleString('vi-VN')}đ/ngày (${monthlyAdsBudget.toLocaleString('vi-VN')}đ/tháng) — chưa chạy Ads thật.`
            : 'Chưa đặt ngân sách quảng cáo.',
      },
      totalEstimatedCostVnd: aiCostVnd + messagingCostVnd + monthlyAdsBudget,
    },
    stopConditions: {
      maxDailyAdSpend: guardrail.maxDailyAdSpend ?? 5_000_000,
      maxCampaignBudget: guardrail.maxCampaignBudget ?? 20_000_000,
      stopLossCpl: guardrail.stopLossCpl ?? null,
      stopLossCpa: guardrail.stopLossCpa ?? null,
      emergencyStop: Boolean(guardrail.emergencyStop),
      outboundStops: [
        'CUSTOMER_REPLIED',
        'CUSTOMER_PURCHASED',
        'CUSTOMER_OPTED_OUT',
        'CUSTOMER_COMPLAINT',
        'HUMAN_TAKEOVER',
      ],
    },
    capacityCheck: cap,
    gaps,
  };
}

/**
 * Build additive NBA-panel summary from plan + mission assets.
 */
export function buildMissionApprovalSummary(input: {
  status: string;
  currentStep: string;
  currentStepLabel?: string;
  progressPercent: number;
  plan?: unknown;
  analysis?: unknown;
  blueprint?: unknown;
  assets?: Array<{
    module?: string;
    entityType?: string;
    entityId?: string;
    status?: string;
    metadataJson?: unknown;
  }>;
  readiness?: AutopilotReadinessFacts | null;
  approval?: {
    id: string;
    version: number;
    approvedAt: string | Date;
    approvedById: string;
    runStatus: string;
  } | null;
}): MissionApprovalSummary {
  const plan = asObj(input.plan);
  const analysis = asObj(input.analysis);
  const blueprint = asObj(input.blueprint);
  const offer = asObj(plan.offer);
  const customers = asObj(plan.customersTarget);
  const funnel = asObj(plan.funnel);
  const budget = asObj(plan.budget);
  const kpi = asObj(plan.kpi);
  const assets = input.assets ?? [];

  const funnelStages = Array.isArray(funnel.stages)
    ? funnel.stages
        .map((s) => asObj(s).name)
        .filter((n): n is string => typeof n === 'string' && !!n)
    : Array.isArray(blueprint.funnelStages)
      ? (blueprint.funnelStages as Array<Record<string, unknown>>)
          .map((s) => asStr(s.name, ''))
          .filter(Boolean)
      : [];

  const channels = Array.isArray(blueprint.channels)
    ? (blueprint.channels as unknown[]).filter((c): c is string => typeof c === 'string')
    : Array.isArray(analysis.suggestedChannels)
      ? (analysis.suggestedChannels as unknown[]).filter((c): c is string => typeof c === 'string')
      : [];

  const risks = Array.isArray(analysis.risks)
    ? (analysis.risks as unknown[]).filter((r): r is string => typeof r === 'string')
    : Array.isArray(plan.risks)
      ? (plan.risks as unknown[]).filter((r): r is string => typeof r === 'string')
      : [];

  const contentCount =
    countByModule(assets, 'CONTENT') ||
    (Array.isArray(asObj(plan.content).themes)
      ? (plan.content as { themes: unknown[] }).themes.length
      : 0);

  const monthly =
    typeof budget.monthlyBudget === 'number'
      ? budget.monthlyBudget
      : typeof analysis.score === 'number'
        ? null
        : null;

  const confidenceRaw =
    asStr(asObj(analysis.plannerMeta).engine, '') ||
    asStr(asObj(analysis.contextUsed).insightCount, '') ||
    asStr(analysis.score, '');

  const approvalPackage = buildAutopilotApprovalPackage({
    plan: input.plan,
    analysis: input.analysis,
    blueprint: input.blueprint,
    assets,
    readiness: input.readiness,
  });

  return {
    progressPercent: input.progressPercent,
    status: input.status,
    currentStep: input.currentStep,
    currentStepLabel: input.currentStepLabel,
    strategy: asStr(
      offer.primaryGoal || analysis.summary || blueprint.primaryGoal,
      'Chiến lược đang tạo…',
    ),
    audience: asStr(customers.targetProfile || customers.targetArea, 'Đang xác định audience…'),
    funnel:
      funnelStages.length > 0
        ? funnelStages.slice(0, 5).join(' → ')
        : countByModule(assets, 'FUNNEL') > 0
          ? `${countByModule(assets, 'FUNNEL')} funnel draft`
          : 'Chưa có funnel',
    contentCount,
    automation:
      countByModule(assets, 'AUTOMATION') > 0
        ? `${countByModule(assets, 'AUTOMATION')} flow draft`
        : countByModule(assets, 'CHATBOT') > 0
          ? `${countByModule(assets, 'CHATBOT')} chatbot draft`
          : 'Chưa có automation',
    campaign:
      countByModule(assets, 'CAMPAIGN') > 0
        ? `${countByModule(assets, 'CAMPAIGN')} campaign draft`
        : 'Chưa có campaign',
    email:
      countByModule(assets, 'EMAIL') > 0 ? `${countByModule(assets, 'EMAIL')} email draft` : '—',
    zalo:
      countByModule(assets, 'ZALO') > 0
        ? `${countByModule(assets, 'ZALO')} Zalo draft`
        : channels.some((c) => /zalo/i.test(c))
          ? 'Kê hoạch Zalo (chưa OA)'
          : '—',
    ads: countByModule(assets, 'ADS') > 0 ? `${countByModule(assets, 'ADS')} ads draft` : '—',
    budget:
      monthly != null
        ? `${Math.round(monthly).toLocaleString('vi-VN')}đ/tháng`
        : channels.length
          ? `Channels: ${channels.slice(0, 4).join(', ')}`
          : '—',
    kpi: asStr(
      kpi.primary || kpi.northStar || asObj(plan.kpi).bookingTarget || analysis.score,
      '—',
    ),
    confidence: confidenceRaw || (input.status === 'READY_FOR_APPROVAL' ? 'MEDIUM' : '—'),
    risk: risks.length ? risks.slice(0, 2).join('; ') : 'Thấp — draft only',
    canApprove: input.status === 'READY_FOR_APPROVAL' && !input.approval,
    approvalPackage,
    approval: input.approval
      ? {
          id: input.approval.id,
          version: input.approval.version,
          approvedAt:
            typeof input.approval.approvedAt === 'string'
              ? input.approval.approvedAt
              : input.approval.approvedAt.toISOString(),
          approvedById: input.approval.approvedById,
          runStatus: input.approval.runStatus,
        }
      : null,
  };
}

export function buildImmutableApprovalSnapshot(input: {
  version: number;
  missionId: string;
  projectId: string;
  organizationId: string;
  plan?: unknown;
  analysis?: unknown;
  blueprint?: unknown;
  readiness?: AutopilotReadinessFacts | null;
  ttlHours?: number;
  assets: Array<{
    module: string;
    entityType: string;
    entityId: string;
    status: string;
    adapter?: string;
    assetVersion?: number;
    contentHash?: string;
    updatedAt?: string | null;
    metadataJson?: unknown;
  }>;
  approver: {
    id: string;
    email?: string;
    name?: string;
    role?: string;
    permissions?: string[];
  };
  approvedAt: string;
}): MarketingMissionApprovalSnapshot {
  const plan = asObj(input.plan);
  const analysis = asObj(input.analysis);
  const blueprint = asObj(input.blueprint);
  const summary = buildMissionApprovalSummary({
    status: 'READY_FOR_APPROVAL',
    currentStep: 'READY_FOR_APPROVAL',
    progressPercent: 100,
    plan: input.plan,
    analysis: input.analysis,
    blueprint: input.blueprint,
    assets: input.assets,
    readiness: input.readiness,
  });

  const channels = Array.isArray(blueprint.channels)
    ? (blueprint.channels as unknown[]).filter((c): c is string => typeof c === 'string')
    : Array.isArray(analysis.suggestedChannels)
      ? (analysis.suggestedChannels as unknown[]).filter((c): c is string => typeof c === 'string')
      : [];

  const risks = Array.isArray(analysis.risks)
    ? (analysis.risks as unknown[]).filter((r): r is string => typeof r === 'string')
    : [];

  const ttlHours =
    typeof input.ttlHours === 'number' && Number.isFinite(input.ttlHours)
      ? Math.min(168, Math.max(1, Math.round(input.ttlHours)))
      : APPROVAL_VALIDITY_DEFAULT_TTL_HOURS;
  const approvedMs = Date.parse(input.approvedAt) || Date.now();
  const expiresAt = new Date(approvedMs + ttlHours * 3600_000).toISOString();

  const pkg = summary.approvalPackage;
  const audienceHash = stableSnapshotHash(
    pkg?.audienceTargeting ?? plan.customersTarget ?? summary.audience,
  );
  const roleUpper = String(input.approver.role ?? 'OWNER').toUpperCase();
  const grantedByRoleOrPermission = (AUTOPILOT_APPROVER_ROLES as readonly string[]).includes(
    roleUpper,
  )
    ? `ROLE:${roleUpper}`
    : `PERM:${(input.approver.permissions ?? []).filter((p) => (AUTOPILOT_APPROVER_PERMISSIONS as readonly string[]).includes(p)).join(',') || 'UNKNOWN'}`;

  return {
    version: input.version,
    missionId: input.missionId,
    projectId: input.projectId,
    organizationId: input.organizationId,
    strategy: {
      primaryGoal: asObj(plan.offer).primaryGoal ?? summary.strategy,
      productName: asObj(plan.offer).productName,
      summary: analysis.summary,
      blueprintVersion: blueprint.version,
    },
    assets: input.assets.map((a) => ({
      module: a.module,
      entityType: a.entityType,
      entityId: a.entityId,
      status: a.status,
      adapter: a.adapter,
      assetVersion: a.assetVersion ?? 1,
      contentHash:
        a.contentHash ??
        stableSnapshotHash({
          entityType: a.entityType,
          entityId: a.entityId,
          metadataJson: a.metadataJson ?? null,
        }),
      updatedAt: a.updatedAt ?? null,
    })),
    budget: {
      plan: plan.budget ?? null,
      split: analysis.budgetSplit ?? null,
      scenarios: analysis.budgetScenarios ?? null,
      display: summary.budget,
    },
    channels,
    kpi: plan.kpi ?? summary.kpi,
    confidence: summary.confidence,
    risks,
    audience: plan.customersTarget ?? summary.audience,
    funnel: plan.funnel ?? summary.funnel,
    contentCount: summary.contentCount,
    automation: summary.automation,
    campaign: summary.campaign,
    email: summary.email,
    zalo: summary.zalo,
    ads: summary.ads,
    approvalPackage: pkg,
    approver: {
      id: input.approver.id,
      email: input.approver.email,
      name: input.approver.name,
      role: input.approver.role,
      permissions: input.approver.permissions,
    },
    authorization: {
      verifiedAt: input.approvedAt,
      grantedByRoleOrPermission,
      aiAuthorityExpanded: false,
    },
    scope: {
      audienceHash,
      allowedChannels: (channels.length ? channels : ['FACEBOOK', 'ZALO', 'EMAIL']).map((c) =>
        c.toUpperCase(),
      ),
      fanpageTargetPageId: pkg?.content.fanpageTarget?.pageId ?? null,
      monthlyBudgetVnd: pkg?.costBreakdown.adsCost.monthlyBudgetVnd ?? 0,
      maxDailyAdSpendVnd: pkg?.stopConditions.maxDailyAdSpend ?? null,
      maxCampaignBudgetVnd: pkg?.stopConditions.maxCampaignBudget ?? null,
      plannedPublishAt: pkg?.schedule.plannedPublishAt ?? null,
      quietHoursStart: pkg?.schedule.quietHours.start ?? null,
      quietHoursEnd: pkg?.schedule.quietHours.end ?? null,
    },
    validity: {
      ttlHours,
      approvedAt: input.approvedAt,
      expiresAt,
      revokedAt: null,
      revokedById: null,
      revocationReason: null,
    },
    approvedAt: input.approvedAt,
    draftOnlyAtApproval: true,
    liveActionsEnabled: false,
  };
}

export type LiveApprovalValidationAsset = {
  entityType: string;
  entityId: string;
  assetVersion?: number;
  contentHash?: string;
  deleted?: boolean;
};

export type ApprovalValidationOutcome = {
  valid: boolean;
  status: 'VALID' | 'REVOKED' | 'EXPIRED' | 'PERMISSION_REVOKED' | 'SCOPE_INVALIDATED';
  reasonCode: string;
  message: string;
  scopeViolations: string[];
  invalidatedAssets: Record<string, { reasonCode: string; message: string }>;
};

/**
 * Kiểm tra lại hiệu lực approval snapshot theo phiên bản, phạm vi, quyền và thời hạn.
 * Thay đổi vượt phạm vi làm mất hiệu lực duyệt tương ứng (toàn gói hoặc đúng tài nguyên bị sửa).
 */
export function evaluateApprovalSnapshotValidity(input: {
  snapshot: MarketingMissionApprovalSnapshot;
  runStatus?: string | null;
  liveApproverActive?: boolean;
  liveApproverRole?: string | null;
  liveApproverPermissions?: string[] | null;
  liveGuardrail?: {
    emergencyStop?: boolean;
    maxDailyAdSpend?: number | null;
    maxCampaignBudget?: number | null;
  } | null;
  liveScope?: {
    audience?: unknown;
    channels?: string[];
    fanpageTargetPageId?: string | null;
    monthlyBudgetVnd?: number | null;
    plannedPublishAt?: string | null;
    quietHoursStart?: string | null;
    quietHoursEnd?: string | null;
  };
  liveAssets?: LiveApprovalValidationAsset[];
  now?: Date | string;
}): ApprovalValidationOutcome {
  const snap = input.snapshot;
  const nowMs =
    input.now instanceof Date
      ? input.now.getTime()
      : input.now
        ? Date.parse(input.now)
        : Date.now();
  const invalidatedAssets: Record<string, { reasonCode: string; message: string }> = {};
  const scopeViolations: string[] = [];

  // 1. Kiểm tra thu hồi
  if (input.runStatus === 'REVOKED' || snap.validity?.revokedAt) {
    return {
      valid: false,
      status: 'REVOKED',
      reasonCode: 'APPROVAL_REVOKED',
      message: `Phê duyệt v${snap.version} đã bị thu hồi${snap.validity?.revocationReason ? `: ${snap.validity.revocationReason}` : ''}.`,
      scopeViolations: ['APPROVAL_REVOKED'],
      invalidatedAssets,
    };
  }

  // 2. Kiểm tra thời hạn hiệu lực
  if (snap.validity?.expiresAt && nowMs > Date.parse(snap.validity.expiresAt)) {
    return {
      valid: false,
      status: 'EXPIRED',
      reasonCode: 'APPROVAL_EXPIRED',
      message: `Phê duyệt v${snap.version} đã hết hạn hiệu lực lúc ${snap.validity.expiresAt}.`,
      scopeViolations: ['APPROVAL_EXPIRED'],
      invalidatedAssets,
    };
  }

  // 3. Kiểm tra lại quyền người duyệt & nút dừng khẩn cấp
  if (input.liveGuardrail?.emergencyStop) {
    return {
      valid: false,
      status: 'PERMISSION_REVOKED',
      reasonCode: 'EMERGENCY_STOP_ACTIVE',
      message: 'Guardrail emergencyStop=true — tạm dừng toàn bộ thực thi.',
      scopeViolations: ['EMERGENCY_STOP_ACTIVE'],
      invalidatedAssets,
    };
  }

  if (
    input.liveApproverActive !== undefined ||
    input.liveApproverRole !== undefined ||
    input.liveApproverPermissions !== undefined
  ) {
    const stillAllowed = canRoleOrPermissionsApproveAutopilot({
      role: input.liveApproverRole ?? snap.approver.role,
      permissions: input.liveApproverPermissions ?? snap.approver.permissions,
      isActive: input.liveApproverActive ?? true,
    });
    if (!stillAllowed) {
      return {
        valid: false,
        status: 'PERMISSION_REVOKED',
        reasonCode: 'APPROVER_PERMISSION_REVOKED',
        message: 'Người phê duyệt đã bị thu hồi quyền hoặc ngưng hoạt động trước khi thực thi.',
        scopeViolations: ['APPROVER_PERMISSION_REVOKED'],
        invalidatedAssets,
      };
    }
  }

  // 4. Kiểm tra phạm vi toàn mission (đối tượng, kênh, fanpage đích, ngân sách, lịch)
  if (snap.scope && input.liveScope) {
    if (input.liveScope.audience !== undefined) {
      const nextAudienceHash = stableSnapshotHash(input.liveScope.audience);
      if (nextAudienceHash !== snap.scope.audienceHash) {
        scopeViolations.push('AUDIENCE_SCOPE_CHANGED');
      }
    }

    if (input.liveScope.channels !== undefined) {
      const allowedSet = new Set(snap.scope.allowedChannels.map((c) => c.toUpperCase()));
      const extra = input.liveScope.channels.filter((c) => !allowedSet.has(c.toUpperCase()));
      if (extra.length > 0) {
        scopeViolations.push(`CHANNEL_OUT_OF_SCOPE:${extra.join(',')}`);
      }
    }

    if (
      input.liveScope.fanpageTargetPageId !== undefined &&
      snap.scope.fanpageTargetPageId !== null &&
      input.liveScope.fanpageTargetPageId !== snap.scope.fanpageTargetPageId
    ) {
      scopeViolations.push('FANPAGE_TARGET_CHANGED');
    }

    if (
      typeof input.liveScope.monthlyBudgetVnd === 'number' &&
      input.liveScope.monthlyBudgetVnd > snap.scope.monthlyBudgetVnd
    ) {
      scopeViolations.push('BUDGET_EXCEEDED_SNAPSHOT');
    }

    if (
      input.liveGuardrail?.maxCampaignBudget != null &&
      snap.scope.monthlyBudgetVnd > Number(input.liveGuardrail.maxCampaignBudget)
    ) {
      scopeViolations.push('BUDGET_EXCEEDED_GUARDRAIL');
    }

    if (
      input.liveScope.plannedPublishAt !== undefined &&
      snap.scope.plannedPublishAt !== null &&
      input.liveScope.plannedPublishAt !== snap.scope.plannedPublishAt
    ) {
      scopeViolations.push('SCHEDULE_OUT_OF_SCOPE');
    }

    if (
      (input.liveScope.quietHoursStart !== undefined &&
        input.liveScope.quietHoursStart !== snap.scope.quietHoursStart) ||
      (input.liveScope.quietHoursEnd !== undefined &&
        input.liveScope.quietHoursEnd !== snap.scope.quietHoursEnd)
    ) {
      scopeViolations.push('QUIET_HOURS_MODIFIED');
    }
  }

  // 5. Kiểm tra phiên bản / hash từng tài nguyên (tài nguyên nào bị sửa ngoài duyệt sẽ mất hiệu lực)
  if (input.liveAssets && input.liveAssets.length > 0) {
    const liveMap = new Map(
      input.liveAssets.map((a) => [`${a.entityType}:${a.entityId}`, a]),
    );
    for (const snapAsset of snap.assets) {
      const key = `${snapAsset.entityType}:${snapAsset.entityId}`;
      const live = liveMap.get(key);
      if (!live || live.deleted) {
        invalidatedAssets[key] = {
          reasonCode: 'ASSET_MISSING_OR_DELETED',
          message: `Tài nguyên ${key} đã bị xóa sau khi duyệt.`,
        };
        continue;
      }
      if (
        snapAsset.assetVersion !== undefined &&
        live.assetVersion !== undefined &&
        live.assetVersion !== snapAsset.assetVersion
      ) {
        invalidatedAssets[key] = {
          reasonCode: 'ASSET_VERSION_MISMATCH',
          message: `Tài nguyên ${key} đã đổi phiên bản (${snapAsset.assetVersion} → ${live.assetVersion}), cần duyệt lại.`,
        };
        continue;
      }
      if (snapAsset.contentHash && live.contentHash && live.contentHash !== snapAsset.contentHash) {
        invalidatedAssets[key] = {
          reasonCode: 'ASSET_CONTENT_MODIFIED',
          message: `Nội dung hoặc phạm vi của ${key} đã thay đổi sau khi phê duyệt.`,
        };
      }
    }
  }

  if (scopeViolations.length > 0) {
    return {
      valid: false,
      status: 'SCOPE_INVALIDATED',
      reasonCode: 'OUT_OF_SCOPE_CHANGE',
      message: `Thay đổi vượt phạm vi đã duyệt v${snap.version}: ${scopeViolations.join(', ')}`,
      scopeViolations,
      invalidatedAssets,
    };
  }

  if (Object.keys(invalidatedAssets).length > 0) {
    return {
      valid: true,
      status: 'VALID',
      reasonCode: 'PARTIAL_ASSET_INVALIDATION',
      message: `${Object.keys(invalidatedAssets).length} tài nguyên bị chỉnh sửa sau khi duyệt sẽ bị chặn để chờ duyệt phiên bản mới.`,
      scopeViolations: [],
      invalidatedAssets,
    };
  }

  return {
    valid: true,
    status: 'VALID',
    reasonCode: 'APPROVAL_VALID',
    message: `Approval v${snap.version} còn hiệu lực.`,
    scopeViolations: [],
    invalidatedAssets: {},
  };
}

export function markApprovalSnapshotRevoked(
  snapshot: MarketingMissionApprovalSnapshot,
  input: { revokedById: string; revokedAt: string; reason?: string },
): MarketingMissionApprovalSnapshot {
  const existingValidity = snapshot.validity ?? {
    ttlHours: APPROVAL_VALIDITY_DEFAULT_TTL_HOURS,
    approvedAt: snapshot.approvedAt,
    expiresAt: new Date(
      (Date.parse(snapshot.approvedAt) || Date.now()) +
        APPROVAL_VALIDITY_DEFAULT_TTL_HOURS * 3600_000,
    ).toISOString(),
    revokedAt: null,
    revokedById: null,
    revocationReason: null,
  };
  return {
    ...snapshot,
    validity: {
      ...existingValidity,
      revokedAt: input.revokedAt,
      revokedById: input.revokedById,
      revocationReason: input.reason ?? 'Thu hồi phê duyệt theo yêu cầu người quản trị',
    },
  };
}
