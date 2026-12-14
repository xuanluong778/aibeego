import { ContentAiLlmService } from '../content-ai/content-ai-llm.service';
import { Module } from '@nestjs/common';
import { SeoSettingsController } from './seo-settings.controller';
import { SeoSettingsService } from './seo-settings.service';
import { WordpressPluginController } from './wordpress-plugin.controller';

@Module({
  controllers: [SeoSettingsController, WordpressPluginController],
  providers: [SeoSettingsService, ContentAiLlmService],
  exports: [SeoSettingsService],
})
export class SeoSettingsModule {}
