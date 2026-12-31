import { AccountResourceModule } from './common/account-resource.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { resolveEnvFilePaths } from './config/env-paths';
import { CommonModule } from './common/common.module';
import { StorageModule } from './common/storage/storage.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { QueueModule } from './queue/queue.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { EmployeesModule } from './employees/employees.module';
import { HrmModule } from './hrm/hrm.module';
import { WorkManagementModule } from './work-management/work-management.module';
import { CustomersModule } from './customers/customers.module';
import { LeadsModule } from './leads/leads.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { FinanceModule } from './finance/finance.module';
import { MarketingModule } from './marketing/marketing.module';
import { AutomationModule } from './automation/automation.module';
import { AuditModule } from './audit/audit.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { BusinessGoalsModule } from './business-goals/business-goals.module';
import { ChatbotCskhModule } from './chatbot-cskh/chatbot-cskh.module';
import { OpenAiModule } from './openai/openai.module';
import { AdPerformanceModule } from './ad-performance/ad-performance.module';
import { ContentMarketingModule } from './content-marketing/content-marketing.module';
import { AiAdsManagerModule } from './ai-ads-manager/ai-ads-manager.module';
import { AdsMcpModule } from './ads-mcp/ads-mcp.module';
import { AdsActionsModule } from './ads-actions/ads-actions.module';
import { AutoPostModule } from './auto-post/auto-post.module';
import { MetaFanpageModule } from './meta-fanpage/meta-fanpage.module';
import { RagKbModule } from './rag-kb/rag-kb.module';
import { AttributionModule } from './attribution/attribution.module';
import { CrmModule } from './crm/crm.module';
import { MessagingIdentityModule } from './messaging-identity/messaging-identity.module';
import { MessagingModule } from './messaging/messaging.module';
import { MessagingCampaignModule } from './messaging-campaign/messaging-campaign.module';
import { BillingModule } from './billing/billing.module';
import { CreditModule } from './credit/credit.module';
import { PlatformAdminModule } from './platform-admin/platform-admin.module';
import { AffiliateModule } from './affiliate/affiliate.module';
import { VideoTranscriptionModule } from './video-transcription/video-transcription.module';
import { SeoSettingsModule } from './seo-settings/seo-settings.module';
import { ContentAiModule } from './content-ai/content-ai.module';
import { MarketingAutopilotModule } from './marketing-autopilot/marketing-autopilot.module';
import { FunnelBuilderModule } from './funnel-builder/funnel-builder.module';
import { LandingPagesModule } from './landing-pages/landing-pages.module';
import { EmailMarketingModule } from './email-marketing/email-marketing.module';
import { ZaloMarketingModule } from './zalo-marketing/zalo-marketing.module';
import { ZaloModule } from './zalo/zalo.module';
import { SalesModule } from './sales/sales.module';
import { AssistantModule } from './assistant/assistant.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
    }),
    CommonModule,
    StorageModule,
    OpenAiModule,
    AuditModule,
    PrismaModule,
    RedisModule,
    QueueModule,
    HealthModule,
    AuthModule,
    AccountResourceModule,
    EventsModule,
    OrganizationsModule,
    EmployeesModule,
    HrmModule,
    WorkManagementModule,
    CustomersModule,
    LeadsModule,
    AppointmentsModule,
    FinanceModule,
    MarketingModule,
    AutomationModule,
    IntegrationsModule,
    BusinessGoalsModule,
    ChatbotCskhModule,
    AdPerformanceModule,
    AdsMcpModule,
    AdsActionsModule,
    ContentMarketingModule,
    AiAdsManagerModule,
    AutoPostModule,
    MetaFanpageModule,
    RagKbModule,
    AttributionModule,
    CrmModule,
    FunnelBuilderModule,
    LandingPagesModule,
    MessagingIdentityModule,
    MessagingModule,
    MessagingCampaignModule,
    EmailMarketingModule,
    ZaloMarketingModule,
    ZaloModule,
    SalesModule,
    AssistantModule,
    MarketingAutopilotModule,
    CreditModule,
    BillingModule,
    PlatformAdminModule,
    AffiliateModule,
    VideoTranscriptionModule,
    SeoSettingsModule,
    ContentAiModule,
  ],
})
export class AppModule {}
