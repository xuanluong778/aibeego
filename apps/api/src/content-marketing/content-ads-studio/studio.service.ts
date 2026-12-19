import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
  type OnModuleDestroy,
} from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { Queue, Worker } from 'bullmq';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { assertUploadFile } from '../../common/uploads/upload-policy';
import { fetchPublicHtmlSafe } from '../facebook-policy/facebook-policy-ssrf-fetch';
import { normalizeStudioInput } from './studio.contract';
import { reviewStudioText, type StudioTextAi } from './studio.text';
import { analyzeStudioImage, imageHash, type StudioVisionAi } from './studio.image';
import { analyzeStudioVideo } from './studio.video';
import { aggregateStudioCheck, studioHandoffDecision, studioInputHash } from './studio.results';
import { StudioRepository, type StudioKv } from './studio.repository';
import {
  STUDIO_LIMITS,
  type StudioAsset,
  type StudioCheck,
  type StudioInput,
} from './studio.types';
import { optimizeStudioContent, type StudioOptimizeOptions } from './studio.optimize';
import { createStudioCreative } from './studio.creative';
import { studioOfferFindings } from './studio.offer';
import { STUDIO_POLICY_VERSION } from './studio.policy';
import { sanitizeStudioFilename } from './studio.filename';

export const STUDIO_DEPS = 'CONTENT_ADS_STUDIO_DEPENDENCIES';
export type StudioDependencies = {
  redis: StudioKv;
  redisUrl: string;
  prefix: string;
  storage: string;
  ai: StudioTextAi & StudioVisionAi;
  runMedia: <T>(
    user: Pick<AuthUser, 'id' | 'organizationId'>,
    reference: string,
    fn: () => Promise<T>,
  ) => Promise<T>;
  transcribe: (
    user: Pick<AuthUser, 'id' | 'organizationId'>,
    id: string,
    data: Buffer,
    start: number,
    end: number,
  ) => Promise<string>;
  audioRate: () => Promise<number>;
  rateLimit: (key: string, max: number, windowMs: number, message: string) => Promise<void>;
};
type MediaTask = { id: string; organizationId: string; userId: string; audioConsent: boolean };
@Injectable()
export class ContentAdsStudioService implements OnModuleInit, OnModuleDestroy {
  private readonly repository: StudioRepository;
  private queue?: Queue;
  private worker?: Worker;
  private sweep?: ReturnType<typeof setInterval>;
  private mediaReady = false;
  constructor(@Inject(STUDIO_DEPS) private readonly deps: StudioDependencies) {
    this.repository = new StudioRepository(deps.redis);
  }
  async onModuleInit() {
    try {
      await fs.mkdir(this.deps.storage, { recursive: true, mode: 0o700 });
      const options = {
        connection: { url: this.deps.redisUrl, maxRetriesPerRequest: null },
        prefix: this.deps.prefix,
      };
      this.queue = new Queue('content-ads-studio-media-v1', {
        ...options,
        defaultJobOptions: {
          attempts: 1,
          removeOnComplete: { age: STUDIO_LIMITS.retentionSeconds, count: 1000 },
          removeOnFail: { age: STUDIO_LIMITS.retentionSeconds, count: 1000 },
        },
      });
      this.queue.on('error', () => {
        this.mediaReady = false;
        console.warn('[content-ads-studio] Media queue unavailable');
      });
      this.worker = new Worker(
        'content-ads-studio-media-v1',
        (job) => this.processMedia(job.data),
        {
          ...options,
          concurrency: STUDIO_LIMITS.concurrentMedia,
        },
      );
      this.worker.on('error', () => console.warn('[content-ads-studio] Media worker unavailable'));
      // Readiness runs in the background: failure of this optional feature must not block API startup.
      void Promise.all([this.queue.waitUntilReady(), this.worker.waitUntilReady()])
        .then(() => {
          this.mediaReady = true;
        })
        .catch(() => {
          this.mediaReady = false;
        });
      this.sweep = setInterval(
        () =>
          void this.cleanupFiles().catch(() =>
            console.warn('[content-ads-studio] File cleanup pending'),
          ),
        3600000,
      );
      this.sweep.unref();
      await this.cleanupFiles();
    } catch {
      this.mediaReady = false;
      console.warn(
        '[content-ads-studio] Media feature unavailable; other API modules remain active',
      );
    }
  }
  async onModuleDestroy() {
    if (this.sweep) clearInterval(this.sweep);
    await this.worker?.close();
    await this.queue?.close();
  }
  private async cleanupFiles() {
    const now = Date.now();
    for (const name of await fs.readdir(this.deps.storage).catch(() => [] as string[])) {
      if (!/^[a-f0-9-]{36}\.bin$/.test(name)) continue;
      const file = join(this.deps.storage, name),
        stat = await fs.stat(file).catch(() => null);
      if (stat && now - stat.mtimeMs > STUDIO_LIMITS.retentionSeconds * 1000) await fs.unlink(file);
    }
  }
  private async guarded<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof BadRequestException || e instanceof NotFoundException) throw e;
      throw new BadRequestException(
        e instanceof Error ? e.message : 'Không xử lý được yêu cầu Content Ads.',
      );
    }
  }
  async capabilities() {
    return {
      aiConfigured: this.deps.ai.isConfigured(),
      mediaReady: this.mediaReady,
      limits: STUDIO_LIMITS,
      audioCreditPerMinute: await this.deps.audioRate(),
      policyVersion: STUDIO_POLICY_VERSION,
      retentionHours: 24,
    };
  }
  async upload(
    user: AuthUser,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    audioConsent = false,
  ) {
    return this.guarded(async () => {
      if (!file?.buffer?.length) throw new Error('Chọn ảnh hoặc video cần kiểm tra.');
      assertUploadFile('media', file);
      if (file.size > STUDIO_LIMITS.fileBytes) throw new Error('Tệp vượt 25 MB.');
      await this.deps.rateLimit(
        `content-ads-studio:${user.organizationId}:${user.id}`,
        20,
        3600000,
        'Đã đạt giới hạn 20 tệp/giờ; thử lại sau.',
      );
      if (!this.queue || !this.mediaReady) throw new Error('Hàng đợi media chưa sẵn sàng.');
      const id = randomUUID(),
        now = new Date(),
        kind = file.mimetype.startsWith('video/') ? 'video' : 'image';
      const hash = imageHash(file.buffer),
        cacheOwner = createHash('sha256')
          .update(user.organizationId + '\0' + user.id)
          .digest('hex');
      const cacheKey = `content-ads-studio:asset-cache:${cacheOwner}:${STUDIO_POLICY_VERSION}:${hash}:${audioConsent}`;
      const cached = await this.deps.redis.get(cacheKey);
      if (cached) {
        try {
          const result = await this.repository.get<StudioAsset>(
            user.organizationId,
            user.id,
            'asset',
            cached,
          );
          if (result.state === 'complete') return result;
        } catch {
          // An expired/missing cached asset falls through to normal processing.
        }
      }
      const asset: StudioAsset = {
        id,
        organizationId: user.organizationId,
        userId: user.id,
        hash,
        filename: sanitizeStudioFilename(file.originalname),
        mime: file.mimetype,
        kind,
        state: 'queued',
        progress: 0,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + STUDIO_LIMITS.retentionSeconds * 1000).toISOString(),
        ocrText: '',
        transcript: '',
        visualCoverage: 'unavailable',
        audioCoverage: kind === 'video' ? 'unavailable' : 'not_provided',
        findings: [],
        warnings: [],
      };
      const path = join(this.deps.storage, id + '.bin');
      await fs.writeFile(path, file.buffer, { flag: 'wx', mode: 0o600 });
      try {
        await this.repository.save('asset', asset);
        await this.queue.add(
          'analyze',
          { id, organizationId: user.organizationId, userId: user.id, audioConsent },
          { jobId: id },
        );
        await this.deps.redis.set(cacheKey, id, 'EX', STUDIO_LIMITS.retentionSeconds);
      } catch (e) {
        await fs.unlink(path).catch(() => {});
        throw e;
      }
      return asset;
    });
  }
  async asset(user: AuthUser, id: string) {
    return this.guarded(() =>
      this.repository.get<StudioAsset>(user.organizationId, user.id, 'asset', id),
    );
  }
  private async processMedia(task: MediaTask) {
    const user = { id: task.userId, organizationId: task.organizationId };
    let asset = await this.repository.get<StudioAsset>(
      user.organizationId,
      user.id,
      'asset',
      task.id,
    );
    const file = join(this.deps.storage, asset.id + '.bin'),
      work = join(this.deps.storage, asset.id + '-work');
    try {
      asset = { ...asset, state: 'processing', progress: 5 };
      await this.repository.save('asset', asset);
      await fs.mkdir(work, { recursive: true, mode: 0o700 });
      asset = await this.deps.runMedia(user, asset.id, async () =>
        asset.kind === 'image'
          ? analyzeStudioImage(asset, await fs.readFile(file), this.deps.ai)
          : analyzeStudioVideo(asset, file, work, {
              ai: this.deps.ai,
              transcribe: task.audioConsent
                ? (bytes, start, end) => this.deps.transcribe(user, asset.id, bytes, start, end)
                : undefined,
              progress: async (value) => {
                await this.repository.save('asset', {
                  ...asset,
                  progress: value,
                  state: 'processing',
                });
              },
            }),
      );
    } catch {
      asset = {
        ...asset,
        state: 'failed',
        progress: 100,
        warnings: [...asset.warnings, 'Chưa xử lý được media; hãy kiểm tra cấu hình hoặc tải lại.'],
      };
    } finally {
      await fs.rm(work, { recursive: true, force: true });
      await fs.unlink(file).catch(() => {});
    }
    await this.repository.save('asset', asset);
    return { id: asset.id, state: asset.state };
  }
  private async prepare(user: AuthUser, raw: unknown) {
    const input = normalizeStudioInput(raw),
      assets = await Promise.all(
        input.assetIds.map((id) =>
          this.repository.get<StudioAsset>(user.organizationId, user.id, 'asset', id),
        ),
      );
    if (input.landingUrl) {
      try {
        const fetched = await fetchPublicHtmlSafe(input.landingUrl, {
          timeoutMs: 10000,
          maxBytes: 500000,
          maxRedirects: 3,
        });
        input.landingText = fetched.text.slice(0, 30000);
        input.landingState = fetched.text.length > 30000 ? 'partial' : 'complete';
      } catch {
        input.landingState = 'unavailable';
      }
    }
    return { input, assets };
  }
  async check(user: AuthUser, raw: unknown) {
    return this.guarded(async () => {
      await this.deps.rateLimit(
        `content-ads-studio:check:${user.organizationId}:${user.id}`,
        30,
        3600000,
        'Đã đạt giới hạn kiểm tra; thử lại sau.',
      );
      const { input, assets } = await this.prepare(user, raw);
      const extra = assets.flatMap((a) => [
        ...(a.kind === 'video'
          ? a.ocrText
              .split('\n')
              .filter(Boolean)
              .map((line) => {
                const m = line.match(/^\[([\d.]+)s\]\s*(.*)$/),
                  start = m ? Number(m[1]) : undefined;
                return {
                  field: 'image' as const,
                  text: m ? m[2] || '' : line,
                  assetId: a.id,
                  startSec: start,
                  endSec:
                    start === undefined
                      ? undefined
                      : Math.min(a.durationSec || start + 1, start + 1),
                };
              })
          : a.ocrText
            ? [{ field: 'image' as const, text: a.ocrText, assetId: a.id }]
            : []),
        ...a.transcript
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            const m = line.match(/^\[([\d.]+)-([\d.]+)s\]\s*(.*)$/);
            return {
              field: 'transcript' as const,
              text: m ? m[3] || '' : line,
              assetId: a.id,
              startSec: m ? Number(m[1]) : undefined,
              endSec: m ? Number(m[2]) : undefined,
            };
          }),
      ]);
      const review = await reviewStudioText(input, this.deps.ai, extra);
      const result = aggregateStudioCheck({
        input,
        assets,
        findings: [...review.findings, ...studioOfferFindings(input)],
        aiState: review.aiState,
        warnings: review.warnings,
        organizationId: user.organizationId,
        userId: user.id,
      });
      await this.repository.save('check', result);
      return result;
    });
  }
  async getCheck(user: AuthUser, id: string) {
    return this.guarded(() =>
      this.repository.get<StudioCheck>(user.organizationId, user.id, 'check', id),
    );
  }
  async optimize(user: AuthUser, raw: unknown, options: StudioOptimizeOptions, checkId?: string) {
    return this.guarded(async () => {
      const input = normalizeStudioInput(raw),
        assets = await Promise.all(
          input.assetIds.map((id) =>
            this.repository.get<StudioAsset>(user.organizationId, user.id, 'asset', id),
          ),
        );
      let findings = assets.flatMap((a) => a.findings);
      if (checkId) {
        const previous = await this.repository.get<StudioCheck>(
          user.organizationId,
          user.id,
          'check',
          checkId,
        );
        if (previous.inputHash !== studioInputHash((await this.prepare(user, raw)).input, assets))
          throw new Error('Nội dung đã đổi sau lần kiểm tra; hãy kiểm tra lại.');
        findings = [...findings, ...previous.findings];
      }
      return optimizeStudioContent(input, options, this.deps.ai, findings);
    });
  }
  async creative(user: AuthUser, raw: unknown) {
    return this.guarded(async () => {
      await this.deps.rateLimit(
        `content-ads-studio:creative:${user.organizationId}:${user.id}`,
        30,
        3600000,
        'Đã đạt giới hạn gợi ý; thử lại sau.',
      );
      return createStudioCreative(normalizeStudioInput(raw), this.deps.ai);
    });
  }
  async handoff(
    user: AuthUser,
    checkId: string,
    raw: unknown,
    target: 'ads' | 'auto_post',
    confirmed = false,
  ) {
    return this.guarded(async () => {
      const check = await this.repository.get<StudioCheck>(
          user.organizationId,
          user.id,
          'check',
          checkId,
        ),
        { input, assets } = await this.prepare(user, raw);
      const decision = studioHandoffDecision(check, input, assets, target, confirmed);
      if (!decision.ok) throw new Error(decision.reason);
      const version = {
        id: randomUUID(),
        organizationId: user.organizationId,
        userId: user.id,
        createdAt: new Date().toISOString(),
        expiresAt: check.expiresAt,
        input,
        checkId: check.id,
        target,
        metrics: null,
      };
      await this.repository.save('version', version);
      return {
        draftId: version.id,
        target,
        input,
        checkId: check.id,
        checkedAt: check.checkedAt,
        policyVersion: check.policyVersion,
        message: decision.reason,
        mediaNote: assets.length
          ? 'Bản nháp chứa ID tệp kiểm tra; cần chọn tệp đăng trong công cụ đích.'
          : '',
      };
    });
  }
  async saveVersion(user: AuthUser, raw: unknown) {
    return this.guarded(async () => {
      const input = normalizeStudioInput(raw),
        now = new Date();
      const version = {
        id: randomUUID(),
        organizationId: user.organizationId,
        userId: user.id,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + STUDIO_LIMITS.retentionSeconds * 1000).toISOString(),
        input,
        metrics: null,
      };
      await this.repository.save('version', version);
      return version;
    });
  }
  async getVersion(user: AuthUser, id: string) {
    return this.guarded(() =>
      this.repository.get<{
        organizationId: string;
        userId: string;
        expiresAt: string;
        input: StudioInput;
        checkId?: string;
      }>(user.organizationId, user.id, 'version', id),
    );
  }
}
