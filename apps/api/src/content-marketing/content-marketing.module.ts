import { Module } from '@nestjs/common';
import { ContentMarketingController } from './content-marketing.controller';
import { ContentMarketingService } from './content-marketing.service';
import { ContentIndustryService } from './content-industry.service';
import { OpinionVoiceProfileService } from './opinion-voice-profile.service';
import { TeleprompterSourceService } from './teleprompter-source.service';
import { ContentContextService } from './content-context.service';
import { ContentDemandService } from './content-demand.service';
import { ContentPublishTrackingService } from './content-publish-tracking.service';
import { AdUrlAnalyzeService } from './ad-url-analyze.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ContentAdsStudioModule } from './content-ads-studio/studio.module';
import { AutoPostModule } from '../auto-post/auto-post.module';
import { EmailMarketingModule } from '../email-marketing/email-marketing.module';

@Module({
  imports: [PrismaModule, ContentAdsStudioModule, AutoPostModule, EmailMarketingModule],
  controllers: [ContentMarketingController],
  providers: [
    ContentMarketingService,
    ContentIndustryService,
    OpinionVoiceProfileService,
    TeleprompterSourceService,
    ContentContextService,
    ContentDemandService,
    ContentPublishTrackingService,
    AdUrlAnalyzeService,
  ],
  exports: [
    ContentIndustryService,
    OpinionVoiceProfileService,
    TeleprompterSourceService,
    ContentContextService,
    ContentDemandService,
    ContentPublishTrackingService,
  ],
})
export class ContentMarketingModule {}
