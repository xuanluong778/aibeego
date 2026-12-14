import type { InboxChannelFilter } from '@/components/chatbot-cskh/chatbot-inbox-filters';

export type MessagesInboxUrlParams = {
  conversationId?: string | null;
  botId?: string | null;
  /** DB channel (facebook | website | zalo) or inbox tab key */
  channel?: string | null;
  /** pageId (facebook) | domain (website) | accountRef (zalo) */
  channelRef?: string | null;
  channelId?: string | null;
};

const INBOX_CHANNELS = new Set<InboxChannelFilter>(['all', 'facebook', 'zalo', 'website']);

export function isInboxChannelFilter(
  value: string | null | undefined,
): value is InboxChannelFilter {
  return Boolean(value && INBOX_CHANNELS.has(value as InboxChannelFilter));
}

/** Map DB conversation.channel → tab filter */
export function inboxChannelFromDbChannel(channel?: string | null): InboxChannelFilter {
  const c = (channel || '').toLowerCase();
  if (c === 'facebook') return 'facebook';
  if (c === 'zalo') return 'zalo';
  if (c === 'website') return 'website';
  return 'all';
}

export function buildMessagesInboxUrl(params: MessagesInboxUrlParams): string {
  const qs = new URLSearchParams();
  const conversationId = params.conversationId?.trim();
  const botId = params.botId?.trim();
  const channelRef = (params.channelRef ?? params.channelId)?.trim();
  const tab = isInboxChannelFilter(params.channel ?? undefined)
    ? (params.channel as InboxChannelFilter)
    : inboxChannelFromDbChannel(params.channel);

  if (conversationId) qs.set('conversationId', conversationId);
  if (botId) qs.set('botId', botId);
  if (tab && tab !== 'all') {
    qs.set('channel', tab);
    if (channelRef) qs.set('channelId', channelRef);
  }

  const query = qs.toString();
  return query ? `/messages?${query}` : '/messages';
}

export function parseMessagesInboxSearchParams(searchParams: URLSearchParams): {
  conversationId: string | null;
  botId: string | null;
  channel: InboxChannelFilter | null;
  channelId: string | null;
} {
  const conversationId = searchParams.get('conversationId');
  const botId = searchParams.get('botId');
  const rawChannel = searchParams.get('channel');
  const channel = isInboxChannelFilter(rawChannel) ? rawChannel : null;
  const channelId = searchParams.get('channelId');
  return { conversationId, botId, channel, channelId };
}
