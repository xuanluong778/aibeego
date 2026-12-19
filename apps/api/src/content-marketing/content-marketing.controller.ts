import { AccountResource } from '../common/decorators/account-resource.decorator';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { createUploadMulterOptions } from '../common/uploads/upload-policy';
import { ContentMarketingService } from './content-marketing.service';
import { ContentIndustryService } from './content-industry.service';
import { OpinionVoiceProfileService } from './opinion-voice-profile.service';
import { TeleprompterSourceService } from './teleprompter-source.service';
import { ContentContextService } from './content-context.service';
import { ContentDemandService } from './content-demand.service';
import { ContentPublishTrackingService } from './content-publish-tracking.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { PlatformAdminGuard } from '../common/guards/platform-admin.guard';
import {
  AnalyzeOpinionStoryDto,
  AnalyzeVideoDto,
  CheckPolicyDto,
  GenerateAdvancedArticleDto,
  GenerateAdvancedTitlesDto,
  GenerateContentDto,
  OptimizeAdvancedCtaDto,
  OpinionAnalyzeDto,
  OpinionGenerateDto,
  OpinionRewriteDto,
  OpinionScoreNaturalnessDto,
  OpinionSuggestFieldDto,
  UpsertOpinionVoiceProfileDto,
  UpsertTeleprompterSourceDto,
  TeleprompterScriptRewriteDto,
  RewriteAdvancedArticleDto,
  RewriteContentDto,
  ScoreContentDto,
  SuggestAdCtaDto,
  SuggestAdInsightsDto,
  SuggestAdvancedFieldDto,
  SuggestPersonalIdeasDto,
  SuggestPersonalTitlesDto,
  IndustrySuggestionsDto,
  StartAdUrlAnalyzeDto,
  UpsertContentResourceContextDto,
  LinkCampaignAssetsDto,
  SuggestDemandContentDto,
  GenerateDemandDraftDto,
  LinkPublishTrackingDto,
  ExecuteLinkedPublishDto,
  RecordPublicationReceiptDto,
} from './dto/content-marketing.dto';
import {
  FacebookPolicyAnalyzeMediaDto,
  FacebookPolicyCheckDto,
  FacebookPolicyImportUrlDto,
  FacebookPolicyRewriteDto,
} from './dto/facebook-policy.dto';
import {
  CreateContentIndustryDto,
  ListIndustriesQueryDto,
  UpdateContentIndustryDto,
  UpsertIndustryPreferenceDto,
} from './dto/content-industry.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { AdUrlAnalyzeService } from './ad-url-analyze.service';

@Controller('content-marketing')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ContentMarketingController {
  constructor(
    private readonly service: ContentMarketingService,
    private readonly industries: ContentIndustryService,
    private readonly voiceProfiles: OpinionVoiceProfileService,
    private readonly teleprompterSources: TeleprompterSourceService,
    private readonly adUrlAnalyze: AdUrlAnalyzeService,
    private readonly contentContext: ContentContextService,
    private readonly contentDemand: ContentDemandService,
    private readonly publishTracking: ContentPublishTrackingService,
  ) {}

  @Get('status')
  status() {
    return this.service.status();
  }

  @Get('industries')
  listIndustries(@Query() query: ListIndustriesQueryDto) {
    return this.industries.listPublic(query.q);
  }

  @Post('industry-suggestions')
  industrySuggestions(@Body() dto: IndustrySuggestionsDto) {
    return this.service.industrySuggestions(dto);
  }

  @Get('industry-preference')
  getIndustryPreference(@CurrentUser() user: AuthUser) {
    return this.industries.getPreference(user);
  }

  @Put('industry-preference')
  upsertIndustryPreference(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertIndustryPreferenceDto,
  ) {
    return this.industries.upsertPreference(user, dto);
  }

  @Get('admin/industries')
  @UseGuards(PlatformAdminGuard)
  adminListIndustries() {
    return this.industries.adminList();
  }

  @Post('admin/industries')
  @UseGuards(PlatformAdminGuard)
  adminCreateIndustry(@Body() dto: CreateContentIndustryDto) {
    return this.industries.adminCreate(dto);
  }

  @Patch('admin/industries/:id')
  @UseGuards(PlatformAdminGuard)
  adminUpdateIndustry(@Param('id') id: string, @Body() dto: UpdateContentIndustryDto) {
    return this.industries.adminUpdate(id, dto);
  }

  @Post('admin/industries/:id/hide')
  @UseGuards(PlatformAdminGuard)
  adminHideIndustry(@Param('id') id: string) {
    return this.industries.adminHide(id);
  }

  @AccountResource('content-marketing.generate-advanced')
  @Post('generate-advanced')
  generateAdvanced(@CurrentUser() user: AuthUser, @Body() dto: GenerateAdvancedArticleDto) {
    return this.service.generateAdvanced(dto, user.organizationId);
  }

  @AccountResource('content-marketing.advanced.rewrite')
  @Post('advanced/rewrite')
  rewriteAdvanced(@CurrentUser() user: AuthUser, @Body() dto: RewriteAdvancedArticleDto) {
    return this.service.rewriteAdvanced(dto, user.organizationId);
  }

  @AccountResource('content-marketing.advanced.optimize-cta')
  @Post('advanced/optimize-cta')
  optimizeAdvancedCta(@Body() dto: OptimizeAdvancedCtaDto) {
    return this.service.optimizeAdvancedCta(dto);
  }

  @AccountResource('content-marketing.advanced.titles')
  @Post('advanced/titles')
  generateAdvancedTitles(@Body() dto: GenerateAdvancedTitlesDto) {
    return this.service.generateAdvancedTitles(dto);
  }

  @AccountResource('content-marketing.advanced.suggest-field')
  @Post('advanced/suggest-field')
  suggestAdvancedField(@Body() dto: SuggestAdvancedFieldDto) {
    return this.service.suggestAdvancedField(dto);
  }

  @AccountResource('content-marketing.generate')
  @Post('generate')
  generate(@Body() dto: GenerateContentDto) {
    return this.service.generate(dto);
  }

  @AccountResource('content-marketing.analyze-video')
  @Post('analyze-video')
  analyzeVideo(@Body() dto: AnalyzeVideoDto) {
    return this.service.analyzeVideo(dto);
  }

  @AccountResource('content-marketing.check-policy')
  @Post('check-policy')
  checkPolicy(@Body() dto: CheckPolicyDto) {
    return this.service.checkPolicy(dto);
  }

  @AccountResource('content-marketing.score')
  @Post('score')
  score(@Body() dto: ScoreContentDto) {
    return this.service.score(dto);
  }

  @AccountResource('content-marketing.rewrite')
  @Post('rewrite')
  rewrite(@Body() dto: RewriteContentDto) {
    return this.service.rewrite(dto);
  }

  @AccountResource('content-marketing.suggest-insights')
  @Post('suggest-insights')
  suggestInsights(@Body() dto: SuggestAdInsightsDto) {
    return this.service.suggestInsights(dto);
  }

  @AccountResource('content-marketing.suggest-cta')
  @Post('suggest-cta')
  suggestCta(@Body() dto: SuggestAdCtaDto) {
    return this.service.suggestCta(dto);
  }

  @AccountResource('content-marketing.ad-url-analyze')
  @Post('ad-url-analyze')
  startAdUrlAnalyze(@CurrentUser() user: AuthUser, @Body() dto: StartAdUrlAnalyzeDto) {
    return this.adUrlAnalyze.start(user, dto);
  }

  @Get('ad-url-analyze/:id')
  getAdUrlAnalyze(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.adUrlAnalyze.get(user, id);
  }

  @Post('ad-url-analyze/:id/cancel')
  cancelAdUrlAnalyze(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.adUrlAnalyze.cancel(user, id);
  }

  @AccountResource('content-marketing.suggest-personal-ideas')
  @Post('suggest-personal-ideas')
  suggestPersonalIdeas(@Body() dto: SuggestPersonalIdeasDto) {
    return this.service.suggestPersonalIdeas(dto);
  }

  @AccountResource('content-marketing.suggest-personal-titles')
  @Post('suggest-personal-titles')
  suggestPersonalTitles(@Body() dto: SuggestPersonalTitlesDto) {
    return this.service.suggestPersonalTitles(dto);
  }

  @AccountResource('content-marketing.analyze-opinion-story')
  @Post('analyze-opinion-story')
  analyzeOpinionStory(@Body() dto: AnalyzeOpinionStoryDto) {
    return this.service.analyzeOpinionStory(dto);
  }

  @AccountResource('content-marketing.opinion.analyze')
  @Post('opinion/analyze')
  analyzeOpinion(@CurrentUser() user: AuthUser, @Body() dto: OpinionAnalyzeDto) {
    return this.service.analyzeOpinion(dto, user.id, user.organizationId);
  }

  @AccountResource('content-marketing.opinion.generate')
  @Post('opinion/generate')
  generateOpinion(@Body() dto: OpinionGenerateDto) {
    return this.service.generateOpinion(dto);
  }

  @AccountResource('content-marketing.opinion.rewrite')
  @Post('opinion/rewrite')
  rewriteOpinion(@Body() dto: OpinionRewriteDto) {
    return this.service.rewriteOpinion(dto);
  }

  @Post('opinion/score-naturalness')
  scoreOpinionNaturalness(@Body() dto: OpinionScoreNaturalnessDto) {
    return this.service.scoreOpinionNaturalness(dto);
  }

  @Post('opinion/suggest-field')
  suggestOpinionField(@Body() dto: OpinionSuggestFieldDto) {
    return this.service.suggestOpinionField(dto);
  }

  @Get('opinion/voice-profile')
  getOpinionVoiceProfile(@CurrentUser() user: AuthUser) {
    return this.voiceProfiles.getProfile(user);
  }

  @Put('opinion/voice-profile')
  upsertOpinionVoiceProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertOpinionVoiceProfileDto,
  ) {
    return this.voiceProfiles.upsertProfile(user, dto);
  }

  @Post('teleprompter/rewrite')
  rewriteTeleprompterScript(@Body() dto: TeleprompterScriptRewriteDto) {
    return this.service.rewriteTeleprompterScript(dto);
  }

  @Post('teleprompter-source')
  upsertTeleprompterSource(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertTeleprompterSourceDto,
  ) {
    return this.teleprompterSources.upsert(user, dto);
  }

  @Get('teleprompter-source/:id')
  getTeleprompterSource(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.teleprompterSources.getById(user, id);
  }

  @AccountResource('content-marketing.facebook-policy.check')
  @Post('facebook-policy/check')
  checkFacebookPolicy(@CurrentUser() user: AuthUser, @Body() dto: FacebookPolicyCheckDto) {
    return this.service.checkFacebookPolicy(dto, user.organizationId);
  }

  @AccountResource('content-marketing.facebook-policy.rewrite')
  @Post('facebook-policy/rewrite')
  rewriteFacebookPolicy(@CurrentUser() user: AuthUser, @Body() dto: FacebookPolicyRewriteDto) {
    return this.service.rewriteFacebookPolicy(dto, user.organizationId);
  }

  @Post('facebook-policy/import-url')
  importFacebookPolicyUrl(@CurrentUser() user: AuthUser, @Body() dto: FacebookPolicyImportUrlDto) {
    return this.service.importFacebookPolicyUrl(dto, user.id, user.organizationId);
  }

  @AccountResource('content-marketing.facebook-policy.analyze-media')
  @Post('facebook-policy/analyze-media')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ],
      {
        ...createUploadMulterOptions('media'),
        limits: { fileSize: 25 * 1024 * 1024, files: 2 },
      },
    ),
  )
  analyzeFacebookPolicyMedia(
    @Body() dto: FacebookPolicyAnalyzeMediaDto,
    @UploadedFiles()
    files?: {
      file?: Array<{ buffer: Buffer; mimetype?: string; originalname?: string; size?: number }>;
      thumbnail?: Array<{ buffer: Buffer; mimetype?: string }>;
    },
  ) {
    return this.service.analyzeFacebookPolicyMedia(dto, files?.file?.[0], files?.thumbnail?.[0]);
  }

  /** Prompt 9.1 — Đọc metadata ngữ cảnh tương thích ngược (product, audience, buyingStage, goal, campaign, version). */
  @Get('context/resource/:resourceType/:resourceId')
  getResourceContext(
    @CurrentUser() user: AuthUser,
    @Param('resourceType') resourceType: string,
    @Param('resourceId') resourceId: string,
  ) {
    return this.contentContext.getResourceContext(user, resourceType, resourceId);
  }

  /** Prompt 9.1 — Gắn metadata ngữ cảnh cho tài nguyên nháp; chặn tự sửa/xuất bản lại nội dung đã duyệt. */
  @Put('context/resource/:resourceType/:resourceId')
  upsertResourceContext(
    @CurrentUser() user: AuthUser,
    @Param('resourceType') resourceType: string,
    @Param('resourceId') resourceId: string,
    @Body() dto: UpsertContentResourceContextDto,
  ) {
    return this.contentContext.upsertResourceContext(user, {
      ...dto,
      resourceType,
      resourceId,
    });
  }

  /** Prompt 9.1 — Liên kết bài viết, kịch bản video, email và landing page cùng chiến dịch. */
  @Post('context/campaign-link')
  linkCampaignAssets(
    @CurrentUser() user: AuthUser,
    @Body() dto: LinkCampaignAssetsDto,
  ) {
    return this.contentContext.linkCampaignAssets(user, dto);
  }

  /** Prompt 9.1 — Lấy toàn bộ tài nguyên đã liên kết cùng một chiến dịch. */
  @Get('context/campaigns/:campaignKey')
  getCampaignLinkedResources(
    @CurrentUser() user: AuthUser,
    @Param('campaignKey') campaignKey: string,
  ) {
    return this.contentContext.getCampaignLinkedResources(user, campaignKey);
  }

  /** Prompt 9.2 — Phân tích hội thoại & tri thức cùng tổ chức (ẩn PII) để gợi ý nội dung giải đáp. */
  @Post('demand/suggestions')
  suggestDemandContent(
    @CurrentUser() user: AuthUser,
    @Body() dto: SuggestDemandContentDto,
  ) {
    return this.contentDemand.suggestFromDemand(user, dto);
  }

  /** Prompt 9.2 — Sinh bản nháp từ nhu cầu thật, đánh dấu phần thiếu nguồn và lưu vào luồng duyệt nháp hiện có. */
  @Post('demand/generate-draft')
  generateDemandDraft(
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateDemandDraftDto,
  ) {
    return this.contentDemand.generateAndSaveDraft(user, dto);
  }

  /** Prompt 9.3 — Liên kết tài nguyên đã duyệt với luồng đăng Facebook, video, email và gắn mã theo dõi nhất quán. */
  @Post('publish-tracking/link')
  linkPublishTracking(
    @CurrentUser() user: AuthUser,
    @Body() dto: LinkPublishTrackingDto,
  ) {
    return this.publishTracking.linkApprovedResource(user, dto);
  }

  /** Prompt 9.3 — Thực thi xuất bản / đồng bộ biên nhận thực tế mà vẫn giữ nguyên nội dung đã duyệt. */
  @Post('publish-tracking/execute')
  executePublishTracking(
    @CurrentUser() user: AuthUser,
    @Body() dto: ExecuteLinkedPublishDto,
  ) {
    return this.publishTracking.executeLinkedPublish(user, dto);
  }

  /** Prompt 9.3 — Lưu mã xuất bản thực tế từ Facebook, Video hoặc Email. */
  @Post('publish-tracking/receipt')
  recordPublishReceipt(
    @CurrentUser() user: AuthUser,
    @Body() dto: RecordPublicationReceiptDto,
  ) {
    return this.publishTracking.recordPublicationReceipt(user, dto);
  }

  /** Prompt 9.3 — Tổng hợp đối chiếu hội thoại, lead và giao dịch theo chiến dịch (chống đếm trùng, không quy mọi doanh thu). */
  @Get('publish-tracking/campaign/:campaignKey')
  reconcileCampaignTracking(
    @CurrentUser() user: AuthUser,
    @Param('campaignKey') campaignKey: string,
  ) {
    return this.publishTracking.reconcileCampaignTracking(user, campaignKey);
  }

  /** Prompt 9.3 — Đối chiếu hội thoại, lead và giao dịch phát sinh theo liên kết xuất bản; loại trừ doanh thu không rõ nguồn. */
  @Get('publish-tracking/:trackingId/reconcile')
  reconcilePublishTracking(
    @CurrentUser() user: AuthUser,
    @Param('trackingId') trackingId: string,
  ) {
    return this.publishTracking.reconcileTrackingLink(user, trackingId);
  }
}
