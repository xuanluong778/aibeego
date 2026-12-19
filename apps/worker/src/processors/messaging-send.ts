import type { Job } from 'bullmq';
import { UnrecoverableError, DelayedError } from 'bullmq';
import {
  MessageChannel,
  MessagingCampaignRecipientStatus,
  MessagingCampaignStatus,
  MessagingProviderKind,
  MessagingChannelAccountStatus,
  PlanPolicy,
  prisma,
} from '@marketingspa/database';
import type Redis from 'ioredis';
import {
  isPermanentMessagingError,
  MESSAGING_RESCHEDULE_REASON_CODES,
  renderTemplateWithFallbacks,
  sendMessengerHttp,
  sendZaloOaHttp,
  sendZbsTemplateHttp,
  type MessagingSendJobData,
} from '@marketingspa/shared';
import {
  checkCampaignRecipientEligibility,
  getOrgMessagingPolicy,
} from '../lib/messaging-campaign-eligibility';
import {
  buildRecipientRenderContext,
  emitCampaignRealtime,
  emitRecipientRealtime,
  maybeCompleteCampaign,
  refreshCampaignAggregates,
} from '../lib/messaging-campaign-helpers';
import { parseConnectionCredentials } from '../lib/encryption';
import { acquireMessagingRateLimit } from '../lib/messaging-rate-limit';
import { ensureFreshZaloAccessToken } from '../lib/zalo-token-refresh';

const TERMINAL_STATUSES: MessagingCampaignRecipientStatus[] = [
  MessagingCampaignRecipientStatus.SENT,
  MessagingCampaignRecipientStatus.DELIVERED,
  MessagingCampaignRecipientStatus.READ,
  MessagingCampaignRecipientStatus.REPLIED,
];

export async function processMessagingSend(job: Job<MessagingSendJobData>, redis: Redis) {
  const { organizationId, campaignId, recipientId } = job.data;
  await new PlanPolicy(prisma).assertFeature(organizationId, 'messaging_campaigns');

  const recipient = await prisma.messagingCampaignRecipient.findFirst({
    where: { id: recipientId, organizationId, campaignId },
    include: { identity: true },
  });
  if (!recipient) return { skipped: true, reason: 'recipient_not_found' };

  if (TERMINAL_STATUSES.includes(recipient.status)) {
    return { skipped: true, reason: 'already_sent', status: recipient.status };
  }

  const campaign = await prisma.messagingCampaign.findFirst({
    where: { id: campaignId, organizationId },
    include: { messageTemplate: true },
  });
  if (!campaign) return { skipped: true, reason: 'campaign_not_found' };

  if (campaign.status === MessagingCampaignStatus.CANCELLED) {
    return { skipped: true, reason: 'campaign_cancelled' };
  }
  if (campaign.status === MessagingCampaignStatus.PAUSED) {
    return { skipped: true, reason: 'campaign_paused' };
  }
  if (campaign.status !== MessagingCampaignStatus.RUNNING) {
    return { skipped: true, reason: 'campaign_not_running', status: campaign.status };
  }

  const claimed = await prisma.messagingCampaignRecipient.updateMany({
    where: {
      id: recipientId,
      status: MessagingCampaignRecipientStatus.QUEUED,
    },
    data: {
      status: MessagingCampaignRecipientStatus.PENDING,
      attemptCount: { increment: 1 },
    },
  });
  if (claimed.count === 0) {
    const current = await prisma.messagingCampaignRecipient.findUnique({
      where: { id: recipientId },
    });
    if (current && TERMINAL_STATUSES.includes(current.status)) {
      return { skipped: true, reason: 'already_sent' };
    }
    return { skipped: true, reason: 'not_claimable', status: current?.status };
  }

  const statusRecheck = await prisma.messagingCampaign.findUnique({
    where: { id: campaignId },
    select: { status: true },
  });
  if (statusRecheck?.status === MessagingCampaignStatus.PAUSED) {
    await prisma.messagingCampaignRecipient.update({
      where: { id: recipientId },
      data: { status: MessagingCampaignRecipientStatus.QUEUED },
    });
    return { skipped: true, reason: 'campaign_paused' };
  }
  if (statusRecheck?.status === MessagingCampaignStatus.CANCELLED) {
    await prisma.messagingCampaignRecipient.update({
      where: { id: recipientId },
      data: { status: MessagingCampaignRecipientStatus.QUEUED },
    });
    return { skipped: true, reason: 'campaign_cancelled' };
  }

  let connection = campaign.channelConnectionId
    ? await prisma.messagingChannelConnection.findFirst({
        where: { id: campaign.channelConnectionId, organizationId },
      })
    : null;

  if (!campaign.channelConnectionId) {
    await markRecipientFailed(
      recipientId,
      'CONNECTION_REQUIRED',
      'Chiến dịch thiếu channelConnectionId — không tự chọn kết nối',
    );
    throw new UnrecoverableError('channel_connection_required');
  }

  if (!connection || connection.isPaused) {
    await markRecipientFailed(recipientId, 'CONNECTION_INACTIVE', 'Kết nối kênh không khả dụng');
    throw new UnrecoverableError('connection_inactive');
  }

  const policy = await getOrgMessagingPolicy(organizationId);
  const rateScope = campaign.integrationId ?? connection.id;
  const meta = (connection.metadata ?? {}) as { rateLimit?: { perSecond?: number } };
  const channelLimit =
    policy.channelRateLimits[campaign.channel] ??
    policy.channelRateLimits[connection.providerKind] ??
    meta.rateLimit?.perSecond;
  await acquireMessagingRateLimit(redis, connection.providerKind, rateScope, channelLimit);

  if (connection.providerKind === MessagingProviderKind.ZALO_OA) {
    await ensureFreshZaloAccessToken(connection.id, organizationId);
  }
  // Rate limiting / token refresh can outlive a pause, disconnect or token rotation.
  connection = await prisma.messagingChannelConnection.findFirst({
    where: { id: connection.id, organizationId, channel: campaign.channel },
  });
  if (
    !connection ||
    connection.isPaused ||
    connection.status !== MessagingChannelAccountStatus.ACTIVE ||
    (connection.tokenExpiresAt && connection.tokenExpiresAt.getTime() <= Date.now())
  ) {
    await markRecipientFailed(
      recipientId,
      'CONNECTION_INACTIVE',
      'Kết nối đã thay đổi hoặc token hết hạn trước lúc gửi',
    );
    throw new UnrecoverableError('connection_inactive');
  }

  const eligibility = await checkCampaignRecipientEligibility({
    organizationId,
    campaignId,
    channel: campaign.channel,
    campaignType: campaign.campaignType,
    identityId: recipient.identityId,
    channelConnectionId: connection.id,
    messageTemplateId: campaign.messageTemplateId,
    customerId: recipient.customerId,
    leadId: recipient.leadId,
    includeQuietHours: true,
  });

  if (!eligibility.eligible) {
    const reason = eligibility.reasonCode ?? 'not_eligible';

    // Quiet hours / cooldown → reschedule, KHÔNG đánh dấu failed
    if (MESSAGING_RESCHEDULE_REASON_CODES.has(reason)) {
      const delayUntil = eligibility.nextEligibleAt?.getTime() ?? Date.now() + 15 * 60_000;
      await prisma.messagingCampaignRecipient.update({
        where: { id: recipientId },
        data: {
          status: MessagingCampaignRecipientStatus.QUEUED,
          lastError: eligibility.reasonMessage ?? reason,
          exclusionReason: null,
          eligible: true,
        },
      });
      await job.moveToDelayed(Math.max(delayUntil, Date.now() + 5_000));
      throw new DelayedError();
    }

    const permanent = isPermanentMessagingError({ reasonCode: reason });
    await prisma.messagingCampaignRecipient.update({
      where: { id: recipientId },
      data: {
        status: permanent
          ? MessagingCampaignRecipientStatus.SKIPPED
          : MessagingCampaignRecipientStatus.QUEUED,
        eligible: false,
        exclusionReason: eligibility.reasonMessage ?? reason,
        providerMode: eligibility.providerMode,
        lastError: eligibility.reasonMessage ?? reason,
      },
    });
    await refreshCampaignAggregates(campaignId);
    await emitRecipientRealtime(redis, organizationId, campaignId, recipientId, 'SKIPPED');
    if (permanent) {
      throw new UnrecoverableError(reason);
    }
    throw new Error(reason);
  }

  let renderedContent = recipient.renderedContent;
  if (!renderedContent && campaign.messageTemplate) {
    const context = await buildRecipientRenderContext(
      organizationId,
      recipient.identity,
      (campaign.variables ?? {}) as Record<string, string>,
    );
    const fallbacks = (campaign.messageTemplate.variableFallbacks ?? {}) as Record<string, string>;
    const { rendered } = renderTemplateWithFallbacks(
      campaign.messageTemplate.body,
      context,
      fallbacks,
    );
    renderedContent = rendered;
  }

  const credentials = parseConnectionCredentials(connection.encryptedCredentials);
  const externalUserId = recipient.identity.externalUserId;

  // Feature flag: MESSAGING_LIVE_SEND=true → all live
  // hoặc MESSAGING_LIVE_PAGE_IDS=pageId1,pageId2 → live chỉ các Page nội bộ
  const liveAll = process.env.MESSAGING_LIVE_SEND === 'true';
  const livePageIds = (process.env.MESSAGING_LIVE_PAGE_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const liveSend =
    liveAll ||
    (connection.channel === MessageChannel.MESSENGER &&
      livePageIds.includes(connection.accountRef));
  if (!liveSend) {
    const now = new Date();
    const dryRunId = `dryrun:${recipient.idempotencyKey}`;
    await prisma.messagingCampaignRecipient.update({
      where: { id: recipientId },
      data: {
        status: MessagingCampaignRecipientStatus.SKIPPED,
        renderedContent,
        providerMode: eligibility.providerMode,
        providerMessageId: null,
        sentAt: null,
        queuedAt: recipient.queuedAt ?? now,
        cost: 0,
        exclusionReason: 'DRY_RUN',
        lastError: 'Chạy thử: không gửi tới nhà cung cấp',
      },
    });
    await refreshCampaignAggregates(campaignId);
    await emitRecipientRealtime(redis, organizationId, campaignId, recipientId, 'SKIPPED');
    await emitCampaignRealtime(redis, organizationId, campaignId);
    await maybeCompleteCampaign(campaignId);
    return {
      recipientId,
      dryRun: true,
      simulationId: dryRunId,
      liveSend: false,
    };
  }

  let sendResult: Awaited<ReturnType<typeof executeProviderSend>>;
  const [freshRecipient, freshCampaign, freshConnection] = await Promise.all([
    prisma.messagingCampaignRecipient.findFirst({
      where: { id: recipientId, organizationId, campaignId },
      include: { identity: true },
    }),
    prisma.messagingCampaign.findUnique({ where: { id: campaignId }, select: { status: true } }),
    prisma.messagingChannelConnection.findFirst({
      where: { id: connection.id, organizationId, channel: campaign.channel },
    }),
  ]);
  if (!freshRecipient || freshRecipient.status !== MessagingCampaignRecipientStatus.PENDING)
    return { skipped: true, reason: 'recipient_changed_before_send' };
  if (
    freshCampaign?.status !== MessagingCampaignStatus.RUNNING ||
    !freshConnection ||
    freshConnection.isPaused ||
    freshConnection.status !== MessagingChannelAccountStatus.ACTIVE ||
    freshConnection.encryptedCredentials !== connection.encryptedCredentials ||
    (freshConnection.tokenExpiresAt && freshConnection.tokenExpiresAt.getTime() <= Date.now()) ||
    freshRecipient.identity.optedOut ||
    freshRecipient.identity.isBlocked ||
    freshRecipient.identity.consentStatus === 'OPTED_OUT'
  ) {
    await prisma.messagingCampaignRecipient.updateMany({
      where: {
        id: recipientId,
        organizationId,
        campaignId,
        status: MessagingCampaignRecipientStatus.PENDING,
      },
      data: {
        status: MessagingCampaignRecipientStatus.SKIPPED,
        exclusionReason: 'PRE_SEND_STATE_CHANGED',
        lastError: 'Trạng thái gửi đã thay đổi; cần lập lịch lại sau khi kiểm tra',
      },
    });
    return { skipped: true, reason: 'pre_send_state_changed' };
  }
  try {
    sendResult = await executeProviderSend({
      providerKind: connection.providerKind,
      channel: campaign.channel,
      credentials,
      externalUserId,
      phone: recipient.identity.phoneNormalized,
      text: renderedContent ?? '',
      templateId: campaign.messageTemplate?.providerTemplateId ?? campaign.messageTemplate?.id,
      templateVariables: (campaign.variables ?? {}) as Record<string, string>,
    });
  } catch {
    // The request may have reached the provider. Keep it out of the automatic retry path.
    await markRecipientFailed(
      recipientId,
      'RECONCILIATION_REQUIRED',
      'Kết quả gửi chưa rõ; cần đối soát trước khi gửi lại',
    );
    throw new UnrecoverableError('RECONCILIATION_REQUIRED');
  }

  if (
    sendResult.reasonCode === 'RECONCILIATION_REQUIRED' ||
    (sendResult.success && !sendResult.messageId?.trim()) ||
    (sendResult.httpStatus ?? 0) >= 500
  ) {
    if (sendResult.messageId?.trim())
      await prisma.messagingCampaignRecipient.updateMany({
        where: { id: recipientId, status: MessagingCampaignRecipientStatus.PENDING },
        data: { providerMessageId: sendResult.messageId.trim() },
      });
    await markRecipientFailed(
      recipientId,
      'RECONCILIATION_REQUIRED',
      'Nhà cung cấp chưa xác nhận mã tin nhắn; cần đối soát trước khi gửi lại',
    );
    throw new UnrecoverableError('RECONCILIATION_REQUIRED');
  }

  if (!sendResult.success) {
    if (sendResult.httpStatus === 429 && sendResult.retryable) {
      if (Number(recipient.attemptCount ?? 0) + 1 >= (job.opts.attempts ?? 3)) {
        await markRecipientFailed(
          recipientId,
          'RATE_LIMIT_RETRY_EXHAUSTED',
          'Đã hết số lần thử lại sau giới hạn tốc độ',
        );
        throw new UnrecoverableError('RATE_LIMIT_RETRY_EXHAUSTED');
      }
      await prisma.messagingCampaignRecipient.update({
        where: { id: recipientId },
        data: { status: MessagingCampaignRecipientStatus.QUEUED, lastError: sendResult.message },
      });
      const delayMs = (sendResult.retryAfterSeconds ?? 5) * 1000;
      await job.moveToDelayed(Date.now() + delayMs);
      throw new DelayedError();
    }

    const permanent = isPermanentMessagingError({
      reasonCode: sendResult.reasonCode,
      httpStatus: sendResult.httpStatus,
      message: sendResult.message,
    });

    if (permanent || job.attemptsMade + 1 >= (job.opts.attempts ?? 1)) {
      await markRecipientFailed(
        recipientId,
        sendResult.reasonCode ?? 'SEND_FAILED',
        sendResult.message,
      );
      await refreshCampaignAggregates(campaignId);
      await emitRecipientRealtime(redis, organizationId, campaignId, recipientId, 'FAILED');
      await maybeCompleteCampaign(campaignId);
      throw new UnrecoverableError(sendResult.message);
    }

    await prisma.messagingCampaignRecipient.update({
      where: { id: recipientId },
      data: {
        status: MessagingCampaignRecipientStatus.QUEUED,
        lastError: sendResult.message,
      },
    });
    throw new Error(sendResult.message);
  }

  const now = new Date();
  const persisted = await prisma.messagingCampaignRecipient.updateMany({
    where: {
      id: recipientId,
      organizationId,
      campaignId,
      status: MessagingCampaignRecipientStatus.PENDING,
    },
    data: {
      status: MessagingCampaignRecipientStatus.SENT,
      renderedContent,
      providerMode: eligibility.providerMode,
      providerMessageId: sendResult.messageId,
      sentAt: now,
      queuedAt: recipient.queuedAt ?? now,
      cost: sendResult.estimatedCost ?? eligibility.estimatedCost ?? 0,
      lastError: null,
    },
  });
  if (!persisted.count) {
    await prisma.messagingCampaignRecipient.updateMany({
      where: { id: recipientId, organizationId, campaignId, providerMessageId: null },
      data: { providerMessageId: sendResult.messageId, sentAt: now },
    });
    return { recipientId, messageId: sendResult.messageId, stateChangedAfterSend: true };
  }

  await prisma.messagingContactIdentity.update({
    where: { id: recipient.identityId },
    data: { lastOutboundAt: now },
  });

  await refreshCampaignAggregates(campaignId);
  await emitRecipientRealtime(redis, organizationId, campaignId, recipientId, 'SENT');
  await emitCampaignRealtime(redis, organizationId, campaignId);
  await maybeCompleteCampaign(campaignId);

  return {
    recipientId,
    messageId: sendResult.messageId,
    providerKind: connection.providerKind,
  };
}

async function markRecipientFailed(recipientId: string, code: string, message: string) {
  await prisma.messagingCampaignRecipient.updateMany({
    where: { id: recipientId, status: MessagingCampaignRecipientStatus.PENDING },
    data: {
      status: MessagingCampaignRecipientStatus.FAILED,
      lastError: message,
      exclusionReason: code,
    },
  });
}

async function executeProviderSend(params: {
  providerKind: MessagingProviderKind;
  channel: MessageChannel;
  credentials: Record<string, string>;
  externalUserId: string;
  phone: string | null;
  text: string;
  templateId?: string;
  templateVariables: Record<string, string>;
}) {
  if (params.providerKind === MessagingProviderKind.MESSENGER) {
    const token = params.credentials.pageAccessToken || params.credentials.accessToken;
    return sendMessengerHttp({
      pageAccessToken: token ?? '',
      recipientId: params.externalUserId,
      text: params.text,
    });
  }

  if (params.providerKind === MessagingProviderKind.ZBS_TEMPLATE) {
    const phone = params.phone ?? params.externalUserId;
    return sendZbsTemplateHttp({
      accessToken: params.credentials.accessToken ?? '',
      phone,
      templateId: params.templateId ?? params.credentials.templateId ?? '',
      templateData: params.templateVariables,
    });
  }

  const token = params.credentials.accessToken || params.credentials.oaAccessToken;
  return sendZaloOaHttp({
    accessToken: token ?? '',
    recipientId: params.externalUserId,
    text: params.text,
  });
}
