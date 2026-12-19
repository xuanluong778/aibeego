import type { Job } from 'bullmq';
import {
  MessageChannel,
  MessagingCampaignRecipientStatus,
  MessagingConsentStatus,
  MessagingFollowStatus,
  MessagingProviderKind,
  prisma,
  type Prisma,
} from '@marketingspa/database';
import { buildIntegrationScopeKey } from '@marketingspa/database';
import { normalizeMessengerWebhook, normalizeZaloWebhook, WS_EVENTS } from '@marketingspa/shared';
import type Redis from 'ioredis';
import { publishRealtime } from '../lib/realtime';
import { refreshCampaignAggregates } from '../lib/messaging-campaign-helpers';
import { handleInboundCustomerMessage } from '../lib/messaging-reply-handler';

export type MessagingWebhookJobData = {
  organizationId: string;
  channel: MessageChannel;
  providerKind: MessagingProviderKind;
  connectionId: string;
  accountRef: string;
  payload: unknown;
  receiptEventKey?: string;
};

function normalizeEvents(
  providerKind: MessagingProviderKind,
  payload: unknown,
  accountRef: string,
) {
  if (providerKind === MessagingProviderKind.MESSENGER) {
    return normalizeMessengerWebhook(payload, accountRef);
  }
  return normalizeZaloWebhook(payload, accountRef);
}

export async function processMessagingWebhook(job: Job<MessagingWebhookJobData>, redis?: Redis) {
  const data = job.data;
  const connection = await prisma.messagingChannelConnection.findFirst({
    where: {
      id: data.connectionId,
      organizationId: data.organizationId,
      channel: data.channel,
      providerKind: data.providerKind,
      accountRef: data.accountRef,
    },
  });
  if (!connection || connection.isPaused) {
    return { skipped: true, reason: 'connection_inactive' };
  }

  const events = normalizeEvents(data.providerKind, data.payload, data.accountRef);

  for (const event of events) {
    if (!event.externalUserId || event.accountRef !== data.accountRef) continue;

    await prisma.$transaction(
      async (db) => {
        // Serialize each account's DB effects; ledger, attribution, suppression and
        // CRM writes commit together. A failure remains safely retryable.
        await db.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${data.organizationId}:${data.channel}:${data.accountRef}`}, 0))::text`;
        const eventKey = `${data.organizationId}:${event.rawEventKey}`;
        const previous = await db.messagingWebhookEvent.findFirst({
          where: {
            organizationId: data.organizationId,
            channel: data.channel,
            eventKey: { in: [eventKey, event.rawEventKey] },
            processedAt: { not: null },
          },
        });
        if (previous) return;

        const channel =
          event.channel === 'MESSENGER' ? MessageChannel.MESSENGER : MessageChannel.ZALO;

        const followStatus =
          event.followStatus === 'FOLLOWING'
            ? MessagingFollowStatus.FOLLOWING
            : event.followStatus === 'UNFOLLOWED'
              ? MessagingFollowStatus.UNFOLLOWED
              : event.eventType === 'follow'
                ? MessagingFollowStatus.FOLLOWING
                : event.eventType === 'unfollow'
                  ? MessagingFollowStatus.UNFOLLOWED
                  : undefined;

        const integrationScopeKey = buildIntegrationScopeKey({
          channel,
          channelAccountRef: event.accountRef,
        });

        const existing = await db.messagingContactIdentity.findFirst({
          where: {
            organizationId: data.organizationId,
            integrationScopeKey,
            externalUserId: event.externalUserId,
          },
        });

        const now = event.timestamp ?? new Date();
        const isInboundMessage = event.direction === 'inbound' && event.eventType === 'message';
        const previousStateAt =
          existing?.metadata && typeof existing.metadata === 'object'
            ? Date.parse(
                String((existing.metadata as Record<string, unknown>).lastStateEventAt || ''),
              )
            : NaN;
        const currentState = !Number.isFinite(previousStateAt) || now.getTime() >= previousStateAt;
        const hasStateChange = followStatus !== undefined || event.isBlocked !== undefined;

        let identityId: string;
        if (existing) {
          await db.messagingContactIdentity.update({
            where: { id: existing.id },
            data: {
              externalConversationId:
                event.externalConversationId ?? existing.externalConversationId,
              displayName: event.displayName ?? existing.displayName,
              followStatus: currentState
                ? (followStatus ?? existing.followStatus)
                : existing.followStatus,
              isBlocked: currentState
                ? (event.isBlocked ?? existing.isBlocked)
                : existing.isBlocked,
              lastInboundAt:
                isInboundMessage && (!existing.lastInboundAt || now > existing.lastInboundAt)
                  ? now
                  : existing.lastInboundAt,
              lastOutboundAt:
                event.direction === 'outbound' &&
                (!existing.lastOutboundAt || now > existing.lastOutboundAt)
                  ? now
                  : existing.lastOutboundAt,
              ...(isInboundMessage &&
              !existing.optedOut &&
              existing.consentStatus !== MessagingConsentStatus.OPTED_OUT
                ? { consentStatus: MessagingConsentStatus.OPTED_IN }
                : {}),
              metadata: {
                ...((existing.metadata as object) ?? {}),
                lastEventType: event.eventType,
                ...(currentState && hasStateChange ? { lastStateEventAt: now.toISOString() } : {}),
              },
            },
          });
          identityId = existing.id;
        } else {
          const created = await db.messagingContactIdentity.create({
            data: {
              organizationId: data.organizationId,
              channel,
              integrationScopeKey,
              externalUserId: event.externalUserId,
              externalConversationId: event.externalConversationId,
              displayName: event.displayName,
              followStatus: followStatus ?? MessagingFollowStatus.UNKNOWN,
              lastInboundAt: isInboundMessage ? now : undefined,
              lastOutboundAt: event.direction === 'outbound' ? now : undefined,
              // Inbound Messenger/Zalo = khách đã tương tác → opt-in cho cửa sổ tư vấn
              consentStatus: isInboundMessage ? MessagingConsentStatus.OPTED_IN : undefined,
              metadata: {
                lastEventType: event.eventType,
                ...(hasStateChange ? { lastStateEventAt: now.toISOString() } : {}),
              },
            },
          });
          identityId = created.id;
        }

        await updateCampaignRecipientFromWebhook(
          data.organizationId,
          channel,
          event,
          undefined,
          db,
        );

        if (event.eventType === 'message' && event.direction === 'inbound') {
          await handleInboundCustomerMessage(
            {
              organizationId: data.organizationId,
              channel,
              accountRef: event.accountRef || data.accountRef,
              externalUserId: event.externalUserId,
              text: event.text,
              timestamp: now,
              identityId,
            },
            db,
          );
        }
        await db.messagingWebhookEvent.upsert({
          where: { channel_eventKey: { channel, eventKey } },
          create: {
            organizationId: data.organizationId,
            channel,
            eventKey,
            processedAt: new Date(),
          },
          update: { processedAt: new Date() },
        });
      },
      { timeout: 15_000 },
    );
  }

  // A realtime outage cannot roll back committed webhook effects or trigger a resend.
  if (redis)
    await publishRealtime(redis, data.organizationId, WS_EVENTS.MESSAGING_CAMPAIGN_RECIPIENT, {
      eventType: 'webhook_sync',
      connectionId: connection.id,
    }).catch(() => undefined);

  await prisma.messagingChannelConnection.update({
    where: { id: connection.id },
    data: { lastSyncedAt: new Date() },
  });
  if (data.receiptEventKey)
    await prisma.messagingWebhookEvent.updateMany({
      where: {
        organizationId: data.organizationId,
        channel: data.channel,
        eventKey: data.receiptEventKey,
        processedAt: null,
      },
      data: { processedAt: new Date() },
    });

  return { processed: events.length };
}

async function updateCampaignRecipientFromWebhook(
  organizationId: string,
  channel: MessageChannel,
  event: {
    externalUserId: string;
    eventType: string;
    direction: string;
    timestamp: Date;
    providerMessageIds?: string[];
    accountRef: string;
  },
  redis?: Redis,
  db: Prisma.TransactionClient = prisma,
) {
  const ts = event.timestamp ?? new Date();
  const updatedRecipientIds: string[] = [];

  if (event.eventType === 'delivery' && event.providerMessageIds?.length) {
    for (const mid of event.providerMessageIds) {
      const eligible = {
        organizationId,
        providerMessageId: mid,
        status: MessagingCampaignRecipientStatus.SENT,
        identity: {
          channel,
          integrationScopeKey: buildIntegrationScopeKey({
            channel,
            channelAccountRef: event.accountRef,
          }),
        },
      };
      const rows = await db.messagingCampaignRecipient.findMany({
        where: eligible,
        select: { id: true, campaignId: true },
      });
      if (!rows.length) continue;
      await db.messagingCampaignRecipient.updateMany({
        where: eligible,
        data: {
          status: MessagingCampaignRecipientStatus.DELIVERED,
          deliveredAt: ts,
        },
      });
      updatedRecipientIds.push(...rows.map((r) => r.id));
      for (const campaignId of new Set(rows.map((r) => r.campaignId))) {
        await refreshCampaignAggregates(campaignId, db);
      }
    }
  }

  if (event.eventType === 'read') {
    const rows = await db.messagingCampaignRecipient.findMany({
      where: {
        organizationId,
        status: {
          in: [MessagingCampaignRecipientStatus.SENT, MessagingCampaignRecipientStatus.DELIVERED],
        },
        readAt: null,
        sentAt: { lte: ts },
        identity: {
          externalUserId: event.externalUserId,
          channel,
          integrationScopeKey: buildIntegrationScopeKey({
            channel,
            channelAccountRef: event.accountRef,
          }),
        },
      },
      select: { id: true, campaignId: true },
    });
    if (rows.length) {
      await db.messagingCampaignRecipient.updateMany({
        where: { id: { in: rows.map((r) => r.id) } },
        data: { status: MessagingCampaignRecipientStatus.READ, readAt: ts },
      });
      updatedRecipientIds.push(...rows.map((r) => r.id));
      for (const campaignId of new Set(rows.map((r) => r.campaignId))) {
        await refreshCampaignAggregates(campaignId, db);
      }
    }
  }

  // inbound reply / opt-out handled by handleInboundCustomerMessage

  if (redis && updatedRecipientIds.length) {
    await publishRealtime(redis, organizationId, WS_EVENTS.MESSAGING_CAMPAIGN_RECIPIENT, {
      recipientIds: updatedRecipientIds,
      eventType: event.eventType,
    });
  }
}
