import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join, resolve } from 'node:path';
import { creditCallContext } from '@marketingspa/database';
import { transcriptionCreditAmount } from '@marketingspa/shared';
import { OpenAiService } from '../../openai/openai.service';
import { CreditService } from '../../credit/credit.service';
import { RateLimitService } from '../../common/services/rate-limit.service';
import { REDIS_CLIENT } from '../../redis/redis.constants';
import { ContentAdsStudioService, STUDIO_DEPS, type StudioDependencies } from './studio.service';
import { ContentAdsStudioController } from './studio.controller';
@Module({
  controllers: [ContentAdsStudioController],
  providers: [
    {
      provide: STUDIO_DEPS,
      inject: [REDIS_CLIENT, ConfigService, OpenAiService, CreditService, RateLimitService],
      useFactory: (
        redis: any,
        config: ConfigService,
        ai: OpenAiService,
        credit: CreditService,
        rate: RateLimitService,
      ): StudioDependencies => ({
        redis,
        ai,
        redisUrl: config.get<string>('REDIS_URL', 'redis://localhost:6379'),
        prefix: config.get<string>('QUEUE_PREFIX', 'marketingspa'),
        storage: resolve(
          config.get<string>('CONTENT_ADS_STUDIO_STORAGE_DIR') ||
            join(process.cwd(), 'uploads-private', 'content-ads-studio'),
        ),
        rateLimit: async (key, max, window, message) =>
          await rate.assertWithinLimit(key, max, window, message),
        audioRate: () => credit.getFeatureCost('video.transcribe'),
        runMedia: (user, reference, fn) =>
          creditCallContext.run(
            {
              organizationId: user.organizationId,
              featureCode: 'content_ai.suggest',
              referenceId: `studio:${reference}`,
              contentEditorFree: true,
            },
            fn,
          ),
        transcribe: async (user, id, buffer, start, end) => {
          if (!ai.isConfigured()) throw new Error('Chưa cấu hình phiên âm.');
          const amount = transcriptionCreditAmount(
            await credit.getFeatureCost('video.transcribe'),
            end - start,
          );
          return credit.runPaidFeature({
            entitlementFeature: 'content_ads_check',
            organizationId: user.organizationId,
            featureCode: 'video.transcribe',
            amount,
            referenceId: `content-ads-audio:${id}:${start}`,
            metadata: { durationSeconds: end - start, studio: true },
            fn: async (paid) => {
              paid.markProviderStarted();
              return (
                await ai.transcribeAudio({
                  buffer,
                  filename: 'studio-audio.mp3',
                  mimeType: 'audio/mpeg',
                  language: 'vi',
                })
              ).text;
            },
          });
        },
      }),
    },
    ContentAdsStudioService,
  ],
})
export class ContentAdsStudioModule {}
