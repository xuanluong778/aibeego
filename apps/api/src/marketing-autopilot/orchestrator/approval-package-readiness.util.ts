import type { PrismaClient } from '@marketingspa/database';
import type { AutopilotCapacityCheck, AutopilotReadinessFacts } from '@marketingspa/shared';

type ReadinessDb = Pick<
  PrismaClient,
  | 'salesProduct'
  | 'service'
  | 'employee'
  | 'appointment'
  | 'autoPostFacebookPage'
  | 'messagingChannelConnection'
  | 'emailSenderDomain'
  | 'adConnection'
  | 'marketingAutopilotGuardrail'
  | 'customer'
>;

function normalizeText(value?: string | null): string {
  return (value || '').trim().toLowerCase();
}

function asMeta(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

async function safeOptionalQuery<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (err) {
    if ((err as { code?: string })?.code === 'P2021') return undefined;
    throw err;
  }
}

/**
 * Kiểm tra chỉ-đọc dữ liệu thật (tồn kho, lịch trống, kết nối kênh, guardrail)
 * để hoàn thiện gói chờ duyệt Autopilot mà tuyệt đối không kích hoạt outbound.
 */
export async function inspectMissionReadiness(
  prisma: ReadinessDb,
  params: {
    organizationId: string;
    productName?: string | null;
    assets?: Array<{ entityType?: string; metadataJson?: unknown }>;
    supportsFunnelLivePublish?: boolean;
    supportsEmailLiveSend?: boolean;
    supportsAdsLivePublish?: boolean;
    now?: Date;
  },
): Promise<AutopilotReadinessFacts> {
  const { organizationId } = params;
  const now = params.now ?? new Date();
  const windowDays = 7;
  const windowEnd = new Date(now.getTime() + windowDays * 24 * 3600_000);
  const productNeedle = normalizeText(params.productName);

  const dbAny = prisma as unknown as {
    branch?: { count: (args: unknown) => Promise<number> };
    ragKbDocument?: { count: (args: unknown) => Promise<number> };
    messagingContactIdentity?: { count: (args: unknown) => Promise<number> };
    emailContact?: { count: (args: unknown) => Promise<number> };
    creditWallet?: {
      findUnique: (
        args: unknown,
      ) => Promise<{ balance?: unknown; reservedBalance?: unknown } | null>;
    };
  };

  const [
    products,
    services,
    activeStaffCount,
    upcomingBookedCount,
    connectedFanpages,
    messagingConnections,
    verifiedDomainsCount,
    adsConnectionsCount,
    guardrail,
    reachableCustomerCount,
    branchCount,
    ragDocumentCount,
    optedInMessagingCustomerCount,
    subscribedEmailContactCount,
    creditWallet,
  ] = await Promise.all([
    prisma.salesProduct.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true, stockQty: true, minStockQty: true },
      orderBy: { stockQty: 'desc' },
      take: 30,
    }),
    prisma.service.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true, durationMinutes: true },
      take: 30,
    }),
    prisma.employee.count({ where: { organizationId, isActive: true } }),
    prisma.appointment.count({
      where: {
        organizationId,
        scheduledAt: { gte: now, lte: windowEnd },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
    }),
    prisma.autoPostFacebookPage.findMany({
      where: {
        connection: { organizationId, status: 'CONNECTED' },
      },
      select: { id: true, pageId: true, pageName: true },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    }),
    prisma.messagingChannelConnection.findMany({
      where: {
        organizationId,
        status: 'ACTIVE',
        isPaused: false,
      },
      select: { id: true, providerKind: true },
    }),
    prisma.emailSenderDomain.count({
      where: { organizationId, status: 'VERIFIED' },
    }),
    prisma.adConnection.count({
      where: {
        organizationId,
        status: 'CONNECTED',
        provider: { in: ['META', 'GOOGLE'] },
      },
    }),
    prisma.marketingAutopilotGuardrail.findUnique({
      where: { organizationId },
    }),
    prisma.customer.count({
      where: { organizationId, isActive: true },
    }),
    dbAny.branch?.count
      ? safeOptionalQuery(() => dbAny.branch!.count({ where: { organizationId, isActive: true } }))
      : Promise.resolve(undefined),
    dbAny.ragKbDocument?.count
      ? safeOptionalQuery(() => dbAny.ragKbDocument!.count({ where: { organizationId } }))
      : Promise.resolve(undefined),
    dbAny.messagingContactIdentity?.count
      ? safeOptionalQuery(() =>
          dbAny.messagingContactIdentity!.count({
            where: {
              organizationId,
              mergedIntoId: null,
              optedOut: false,
              isBlocked: false,
              consentStatus: 'OPTED_IN',
            },
          }),
        )
      : Promise.resolve(undefined),
    dbAny.emailContact?.count
      ? safeOptionalQuery(() =>
          dbAny.emailContact!.count({ where: { organizationId, status: 'SUBSCRIBED' } }),
        )
      : Promise.resolve(undefined),
    dbAny.creditWallet?.findUnique
      ? safeOptionalQuery(() =>
          dbAny.creditWallet!.findUnique({
            where: { organizationId },
            select: { balance: true, reservedBalance: true },
          }),
        )
      : Promise.resolve(undefined),
  ]);

  // 1. Kiểm tra tồn kho nếu có dữ liệu sản phẩm phù hợp
  const matchedProduct =
    (productNeedle
      ? products.find((p) => {
          const n = normalizeText(p.name);
          return n.includes(productNeedle) || productNeedle.includes(n);
        })
      : undefined) ?? (products.length === 1 ? products[0] : undefined);

  let inventory: AutopilotCapacityCheck['inventory'];
  if (!matchedProduct) {
    inventory = {
      checked: true,
      status: 'NO_DATA',
      matchedProductName: null,
      stockQty: null,
      message: products.length
        ? `Chưa tìm thấy sản phẩm khớp "${params.productName || ''}" trong kho để kiểm tra tồn.`
        : 'Chưa có dữ liệu tồn kho sản phẩm.',
    };
  } else if (matchedProduct.stockQty <= 0) {
    inventory = {
      checked: true,
      status: 'OUT_OF_STOCK',
      matchedProductName: matchedProduct.name,
      stockQty: matchedProduct.stockQty,
      message: `Sản phẩm "${matchedProduct.name}" hiện tồn ${matchedProduct.stockQty} (hết hàng).`,
    };
  } else if (matchedProduct.stockQty <= Math.max(5, matchedProduct.minStockQty)) {
    inventory = {
      checked: true,
      status: 'LOW_STOCK',
      matchedProductName: matchedProduct.name,
      stockQty: matchedProduct.stockQty,
      message: `Sản phẩm "${matchedProduct.name}" còn tồn ${matchedProduct.stockQty} (mức thấp).`,
    };
  } else {
    inventory = {
      checked: true,
      status: 'SUFFICIENT',
      matchedProductName: matchedProduct.name,
      stockQty: matchedProduct.stockQty,
      message: `Sản phẩm "${matchedProduct.name}" còn ${matchedProduct.stockQty} đơn vị trong kho.`,
    };
  }

  // 2. Kiểm tra lịch trống / năng lực phục vụ 7 ngày tới nếu có dữ liệu dịch vụ & nhân sự
  const matchedService =
    (productNeedle
      ? services.find((s) => {
          const n = normalizeText(s.name);
          return n.includes(productNeedle) || productNeedle.includes(n);
        })
      : undefined) ?? services[0];

  let scheduleAvailability: AutopilotCapacityCheck['scheduleAvailability'];
  if (services.length === 0 && activeStaffCount === 0) {
    scheduleAvailability = {
      checked: true,
      status: 'NO_DATA',
      matchedServiceName: null,
      upcomingBookedCount: null,
      activeStaffCount: 0,
      windowDays,
      message: 'Chưa có dữ liệu dịch vụ hoặc nhân sự để ước lượng lịch trống.',
    };
  } else {
    // Ước lượng tối đa ~6 slot/nhân sự/ngày trong 7 ngày tới
    const staffBase = Math.max(1, activeStaffCount);
    const estimatedCapacity = staffBase * windowDays * 6;
    const utilization = upcomingBookedCount / estimatedCapacity;
    const status =
      activeStaffCount === 0 || utilization >= 0.9
        ? ('CONFLICT_OR_FULL' as const)
        : utilization >= 0.7
          ? ('LIMITED' as const)
          : ('AVAILABLE' as const);
    scheduleAvailability = {
      checked: true,
      status,
      matchedServiceName: matchedService?.name ?? null,
      upcomingBookedCount,
      activeStaffCount,
      windowDays,
      message:
        activeStaffCount === 0
          ? 'Chưa có nhân viên hoạt động để tiếp nhận lịch hẹn.'
          : `${upcomingBookedCount} lịch đã đặt trong ${windowDays} ngày tới / ${activeStaffCount} nhân viên đang hoạt động.`,
    };
  }

  // 3. Xác định Fanpage mục tiêu trên các AutoPost draft hoặc kết nối page đang có
  let fanpageTarget: AutopilotReadinessFacts['fanpageTarget'] = null;
  for (const a of params.assets ?? []) {
    if (a.entityType !== 'auto_post') continue;
    const meta = asMeta(a.metadataJson);
    if (typeof meta.fanpagePageId === 'string' && meta.fanpagePageId) {
      fanpageTarget = {
        id: typeof meta.fanpageId === 'string' ? meta.fanpageId : undefined,
        pageId: meta.fanpagePageId,
        pageName: typeof meta.fanpageName === 'string' ? meta.fanpageName : meta.fanpagePageId,
      };
      break;
    }
  }
  if (!fanpageTarget && connectedFanpages[0]) {
    fanpageTarget = {
      id: connectedFanpages[0].id,
      pageId: connectedFanpages[0].pageId,
      pageName: connectedFanpages[0].pageName,
    };
  }

  const hasZaloOa = messagingConnections.some((c) => c.providerKind === 'ZALO_OA');
  const hasMessengerConnection = messagingConnections.some((c) => c.providerKind === 'MESSENGER');

  const autoPostIds = (params.assets ?? [])
    .filter(
      (a) =>
        a.entityType === 'auto_post' && typeof (a as { entityId?: string }).entityId === 'string',
    )
    .map((a) => String((a as { entityId?: string }).entityId));

  let plannedPublishAt: string | null = null;
  if (
    autoPostIds.length > 0 &&
    (prisma as { autoPost?: { findMany: PrismaClient['autoPost']['findMany'] } }).autoPost?.findMany
  ) {
    const autoPostRows = await (prisma as any).autoPost.findMany({
      where: { organizationId: params.organizationId, id: { in: autoPostIds } },
      select: { id: true, scheduledAt: true },
    });
    const postById = new Map<string, { scheduledAt: Date | null }>(
      (autoPostRows as Array<{ id: string; scheduledAt: Date | null }>).map((r) => [r.id, r]),
    );
    for (const id of autoPostIds) {
      const row = postById.get(id);
      if (row?.scheduledAt) {
        plannedPublishAt = row.scheduledAt.toISOString();
        break;
      }
    }
  }

  const creditAvailable =
    creditWallet === undefined
      ? undefined
      : creditWallet === null
        ? 0
        : Math.max(
            0,
            Number(creditWallet.balance ?? 0) - Number(creditWallet.reservedBalance ?? 0),
          );

  return {
    fanpageTarget,
    hasZaloOa,
    hasMessengerConnection,
    hasVerifiedEmailDomain: verifiedDomainsCount > 0,
    hasMetaOrGoogleAdsConnection: adsConnectionsCount > 0,
    supportsFunnelLivePublish: params.supportsFunnelLivePublish ?? false,
    supportsEmailLiveSend: params.supportsEmailLiveSend ?? false,
    supportsAdsLivePublish: params.supportsAdsLivePublish ?? false,
    branchCount,
    ragDocumentCount,
    optedInMessagingCustomerCount,
    subscribedEmailContactCount,
    creditAvailable,
    capacityCheck: {
      inventory,
      scheduleAvailability,
    },
    guardrail: guardrail
      ? {
          maxDailyAdSpend:
            guardrail.maxDailyAdSpend != null ? Number(guardrail.maxDailyAdSpend) : null,
          maxCampaignBudget:
            guardrail.maxCampaignBudget != null ? Number(guardrail.maxCampaignBudget) : null,
          stopLossCpl: guardrail.stopLossCpl != null ? Number(guardrail.stopLossCpl) : null,
          stopLossCpa: guardrail.stopLossCpa != null ? Number(guardrail.stopLossCpa) : null,
          emergencyStop: Boolean(guardrail.emergencyStop),
        }
      : null,
    estimatedRecipients: Math.min(reachableCustomerCount, 500),
    plannedPublishAt,
    plannedCampaignStartAt: new Date(now.getTime() + 24 * 3600_000).toISOString(),
    quietHours: { start: '21:30', end: '08:00' },
  };
}
