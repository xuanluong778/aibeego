'use client';

import { useEffect, useMemo, useRef, useState, type ElementType, type UIEvent } from 'react';
import { Bot, Globe, MessageSquare, Plus, Trash2, Users, Zap, Facebook } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingState, EmptyState, ErrorState } from '@/components/shared/page-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useChatbotOverview,
  useChatbotBots,
  useChatbotKnowledge,
  useChatbotChannels,
  useChatbotInbox,
  useChatbotInboxChannelOptions,
  useChatbotUnreadSummary,
  useChatbotLeads,
  useChatbotSettings,
  useChatbotOpenAiStatus,
  useChatbotFacebookPages,
  useChatbotFacebookWebhookStatus,
  useCreateChatbotBot,
  useUpdateChatbotBot,
  useDeleteChatbotBot,
  useChatbotEmbed,
  useCreateKnowledge,
  useDeleteKnowledge,
  useCreateChannel,
  useDeleteChannel,
  useUpdateChatbotSettings,
  useConnectFacebookPage,
  useDisconnectFacebookPage,
  useAssignFacebookPageBot,
  useSyncChatbotFacebookFromAutoPost,
  useChatbotTakeover,
  useChatbotInboxReply,
  useChatbotConversation,
  useMarkChatbotConversationRead,
} from '@/hooks/use-chatbot-cskh';
import { CHANNEL_LABELS, SOURCE_TYPE_LABELS, type ChatbotBot } from '@/types/chatbot-cskh';
import { formatDateTime } from '@/lib/format';
import Link from 'next/link';
import { facebookChannelsHref, getFacebookReviewCopy } from '@/lib/facebook-review-copy';
import { useFacebookReviewLocale } from '@/lib/facebook-review-locale';
import { BotFormPanel } from '@/components/chatbot-cskh/bot-form-panel';
import { ChatbotEmbedList } from '@/components/chatbot-cskh/chatbot-embed-list';
import { ChatbotVisitorAvatar } from '@/components/chatbot-cskh/chatbot-visitor-avatar';
import {
  ChatbotInboxFilters,
  type InboxChannelFilter,
} from '@/components/chatbot-cskh/chatbot-inbox-filters';
import { useAutoPostStatus } from '@/hooks/use-auto-post';

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  icon: ElementType;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function InboxListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg border p-3">
          <div className="flex items-start gap-2">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3 max-w-[180px]" />
              <Skeleton className="h-3 w-1/2 max-w-[140px]" />
              <Skeleton className="h-3 w-full" />
            </div>
            <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ConversationDetailSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 border-b pb-2">
        <Skeleton className="h-8 w-8 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
          <Skeleton className={`h-10 rounded-lg ${i % 2 === 0 ? 'w-2/3' : 'w-1/2'}`} />
        </div>
      ))}
    </div>
  );
}

export default function ChatbotCskhPage() {
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null);
  const [inboxId, setInboxId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('bots');
  const [botForm, setBotForm] = useState<Partial<ChatbotBot> | null>(null);
  const [kbForm, setKbForm] = useState({ title: '', content: '', sourceType: 'FAQ' });
  const [fbForm, setFbForm] = useState({ pageName: '', pageId: '', pageAccessToken: '' });
  const [showFbDiag, setShowFbDiag] = useState(false);
  const [showManualFbToken, setShowManualFbToken] = useState(false);
  const [showCreatedChannels, setShowCreatedChannels] = useState(false);
  const [settingsForm, setSettingsForm] = useState<{
    model?: string;
    temperature?: number;
    systemPrompt?: string;
    monthlyLimit?: number;
  } | null>(null);
  const [testOpenAi, setTestOpenAi] = useState(false);
  const [inboxChannel, setInboxChannel] = useState<InboxChannelFilter>('all');
  const [inboxChannelId, setInboxChannelId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const inboxScrollRef = useRef<HTMLDivElement | null>(null);

  const overview = useChatbotOverview();
  const bots = useChatbotBots();
  const knowledge = useChatbotKnowledge(selectedBotId ?? undefined);
  const { data: autoPostStatus } = useAutoPostStatus();
  const canPastePageToken = Boolean(autoPostStatus?.canUseServerEnv);
  const channels = useChatbotChannels();
  const inbox = useChatbotInbox({
    enabled: activeTab === 'inbox',
    botId: selectedBotId,
    channel: inboxChannel,
    channelId: inboxChannelId,
  });
  const channelOptions = useChatbotInboxChannelOptions(selectedBotId);
  const unreadSummary = useChatbotUnreadSummary(15, {
    botId: activeTab === 'inbox' ? selectedBotId : null,
  });
  const conversation = useChatbotConversation(inboxId);
  const markRead = useMarkChatbotConversationRead();
  const leads = useChatbotLeads();
  const settings = useChatbotSettings();
  const openAiStatus = useChatbotOpenAiStatus(testOpenAi);
  const facebook = useChatbotFacebookPages();
  const fbWebhook = useChatbotFacebookWebhookStatus();
  const fbLocale = useFacebookReviewLocale();
  const fbCopy = getFacebookReviewCopy(fbLocale);
  const m = fbCopy.messenger;
  const d = m.diag;
  const fbAutoPost = fbCopy.autoPost;
  const embed = useChatbotEmbed(selectedBotId);

  const createBot = useCreateChatbotBot();
  const updateBot = useUpdateChatbotBot();
  const deleteBot = useDeleteChatbotBot();
  const createKb = useCreateKnowledge();
  const deleteKb = useDeleteKnowledge();
  const createChannel = useCreateChannel();
  const deleteChannel = useDeleteChannel();
  const updateSettings = useUpdateChatbotSettings();
  const connectFb = useConnectFacebookPage();
  const disconnectFb = useDisconnectFacebookPage();
  const assignFbBot = useAssignFacebookPageBot();
  const syncFbFromAutoPost = useSyncChatbotFacebookFromAutoPost();
  const takeover = useChatbotTakeover();
  const inboxReply = useChatbotInboxReply();

  const inboxItems = useMemo(() => inbox.data?.pages.flatMap((p) => p.items) ?? [], [inbox.data]);

  useEffect(() => {
    if (!selectedBotId && bots.data?.[0]?.id) {
      setSelectedBotId(bots.data[0].id);
    }
  }, [bots.data, selectedBotId]);

  useEffect(() => {
    if (!inboxId) return;
    markRead.mutate(inboxId);
    setReplyText('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxId]);

  const activeBot = useMemo(
    () => bots.data?.find((b) => b.id === selectedBotId) ?? bots.data?.[0],
    [bots.data, selectedBotId],
  );

  const botId = activeBot?.id ?? null;

  const onInboxScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight > 80) return;
    if (inbox.hasNextPage && !inbox.isFetchingNextPage) {
      void inbox.fetchNextPage();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chatbot CSKH"
        description="Tạo chatbot tư vấn khách, quản lý kiến thức và gắn lên website hoặc Facebook"
      />

      {overview.isLoading && <LoadingState />}
      {overview.isError && <ErrorState onRetry={overview.refetch} />}

      {overview.data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Chatbot đang chạy" value={overview.data.botsActive} icon={Bot} />
          <StatCard
            label="Hội thoại"
            value={overview.data.conversationsTotal}
            icon={MessageSquare}
          />
          <StatCard label="Khách tiềm năng hôm nay" value={overview.data.leadsToday} icon={Users} />
          <StatCard
            label="Câu trả lời AI còn lại"
            value={`${overview.data.repliesRemaining}/${overview.data.monthlyReplyLimit}`}
            icon={Zap}
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
          <TabsTrigger value="bots" className="shrink-0">
            Chatbot
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="shrink-0">
            Kiến thức
          </TabsTrigger>
          <TabsTrigger value="channels" className="shrink-0">
            Kênh chat
          </TabsTrigger>
          <TabsTrigger value="embed" className="shrink-0">
            Gắn lên website
          </TabsTrigger>
          <TabsTrigger value="inbox" className="shrink-0">
            Hộp thư
          </TabsTrigger>
          <TabsTrigger value="leads" className="shrink-0">
            Khách tiềm năng
          </TabsTrigger>
          <TabsTrigger value="settings" className="shrink-0">
            Cài đặt AI
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bots" className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                createBot.reset();
                updateBot.reset();
                setBotForm({
                  botName: 'Chatbot CSKH',
                  consultationTone: 'friendly',
                  status: 'DRAFT',
                  industry: 'Doanh nghiệp SME (đa ngành)',
                });
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Tạo chatbot
            </Button>
          </div>

          {bots.isError && <ErrorState onRetry={bots.refetch} />}

          {(createBot.isError || updateBot.isError || deleteBot.isError) && !botForm && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {(createBot.error as Error | null)?.message ||
                (updateBot.error as Error | null)?.message ||
                (deleteBot.error as Error | null)?.message ||
                'Không thể lưu hoặc cập nhật chatbot. Vui lòng thử lại.'}
            </div>
          )}

          {botForm && (
            <BotFormPanel
              form={botForm}
              onChange={(patch) => setBotForm({ ...botForm, ...patch })}
              saving={createBot.isPending || updateBot.isPending}
              errorMessage={
                createBot.isError
                  ? (createBot.error as Error)?.message || 'Không thể tạo chatbot.'
                  : updateBot.isError
                    ? (updateBot.error as Error)?.message || 'Không thể cập nhật chatbot.'
                    : null
              }
              onSave={() => {
                if (botForm.id) {
                  updateBot.mutate(
                    { ...botForm, id: botForm.id },
                    { onSuccess: () => setBotForm(null) },
                  );
                } else {
                  createBot.mutate(botForm, {
                    onSuccess: (b) => {
                      setSelectedBotId(b.id);
                      setBotForm(null);
                    },
                  });
                }
              }}
              onCancel={() => {
                createBot.reset();
                updateBot.reset();
                setBotForm(null);
              }}
              onActivate={() => {
                if (botForm.id) {
                  updateBot.mutate(
                    { ...botForm, id: botForm.id, status: 'ACTIVE' },
                    { onSuccess: () => setBotForm(null) },
                  );
                }
              }}
            />
          )}

          {!bots.isError && (
            <ChatbotEmbedList
              bots={bots.data}
              facebookPages={facebook.data}
              isLoading={bots.isLoading}
              selectedBotId={botId}
              showEmbed={false}
              showList
              onSelectBot={setSelectedBotId}
              onDelete={(id) => {
                deleteBot.mutate(id, {
                  onSuccess: () => {
                    if (selectedBotId === id) setSelectedBotId(null);
                    if (botForm?.id === id) setBotForm(null);
                  },
                });
              }}
              onUpdateStatus={(id, status) => updateBot.mutate({ id, status })}
              statusChangingId={updateBot.isPending ? (updateBot.variables?.id ?? null) : null}
              onEdit={(bot) => {
                createBot.reset();
                updateBot.reset();
                setSelectedBotId(bot.id);
                setBotForm(bot);
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="knowledge" className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <Label>Chatbot:</Label>
            <Select value={botId ?? ''} onValueChange={setSelectedBotId}>
              <SelectTrigger className="w-full max-w-full sm:w-[220px]">
                <SelectValue placeholder="Chọn bot" />
              </SelectTrigger>
              <SelectContent>
                {bots.data?.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.botName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!botId && <EmptyState title="Chọn hoặc tạo chatbot trước" />}

          {botId && (
            <>
              <div className="rounded-lg border p-4 space-y-3 max-w-2xl">
                <h3 className="font-semibold">Thêm nguồn kiến thức</h3>
                <Input
                  placeholder="Tiêu đề (VD: Bảng giá dịch vụ)"
                  value={kbForm.title}
                  onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })}
                />
                <Select
                  value={kbForm.sourceType}
                  onValueChange={(v) => setKbForm({ ...kbForm, sourceType: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SOURCE_TYPE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  placeholder="Nội dung FAQ, chính sách, bảng giá..."
                  rows={5}
                  value={kbForm.content}
                  onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })}
                />
                <Button
                  disabled={!kbForm.title || createKb.isPending}
                  onClick={() =>
                    createKb.mutate(
                      {
                        botId,
                        title: kbForm.title,
                        sourceType: kbForm.sourceType,
                        content: kbForm.content,
                      },
                      { onSuccess: () => setKbForm({ title: '', content: '', sourceType: 'FAQ' }) },
                    )
                  }
                >
                  Thêm nguồn
                </Button>
              </div>

              <div className="space-y-2">
                {knowledge.data?.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-start justify-between gap-3 rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{src.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {SOURCE_TYPE_LABELS[src.sourceType]}
                      </p>
                      <p className="text-sm mt-1 line-clamp-2">{src.content}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => deleteKb.mutate(src.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="channels" className="space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="font-semibold flex items-center gap-2">
                  <Facebook className="h-4 w-4" /> {m.connectPage}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gắn Fanpage để nhận &amp; trả lời tin nhắn Messenger tự động theo từng chatbot.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={syncFbFromAutoPost.isPending}
                  onClick={() => syncFbFromAutoPost.mutate()}
                >
                  {syncFbFromAutoPost.isPending
                    ? fbAutoPost.connecting
                    : fbAutoPost.syncFromAutoPost}
                </Button>
                {!canPastePageToken && (
                  <Button size="sm" variant="outline" asChild>
                    <Link href={facebookChannelsHref(fbLocale)}>{m.connectAtChannels}</Link>
                  </Button>
                )}
                {fbWebhook.data && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowFbDiag((v) => !v)}
                  >
                    {showFbDiag ? 'Ẩn chi tiết' : 'Chi tiết kỹ thuật'}
                  </Button>
                )}
                {canPastePageToken && (fbWebhook.data?.connectedPageCount ?? 0) > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowManualFbToken((v) => !v)}
                  >
                    {showManualFbToken ? 'Ẩn nhập token' : 'Nhập token thủ công'}
                  </Button>
                )}
              </div>
            </div>

            {fbWebhook.data && (
              <div
                className={`rounded-md px-3 py-2 text-sm ${
                  fbWebhook.data.tokenHealth === 'ok' &&
                  fbWebhook.data.webhookSubscribed &&
                  (fbWebhook.data.connectedPageCount ?? 0) > 0
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-900'
                }`}
              >
                {fbWebhook.data.tokenHealth === 'expired'
                  ? canPastePageToken
                    ? m.tokenExpiredAdmin
                    : m.tokenExpiredUser
                  : fbWebhook.data.lastErrorCode === 'MESSENGER_STANDARD_ACCESS'
                    ? m.webhookStandardAccess
                    : fbWebhook.data.lastErrorCode === 'MISSING_SCOPE'
                      ? m.webhookMissingScope
                      : (fbWebhook.data.connectedPageCount ?? 0) > 0
                        ? fbWebhook.data.webhookSubscribed
                          ? m.webhookReady
                          : m.webhookNotSubscribed
                        : fbWebhook.data.serverConfigured
                          ? m.serverConfiguredSelectBot
                          : canPastePageToken
                            ? m.notConfiguredPaste
                            : m.notConfigured}
              </div>
            )}

            {syncFbFromAutoPost.isError && (
              <p className="text-sm text-red-700">
                {(syncFbFromAutoPost.error as Error)?.message || fbAutoPost.syncFailed}
              </p>
            )}
            {syncFbFromAutoPost.isSuccess &&
              (() => {
                const bridge = syncFbFromAutoPost.data?.chatbotBridge;
                if (bridge?.skippedReason === 'no_active_bot') {
                  return (
                    <p className="text-sm text-amber-700">
                      Chưa có chatbot ở trạng thái Đang chạy (ACTIVE). Hãy vào tab Chatbot bấm Kích
                      hoạt rồi đồng bộ lại.
                    </p>
                  );
                }
                if ((bridge?.linked ?? 0) > 0) {
                  return (
                    <p className="text-sm text-emerald-700">
                      Đã gắn {bridge!.linked} Fanpage vào chatbot
                      {(bridge?.failed ?? 0) > 0 ? ` (${bridge!.failed} trang lỗi)` : ''}.
                    </p>
                  );
                }
                if ((bridge?.failed ?? 0) > 0) {
                  const errDetail = bridge?.results?.find((r) => !r.ok)?.error;
                  return (
                    <p className="text-sm text-red-700">
                      Đồng bộ không thành công ({bridge!.failed} trang lỗi
                      {errDetail ? `: ${errDetail}` : ''}).
                    </p>
                  );
                }
                return null;
              })()}

            {facebook.data && facebook.data.length > 0 && (
              <div className="space-y-2 pt-1">
                {facebook.data.map((p) => {
                  const currentBotId = p.botId ?? p.bot?.id ?? '';
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-md border border-border/60 px-3 py-2 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-medium truncate">
                          {p.pageName || m.defaultPageName}
                        </span>
                        {p.webhookSubscribed === false && (
                          <span className="text-xs text-amber-600">
                            {m.webhookNotRegisteredInline}
                          </span>
                        )}
                        {p.webhookSubscribed && (
                          <span className="text-xs text-emerald-700">{m.webhookOkInline}</span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          · {p.aiEnabled ? m.aiOnInline : m.aiOffInline}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(bots.data?.length ?? 0) > 0 && (
                          <Select
                            value={currentBotId}
                            disabled={assignFbBot.isPending}
                            onValueChange={(nextBotId) => {
                              if (nextBotId && nextBotId !== currentBotId) {
                                assignFbBot.mutate({ id: p.id, botId: nextBotId });
                              }
                            }}
                          >
                            <SelectTrigger className="h-8 w-[190px] text-xs">
                              <SelectValue placeholder="Chọn chatbot" />
                            </SelectTrigger>
                            <SelectContent>
                              {(bots.data ?? []).map((b) => (
                                <SelectItem key={b.id} value={b.id}>
                                  {b.botName}
                                  {b.status !== 'ACTIVE' ? ' (nháp)' : ''}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => disconnectFb.mutate(p.id)}>
                          {fbAutoPost.disconnect}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {assignFbBot.isError && (
              <p className="text-sm text-red-700">
                {(assignFbBot.error as Error)?.message || 'Không thể đổi chatbot cho Fanpage.'}
              </p>
            )}

            {fbWebhook.data && showFbDiag && (
              <div className="rounded-md border border-border/60 p-3 space-y-2 text-xs text-muted-foreground">
                <ul className="space-y-1">
                  <li>
                    {d.tokenPage}:{' '}
                    {fbWebhook.data.tokenHealth === 'ok'
                      ? d.tokenValid
                      : fbWebhook.data.tokenHealth === 'expired'
                        ? d.tokenExpired
                        : fbWebhook.data.tokenHealth === 'decode_failed'
                          ? d.tokenDecodeFailed
                          : fbWebhook.data.tokenHealth === 'missing'
                            ? d.tokenMissing
                            : '—'}
                    {fbWebhook.data.tokenError ? ` (${fbWebhook.data.tokenError})` : ''}
                    {' · '}
                    {d.webhookVerify}:{' '}
                    {fbWebhook.data.verifyTokenConfigured ? d.configured : d.notConfigured}
                    {' · '}
                    {d.bot}: {fbWebhook.data.botActive ? d.botActive : d.botNotActive}
                    {' · '}
                    {d.ai}: {fbWebhook.data.aiEnabled ? d.aiOn : d.aiOff}
                  </li>
                  <li>
                    {d.subscribedApps}: {(fbWebhook.data.subscribedFields || []).join(', ') || '—'}
                    {' · '}
                    {fbWebhook.data.webhookSubscribed
                      ? d.webhookRegistered
                      : d.webhookNotRegistered}
                  </li>
                  <li>
                    {d.realtime}:{' '}
                    {fbWebhook.data.realtime?.connected
                      ? 'Redis OK'
                      : `Redis ${fbWebhook.data.realtime?.status || 'offline'}`}
                    {' · '}
                    {d.lastMessageReceived}:{' '}
                    {fbWebhook.data.lastWebhookAt
                      ? formatDateTime(fbWebhook.data.lastWebhookAt)
                      : d.neverReceived}
                    {' · '}
                    {d.lastError}:{' '}
                    {fbWebhook.data.lastErrorCode === 'MESSENGER_STANDARD_ACCESS'
                      ? d.standardAccessError
                      : fbWebhook.data.lastErrorCode === 'MISSING_SCOPE'
                        ? d.missingScopeError
                        : fbWebhook.data.lastErrorCode === 'TOKEN_EXPIRED'
                          ? 'TOKEN_EXPIRED'
                          : fbWebhook.data.lastErrorCode ||
                            fbWebhook.data.lastWebhookError ||
                            d.none}
                  </li>
                  <li className="break-all">
                    {d.callbackUrl}: {fbWebhook.data.webhookUrl || '—'}
                  </li>
                  <li>
                    {d.visitorAvatar}:{' '}
                    {fbWebhook.data.visitorAvatarAccess === 'ok'
                      ? d.avatarOk
                      : fbWebhook.data.visitorAvatarAccess === 'blocked'
                        ? d.avatarBlocked
                        : fbWebhook.data.visitorAvatarAccess === 'no_data'
                          ? d.avatarNoData
                          : d.avatarUnchecked}
                  </li>
                </ul>
                {(() => {
                  const visibleHints = (fbWebhook.data.hints ?? []).filter(
                    (h) =>
                      !((fbWebhook.data.connectedPageCount ?? 0) > 0 && h.includes('META_PAGE_ID')),
                  );
                  if (visibleHints.length === 0) return null;
                  return (
                    <ul className="text-xs text-amber-800 list-disc pl-4 space-y-0.5">
                      {visibleHints.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  );
                })()}
              </div>
            )}

            {canPastePageToken &&
              (showManualFbToken || (fbWebhook.data?.connectedPageCount ?? 0) === 0) && (
                <div className="grid gap-2 sm:grid-cols-4 pt-2 border-t border-border/60">
                  <Input
                    name="fb-page-id"
                    autoComplete="off"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    placeholder={m.form.pageIdPlaceholder}
                    value={fbForm.pageId}
                    onChange={(e) => setFbForm({ ...fbForm, pageId: e.target.value })}
                  />
                  <Input
                    name="fb-page-access-token"
                    type="password"
                    placeholder={m.form.pageTokenPlaceholder}
                    value={fbForm.pageAccessToken}
                    onChange={(e) => setFbForm({ ...fbForm, pageAccessToken: e.target.value })}
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                  />
                  <Input
                    name="fb-page-name"
                    autoComplete="off"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    placeholder={m.form.pageNamePlaceholder}
                    value={fbForm.pageName}
                    onChange={(e) => setFbForm({ ...fbForm, pageName: e.target.value })}
                  />
                  <Button
                    disabled={!botId || connectFb.isPending}
                    onClick={() =>
                      botId &&
                      connectFb.mutate(
                        {
                          botId,
                          pageName: fbForm.pageName || undefined,
                          pageId: fbForm.pageId || undefined,
                          pageAccessToken: fbForm.pageAccessToken || undefined,
                        },
                        {
                          onSuccess: () => {
                            setFbForm({ pageName: '', pageId: '', pageAccessToken: '' });
                            setShowManualFbToken(false);
                          },
                        },
                      )
                    }
                  >
                    {connectFb.isPending ? fbAutoPost.connecting : fbAutoPost.connectRenew}
                  </Button>
                </div>
              )}

            {connectFb.isError && (
              <p className="text-sm text-red-700">
                {(connectFb.error as Error)?.message || fbAutoPost.syncFailed}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(['WEBSITE_WIDGET', 'ZALO', 'FACEBOOK', 'TELEGRAM', 'API'] as const).map((type) => (
              <div key={type} className="rounded-lg border p-3 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {type === 'FACEBOOK' ? (
                      <Facebook className="h-4 w-4 shrink-0" />
                    ) : (
                      <Globe className="h-4 w-4 shrink-0" />
                    )}
                    <h3 className="font-medium text-sm">{CHANNEL_LABELS[type]}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {type === 'WEBSITE_WIDGET' && 'Widget chat trên website.'}
                    {type === 'ZALO' && 'Tin nhắn Zalo OA.'}
                    {type === 'FACEBOOK' && 'Tin nhắn Facebook Fanpage.'}
                    {type === 'TELEGRAM' && 'Tin nhắn qua Telegram.'}
                    {type === 'API' && 'Kết nối API ngoài.'}
                  </p>
                </div>
                {type !== 'WEBSITE_WIDGET' && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-fit"
                    onClick={() =>
                      createChannel.mutate({
                        name: CHANNEL_LABELS[type],
                        channelType: type,
                        botId: botId ?? undefined,
                      })
                    }
                  >
                    Thêm kênh
                  </Button>
                )}
              </div>
            ))}
          </div>

          {(channels.data?.length ?? 0) > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">
                  Kênh đã tạo ({channels.data?.length ?? 0})
                </h3>
                {(channels.data?.length ?? 0) > 3 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowCreatedChannels((v) => !v)}
                  >
                    {showCreatedChannels ? 'Thu gọn' : 'Xem tất cả'}
                  </Button>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(showCreatedChannels ? channels.data : channels.data?.slice(0, 3))?.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{ch.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {ch.bot?.botName ?? '—'} · {ch.status}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => deleteChannel.mutate(ch.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="embed" className="space-y-4">
          <ChatbotEmbedList
            bots={bots.data}
            facebookPages={facebook.data}
            isLoading={bots.isLoading}
            selectedBotId={botId}
            embedCode={embed.data?.embedCode}
            onSelectBot={setSelectedBotId}
            onDelete={(id) => {
              deleteBot.mutate(id, {
                onSuccess: () => {
                  if (selectedBotId === id) setSelectedBotId(null);
                  if (botForm?.id === id) setBotForm(null);
                },
              });
            }}
            onUpdateStatus={(id, status) => updateBot.mutate({ id, status })}
            statusChangingId={updateBot.isPending ? (updateBot.variables?.id ?? null) : null}
            onEdit={(bot) => {
              createBot.reset();
              updateBot.reset();
              setSelectedBotId(bot.id);
              setBotForm(bot);
              setActiveTab('bots');
            }}
          />
        </TabsContent>

        <TabsContent value="inbox" className="space-y-4">
          <ChatbotInboxFilters
            bots={bots.data || []}
            botId={selectedBotId}
            onBotIdChange={(id) => {
              setSelectedBotId(id);
              setInboxId(null);
            }}
            channel={inboxChannel}
            onChannelChange={(ch) => {
              setInboxChannel(ch);
              setInboxId(null);
            }}
            channelId={inboxChannelId}
            onChannelIdChange={(id) => {
              setInboxChannelId(id);
              setInboxId(null);
            }}
            fanpages={channelOptions.data?.fanpages}
            websites={channelOptions.data?.websites}
            oas={channelOptions.data?.oas}
            unreadByBot={unreadSummary.data?.unreadByBot}
          />
          {!selectedBotId ? (
            <EmptyState
              title="Chọn Project / Bot"
              description="Hộp thư được tách theo từng Project — chọn bot để xem hội thoại Messenger, Zalo OA và Website của Project đó."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div
                ref={inboxScrollRef}
                onScroll={onInboxScroll}
                className="space-y-2 max-h-[480px] overflow-y-auto"
              >
                {inbox.isLoading && <InboxListSkeleton />}
                {inbox.isError && <ErrorState onRetry={() => void inbox.refetch()} />}
                {!inbox.isLoading && !inbox.isError && inboxItems.length === 0 && (
                  <EmptyState
                    title="Chưa có hội thoại"
                    description="Khi khách nhắn qua Messenger, Zalo OA hoặc Website, tin sẽ hiện ở đây."
                  />
                )}
                {inboxItems.map((c) => {
                  const isZalo = c.channel === 'zalo';
                  const isFb = c.channel === 'facebook';
                  const displayName = isZalo
                    ? c.customer?.name &&
                      !/^Khách Zalo\b/i.test(c.customer.name) &&
                      !/^Khách Digi\b/i.test(c.customer.name) &&
                      !/^Zalo\s*[….]/i.test(c.customer.name)
                      ? c.customer.name
                      : c.visitorName &&
                          !/^Khách Zalo\b/i.test(c.visitorName) &&
                          !/^Khách Digi\b/i.test(c.visitorName) &&
                          !/^Zalo\s*[….]/i.test(c.visitorName)
                        ? c.visitorName
                        : `Khách Zalo • ${(c.customer?.zaloUid || c.externalUserId || '').slice(-6) || '????'}`
                    : c.customer?.name ||
                      c.visitorName ||
                      (c.customer?.psid || c.externalUserId
                        ? `PSID …${(c.customer?.psid || c.externalUserId || '').slice(-4)}`
                        : null) ||
                      c.visitorPhone ||
                      c.sessionId.slice(0, 8);
                  const channelLine = isZalo
                    ? `Zalo · ${c.zaloOa?.oaName || c.channelRef || 'OA'}`
                    : isFb
                      ? `${c.fanpage?.pageName || 'Messenger'}${c.fanpage?.pageId ? ` · ID ${c.fanpage.pageId}` : ''}`
                      : c.channel === 'website'
                        ? `Website · ${c.channelRef || 'widget'}`
                        : c.channel;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setInboxId(c.id)}
                      className={`w-full text-left rounded-lg border p-3 ${inboxId === c.id ? 'border-primary' : ''}`}
                    >
                      <div className="flex items-start gap-2">
                        <ChatbotVisitorAvatar
                          name={displayName}
                          src={c.customer?.avatarUrl || c.visitorAvatarUrl}
                          size={36}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium truncate">{displayName}</p>
                            {isZalo ? (
                              <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                                Zalo
                              </span>
                            ) : isFb ? (
                              <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-800">
                                Messenger
                              </span>
                            ) : c.channel === 'website' ? (
                              <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                                Website
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {channelLine}
                            {' · '}
                            {formatDateTime(c.updatedAt)}
                          </p>
                          <p className="text-sm line-clamp-1 mt-1">
                            {c.messages?.[0]?.senderType === 'BOT' ||
                            c.messages?.[0]?.role === 'assistant'
                              ? 'Bot: '
                              : ''}
                            {c.messages?.[0]?.message}
                          </p>
                        </div>
                        <ChatbotVisitorAvatar
                          name={
                            isZalo
                              ? c.zaloOa?.oaName || 'Zalo OA'
                              : c.fanpage?.pageName || m.defaultPageName
                          }
                          src={isZalo ? c.zaloOa?.avatarUrl : c.fanpage?.avatarUrl}
                          size={28}
                          title={
                            isZalo
                              ? c.zaloOa?.oaName || c.zaloOa?.accountRef || 'Zalo OA'
                              : c.fanpage?.pageName || c.fanpage?.pageId || m.defaultPageName
                          }
                        />
                      </div>
                    </button>
                  );
                })}
                {inbox.isFetchingNextPage && <InboxListSkeleton count={2} />}
              </div>
              <div className="rounded-lg border p-4 min-h-[320px] flex flex-col">
                {!inboxId && (
                  <p className="text-muted-foreground text-sm">Chọn hội thoại để xem chi tiết</p>
                )}
                {inboxId && conversation.isLoading && <ConversationDetailSkeleton />}
                {inboxId && conversation.isError && (
                  <ErrorState onRetry={() => void conversation.refetch()} />
                )}
                {inboxId && conversation.data && (
                  <div className="mb-3 space-y-2 border-b pb-2">
                    <div className="flex items-center gap-2">
                      <ChatbotVisitorAvatar
                        name={
                          conversation.data.customer?.name ||
                          conversation.data.visitorName ||
                          'Khách'
                        }
                        src={
                          conversation.data.customer?.avatarUrl ||
                          conversation.data.visitorAvatarUrl
                        }
                        size={32}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium truncate">
                            {conversation.data.customer?.name ||
                              conversation.data.visitorName ||
                              'Khách'}
                          </p>
                          {conversation.data.channel === 'zalo' ? (
                            <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                              Zalo
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {conversation.data.channel === 'zalo'
                            ? `UID ${(conversation.data.customer?.zaloUid || conversation.data.externalUserId || '').slice(0, 12)}…`
                            : conversation.data.customer?.psid
                              ? `PSID …${conversation.data.customer.psid.slice(-6)}`
                              : null}
                          {conversation.data.zaloOa?.oaName
                            ? ` · OA ${conversation.data.zaloOa.oaName}`
                            : ''}
                          {conversation.data.zaloOa?.accountRef
                            ? ` (${conversation.data.zaloOa.accountRef})`
                            : ''}
                          {conversation.data.fanpage?.pageName
                            ? m.pageNamePrefix(conversation.data.fanpage.pageName)
                            : ''}
                          {conversation.data.fanpage?.pageId
                            ? ` (${conversation.data.fanpage.pageId})`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {conversation.data.humanTakeover
                          ? 'AI đang tạm dừng (human takeover)'
                          : 'AI đang trả lời tự động'}
                      </span>
                      {conversation.data.humanTakeover ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={takeover.isPending}
                          onClick={() => takeover.mutate({ id: inboxId, resumeBot: true })}
                        >
                          Bật lại AI
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={takeover.isPending}
                          onClick={() => takeover.mutate({ id: inboxId, resumeBot: false })}
                        >
                          Nhân viên tiếp quản
                        </Button>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto max-h-[360px]">
                  {conversation.data?.messages?.map((msg) => {
                    const inbound = msg.direction === 'INBOUND' || msg.role === 'user';
                    const failed = msg.status === 'FAILED';
                    const outbound =
                      msg.direction === 'OUTBOUND' ||
                      msg.role === 'assistant' ||
                      msg.role === 'system';
                    const isZaloThread = conversation.data?.channel === 'zalo';
                    const label =
                      failed || msg.senderType === 'SYSTEM'
                        ? 'Hệ thống'
                        : msg.senderType === 'STAFF'
                          ? 'Nhân viên'
                          : msg.senderType === 'BOT' || msg.role === 'assistant'
                            ? isZaloThread
                              ? 'Bot / OA'
                              : m.botPageLabel
                            : msg.senderType === 'CUSTOMER' || msg.role === 'user'
                              ? 'Khách'
                              : msg.senderType || msg.role;
                    const statusLabel = failed
                      ? isZaloThread
                        ? 'Chưa gửi Zalo'
                        : 'Chưa gửi Messenger'
                      : msg.status === 'SENT'
                        ? isZaloThread
                          ? 'Đã gửi Zalo'
                          : 'Đã gửi Messenger'
                        : msg.status === 'DELIVERED'
                          ? 'Đã nhận'
                          : msg.status === 'SEEN'
                            ? 'Đã xem'
                            : msg.status;
                    return (
                      <div key={msg.id} className={`mb-2 text-sm ${inbound ? 'text-right' : ''}`}>
                        <p className="mb-0.5 text-[10px] text-muted-foreground">
                          {label}
                          {msg.direction ? ` · ${msg.direction}` : ''}
                        </p>
                        <span
                          className={`inline-block rounded-lg px-3 py-2 ${
                            failed
                              ? 'border border-destructive/40 bg-destructive/10 text-destructive'
                              : inbound
                                ? 'bg-primary text-primary-foreground'
                                : outbound
                                  ? 'bg-muted'
                                  : 'bg-muted'
                          }`}
                        >
                          {msg.message}
                        </span>
                        {msg.status ? (
                          <p
                            className={`mt-0.5 text-[10px] ${
                              failed ? 'font-medium text-destructive' : 'text-muted-foreground'
                            }`}
                          >
                            {statusLabel}
                            {msg.errorCode === 'MESSENGER_STANDARD_ACCESS'
                              ? ' · Chưa Advanced Access (chỉ Admin/Dev/Tester)'
                              : msg.errorCode === 'MISSING_SCOPE'
                                ? ' · Thiếu scope — reconnect OAuth'
                                : msg.errorCode === 'TOKEN_EXPIRED'
                                  ? ' · Token hết hạn'
                                  : msg.errorCode && failed
                                    ? ` · ${msg.errorCode}`
                                    : msg.errorCode && msg.status !== 'SENT'
                                      ? ` · ${msg.errorCode}`
                                      : ''}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                {inboxId && conversation.data ? (
                  <div className="mt-3 border-t pt-3 space-y-2">
                    <Textarea
                      rows={3}
                      placeholder="Nhập tin nhắn..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          const text = replyText.trim();
                          if (!text || !inboxId || inboxReply.isPending) return;
                          inboxReply.mutate(
                            { id: inboxId, text },
                            { onSuccess: () => setReplyText('') },
                          );
                        }
                      }}
                      disabled={inboxReply.isPending}
                    />
                    <div className="flex justify-between gap-2">
                      <p className="text-[11px] text-muted-foreground">
                        Enter gửi · Shift+Enter xuống dòng
                      </p>
                      <Button
                        size="sm"
                        disabled={!replyText.trim() || inboxReply.isPending}
                        onClick={() => {
                          const text = replyText.trim();
                          if (!text || !inboxId) return;
                          inboxReply.mutate(
                            { id: inboxId, text },
                            {
                              onSuccess: () => setReplyText(''),
                            },
                          );
                        }}
                      >
                        {inboxReply.isPending ? 'Đang gửi…' : 'Gửi'}
                      </Button>
                    </div>
                    {inboxReply.isError ? (
                      <p className="text-xs text-destructive">
                        {(inboxReply.error as Error)?.message || 'Gửi thất bại'}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="leads" className="space-y-2">
          {leads.data?.map((lead) => (
            <div key={lead.id} className="rounded-lg border p-3 flex justify-between gap-3">
              <div>
                <p className="font-medium">{lead.name || 'Khách ẩn danh'}</p>
                <p className="text-sm">{lead.phone}</p>
                <p className="text-sm text-muted-foreground">{lead.need}</p>
              </div>
              <div className="text-xs text-muted-foreground text-right">
                <p>{lead.bot?.botName}</p>
                <p>{formatDateTime(lead.createdAt)}</p>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="settings" className="max-w-2xl space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <h3 className="font-semibold">Trợ lý AI</h3>
            <p className="text-sm text-muted-foreground">
              Chatbot dùng AI để trả lời khách dựa trên kiến thức bạn đã nhập. Nếu AI chưa bật, hãy
              liên hệ hỗ trợ để kích hoạt.
            </p>
            {openAiStatus.data && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 font-medium ${
                    openAiStatus.data.configured && openAiStatus.data.ok
                      ? 'bg-emerald-100 text-emerald-700'
                      : openAiStatus.data.configured
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {openAiStatus.data.configured && openAiStatus.data.ok
                    ? 'AI đã sẵn sàng'
                    : openAiStatus.data.configured
                      ? 'AI đang kiểm tra'
                      : 'AI chưa được bật'}
                </span>
              </div>
            )}
            {openAiStatus.data?.error && (
              <p className="text-sm text-amber-700">
                Không kiểm tra được AI. Vui lòng thử lại hoặc liên hệ hỗ trợ.
              </p>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={openAiStatus.isFetching}
              onClick={() => setTestOpenAi(true)}
            >
              {openAiStatus.isFetching ? 'Đang kiểm tra…' : 'Kiểm tra AI'}
            </Button>
          </div>

          {settings.data && (
            <div className="rounded-lg border p-4 space-y-3">
              <div className="space-y-1">
                <Label>Chế độ AI</Label>
                <Input
                  value={settingsForm?.model ?? settings.data.model}
                  onChange={(e) => setSettingsForm({ ...settingsForm, model: e.target.value })}
                  placeholder="Mặc định hệ thống"
                />
                <p className="text-xs text-muted-foreground">
                  Để trống theo mặc định nếu không chắc — hỗ trợ sẽ cấu hình giúp bạn.
                </p>
              </div>
              <div className="space-y-1">
                <Label>Mức sáng tạo câu trả lời (0 = thận trọng, 1 = linh hoạt)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={1}
                  value={settingsForm?.temperature ?? settings.data.temperature}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, temperature: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Giới hạn số câu trả lời AI mỗi tháng</Label>
                <Input
                  type="number"
                  value={settingsForm?.monthlyLimit ?? settings.data.monthlyLimit}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, monthlyLimit: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Hướng dẫn thêm cho chatbot</Label>
                <Textarea
                  rows={4}
                  placeholder="Ví dụ: luôn nhắc khách đặt lịch, xưng hô anh/chị…"
                  value={settingsForm?.systemPrompt ?? settings.data.systemPrompt ?? ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, systemPrompt: e.target.value })
                  }
                />
              </div>
              <Button
                onClick={() =>
                  updateSettings.mutate(settingsForm ?? {}, {
                    onSuccess: () => setSettingsForm(null),
                  })
                }
              >
                Lưu cài đặt
              </Button>
              <p className="text-xs text-muted-foreground">
                Áp dụng cho mọi chatbot của doanh nghiệp. Nếu AI chưa bật, chatbot vẫn trả lời từ
                tab Kiến thức.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
