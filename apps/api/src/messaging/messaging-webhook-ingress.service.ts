import { createHash } from 'crypto';
import {
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { MessageChannel, MessagingProviderKind } from '@marketingspa/database';
import { verifyZaloWebhookSignature, sanitizeBullJobId } from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { QueueEnqueueService } from '../common/services/queue-enqueue.service';
import { MESSAGING_WEBHOOK_QUEUE } from '../queue/queue.constants';
import { ChannelConnectionsService } from './channel-connections.service';
import { MessagingProviderRegistry } from './providers/messaging-provider.registry';

export type MessagingWebhookJobData = {
  organizationId: string;
  channel: MessageChannel;
  providerKind: MessagingProviderKind;
  connectionId: string;
  accountRef: string;
  payload: unknown;
  receiptEventKey?: string;
};

@Injectable()
export class MessagingWebhookIngressService {
  private readonly logger = new Logger(MessagingWebhookIngressService.name);
  private chatbotQueue: Queue | null = null;
  private chatbotWorker: Worker | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly channelConnections: ChannelConnectionsService,
    private readonly providers: MessagingProviderRegistry,
    private readonly queueEnqueue: QueueEnqueueService,
    @Inject(MESSAGING_WEBHOOK_QUEUE) private readonly webhookQueue: Queue,
  ) {}

  /** Chatbot CSKH đăng ký để nhận chung payload Messenger (tránh miss khi Meta gọi URL messaging). */
  registerChatbotPageHandler(handler: (payload: unknown) => Promise<void>) {
    if (this.chatbotWorker) return;
    const options = {
      connection: this.webhookQueue.opts.connection,
      prefix: this.webhookQueue.opts.prefix,
    };
    const name = `${this.webhookQueue.name}-chatbot`;
    this.chatbotQueue = new Queue(name, options);
    this.chatbotQueue.on('error', () => this.logger.error('Chatbot webhook queue unavailable'));
    this.chatbotWorker = new Worker(name, async (job) => handler(job.data.payload), {
      ...options,
      concurrency: 4,
    });
    this.chatbotWorker.on('error', () => this.logger.error('Chatbot webhook queue unavailable'));
    this.chatbotWorker.on('failed', () =>
      this.logger.warn('Chatbot webhook job failed; inspect queue for recovery'),
    );
  }

  async onModuleDestroy() {
    await this.chatbotWorker?.close();
    await this.chatbotQueue?.close();
  }

  verifyMessengerChallenge(mode?: string, token?: string, challenge?: string): string {
    const expected = this.config.get<string>('CSKH_FB_WEBHOOK_VERIFY_TOKEN') ?? '';
    if (expected && mode === 'subscribe' && token === expected && challenge) {
      return challenge;
    }
    return 'Forbidden';
  }

  /**
   * Fail-closed: khi META_APP_SECRET đã cấu hình, bắt buộc X-Hub-Signature-256 hợp lệ.
   * Không log secret / raw signature đầy đủ.
   */
  assertMessengerSignature(rawBody: Buffer, signature?: string): void {
    const appSecret =
      this.config.get<string>('META_APP_SECRET') ??
      this.config.get<string>('FACEBOOK_APP_SECRET') ??
      '';
    if (!appSecret) {
      this.logger.error('META_APP_SECRET missing — rejecting Messenger webhook (fail-closed)');
      throw new UnauthorizedException('Meta webhook secret not configured');
    }

    const provider = this.providers.get(MessagingProviderKind.MESSENGER);
    if (
      !rawBody?.length ||
      !signature ||
      !provider.verifyWebhookSignature ||
      !provider.verifyWebhookSignature(rawBody, signature, appSecret)
    ) {
      this.logger.warn(
        `Messenger webhook signature rejected (sig=${signature ? 'present' : 'missing'})`,
      );
      throw new UnauthorizedException('Invalid Meta webhook signature');
    }
  }

  /** Trả response nhanh — xử lý nặng qua queue */
  async ingestMessenger(rawBody: Buffer, payload: unknown, signature?: string): Promise<void> {
    this.assertMessengerSignature(rawBody, signature);

    const body = payload as { entry?: Array<{ id?: string }> };
    const entries = Array.isArray(body.entry) ? body.entry : [];
    for (const entry of entries) {
      const pageId = typeof entry.id === 'string' ? entry.id.trim() : '';
      if (!pageId) continue;
      const connection = await this.channelConnections.findByAccountRef(
        MessageChannel.MESSENGER,
        pageId,
      );
      if (!connection || connection.isPaused) continue;
      await this.enqueueEvents(connection, [], { ...body, entry: [entry] });
    }
    // Preserve the separate CSKH mapping, including Pages not linked to campaigns.
    // Its heavy handler runs only from a persisted BullMQ job, never fire-and-forget in HTTP.
    if (entries.length) {
      const key = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
      const receipt = await this.queueEnqueue.add(
        this.chatbotQueue,
        'chatbot-webhook',
        { payload },
        {
          jobId: `chatbot-${key}`,
          attempts: 4,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 1000,
          removeOnFail: 5000,
        },
      );
      if (!receipt?.id) throw new ServiceUnavailableException('Chatbot webhook queue unavailable');
      if ((await receipt.getState()) === 'failed') await receipt.retry('failed');
    }
  }

  /**
   * Fail-closed Zalo OA webhook auth — thiếu secret/signature hoặc sai chữ ký → 401.
   * Verifies official mac=sha256(appId+body+timestamp+oaSecret) (+ legacy HMAC).
   * Không log secret.
   */
  async assertZaloSignature(rawBody: Buffer, payload: unknown, signature?: string): Promise<void> {
    const body = payload as { oa_id?: string; timestamp?: string | number };
    const oaId = typeof body.oa_id === 'string' ? body.oa_id.trim() : '';
    if (!oaId) {
      throw new UnauthorizedException('Zalo webhook missing oa_id');
    }
    if (!signature?.trim()) {
      throw new UnauthorizedException('Invalid Zalo webhook signature');
    }

    const connection = await this.channelConnections.findByAccountRef(MessageChannel.ZALO, oaId);
    if (!connection || connection.isPaused) {
      throw new UnauthorizedException('Zalo OA connection not found or paused');
    }

    const secret = await this.resolveZaloWebhookSecret(oaId, connection.encryptedCredentials);
    if (!secret) {
      this.logger.warn(`Zalo webhook rejected — missing webhookSecret oa=${oaId}`);
      throw new UnauthorizedException('Zalo webhook secret not configured');
    }

    const appId =
      (this.config.get<string>('ZALO_APP_ID') ?? '').trim() ||
      (this.config.get<string>('ZALO_OA_APP_ID') ?? '').trim();

    const ok = verifyZaloWebhookSignature({
      rawBody,
      signature,
      appId,
      timestamp: body.timestamp ?? '',
      oaSecretKey: secret,
      allowLegacyHmac: true,
    });
    if (!ok) {
      this.logger.warn(`Zalo webhook signature rejected oa=${oaId}`);
      throw new UnauthorizedException('Invalid Zalo webhook signature');
    }
  }

  /** Prefer connection secret; fall back to sibling rows / env (never logged). */
  private async resolveZaloWebhookSecret(
    oaId: string,
    encryptedCredentials: string | null,
  ): Promise<string> {
    const fromConn = this.channelConnections.decryptCredentials(encryptedCredentials);
    const direct = (fromConn.webhookSecret || fromConn.oaSecretKey || '').trim();
    if (direct) return direct;

    const siblings = await this.prisma.messagingChannelConnection.findMany({
      where: { channel: MessageChannel.ZALO, accountRef: oaId },
      select: { encryptedCredentials: true },
      take: 10,
    });
    for (const row of siblings) {
      const c = this.channelConnections.decryptCredentials(row.encryptedCredentials);
      const s = (c.webhookSecret || c.oaSecretKey || '').trim();
      if (s) return s;
    }

    return (
      (this.config.get<string>('ZALO_OA_WEBHOOK_SECRET') ?? '').trim() ||
      (this.config.get<string>('ZALO_WEBHOOK_SECRET') ?? '').trim()
    );
  }

  async ingestZalo(rawBody: Buffer, payload: unknown, signature?: string): Promise<void> {
    await this.assertZaloSignature(rawBody, payload, signature);

    const body = payload as { oa_id?: string };
    const oaId = String(body.oa_id || '').trim();
    const connection = await this.channelConnections.findByAccountRef(MessageChannel.ZALO, oaId);
    if (!connection || connection.isPaused) return;

    const provider = this.providers.get(MessagingProviderKind.ZALO_OA);
    const events = provider.normalizeWebhook(payload, oaId);
    await this.enqueueEvents(connection, events, payload);
  }

  private async enqueueEvents(
    connection: {
      id: string;
      organizationId: string;
      channel: MessageChannel;
      providerKind: MessagingProviderKind;
      accountRef: string;
    },
    events: Array<{ rawEventKey: string }>,
    payload: unknown,
  ) {
    if (!events.length) {
      events = [{ rawEventKey: this.fallbackEventKey(connection, payload) }];
    }

    for (const event of events) {
      const eventKey = event.rawEventKey;
      try {
        await this.prisma.messagingWebhookEvent.create({
          data: {
            organizationId: connection.organizationId,
            channel: connection.channel,
            eventKey,
          },
        });
      } catch (err) {
        // A pending DB receipt can precede a failed queue write. Retrying must
        // still enqueue with the same stable job ID, rather than dropping it.
        if ((err as { code?: string }).code !== 'P2002') throw err;
      }

      const jobData: MessagingWebhookJobData = {
        organizationId: connection.organizationId,
        channel: connection.channel,
        providerKind: connection.providerKind,
        connectionId: connection.id,
        accountRef: connection.accountRef,
        payload,
        receiptEventKey: eventKey,
      };

      const receipt = await this.queueEnqueue.add(this.webhookQueue, 'process-webhook', jobData, {
        jobId: sanitizeBullJobId(`${connection.channel}:${eventKey}`),
        removeOnComplete: 1000,
        removeOnFail: 5000,
      });
      if (!receipt?.id)
        throw new ServiceUnavailableException('Messaging webhook queue unavailable');
      // A retained failed job otherwise makes add(jobId) look accepted forever.
      // Per-event DB transactions/deduplication make an ingress retry safe here.
      if ((await receipt.getState()) === 'failed') await receipt.retry('failed');
    }
  }

  private fallbackEventKey(
    connection: { organizationId: string; channel: MessageChannel; accountRef: string },
    payload: unknown,
  ) {
    const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 32);
    return `${connection.organizationId}:${connection.channel}:${connection.accountRef}:${hash}`;
  }
}
