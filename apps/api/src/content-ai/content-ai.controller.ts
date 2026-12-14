import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { ContentAiService } from './content-ai.service';
import { ContentAiKnowledgeService } from './content-ai-knowledge.service';
import { ContentAiSkillsService } from './content-ai-skills.service';
import {
  AiGenerateWritingSkillDto,
  BulkAddKeywordsDto,
  BulkCancelScheduleDto,
  BulkDeleteDto,
  BulkFetchImagesDto,
  BulkPublishDto,
  BulkScheduleDto,
  BulkWriteDto,
  CauFetchUrlDto,
  CauGenerateDto,
  CauPublishDto,
  CauRestoreDto,
  CauScanPostsDto,
  CauUpdateSnapshotDto,
  CreateWritingSkillDto,
  DuplicateCheckDto,
  GenerateContentDto,
  GenerateTopicalMapDto,
  ImportWritingSkillMarkdownDto,
  InternalLinkApplyDto,
  InternalLinkSuggestDto,
  OutlineReferenceDto,
  PreviewKnowledgeContextDto,
  PublishWordpressDto,
  SaveContentAiProjectDto,
  SaveTopicalMapDto,
  SeoAutofixDto,
  SeoScoreDto,
  SetDefaultWritingSkillDto,
  SuggestFieldDto,
  UpdateWritingSkillDto,
  WebImageSearchDto,
} from './dto/content-ai.dto';

@Controller('content-ai')
export class ContentAiController {
  constructor(
    private readonly service: ContentAiService,
    private readonly knowledge: ContentAiKnowledgeService,
    private readonly skills: ContentAiSkillsService,
  ) {}

  @Get('health')
  health() {
    return this.service.health();
  }

  @Get('bootstrap')
  @UseGuards(JwtAuthGuard)
  bootstrap(@CurrentUser() user: AuthUser) {
    return this.service.getBootstrap(user.id);
  }

  @Get('knowledge/options')
  @UseGuards(JwtAuthGuard)
  getKnowledgeOptions(@CurrentUser() user: AuthUser) {
    return this.knowledge.listKnowledgeOptions(user.id);
  }

  @Post('knowledge/preview')
  @UseGuards(JwtAuthGuard)
  previewKnowledge(@CurrentUser() user: AuthUser, @Body() dto: PreviewKnowledgeContextDto) {
    return this.knowledge.resolveKnowledgeContext(user.id, dto);
  }

  @Get('topical-maps/:id')
  @UseGuards(JwtAuthGuard)
  getTopicalMap(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.knowledge.getTopicalMap(user.id, id);
  }

  @Post('topical-maps/generate')
  @UseGuards(JwtAuthGuard)
  generateTopicalMap(@CurrentUser() user: AuthUser, @Body() dto: GenerateTopicalMapDto) {
    return this.knowledge.generateTopicalMap(user.id, dto);
  }

  @Post('topical-maps')
  @UseGuards(JwtAuthGuard)
  saveTopicalMap(@CurrentUser() user: AuthUser, @Body() dto: SaveTopicalMapDto) {
    return this.knowledge.saveTopicalMap(user.id, dto as any);
  }

  @Delete('topical-maps/:id')
  @UseGuards(JwtAuthGuard)
  deleteTopicalMap(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.knowledge.deleteTopicalMap(user.id, id);
  }

  // -------------------------
  // Writing Skills (Custom Prompt Skills)
  // -------------------------

  @Get('skills')
  @UseGuards(JwtAuthGuard)
  listSkills(@CurrentUser() user: AuthUser) {
    return this.skills.listSkills(user.id);
  }

  @Post('skills')
  @UseGuards(JwtAuthGuard)
  createSkill(@CurrentUser() user: AuthUser, @Body() dto: CreateWritingSkillDto) {
    return this.skills.createSkill(user.id, dto);
  }

  @Post('skills/ai-generate')
  @UseGuards(JwtAuthGuard)
  aiGenerateSkill(@CurrentUser() user: AuthUser, @Body() dto: AiGenerateWritingSkillDto) {
    return this.skills.generateSkillDraftWithAi(user.id, dto);
  }

  @Post('skills/import-markdown')
  @UseGuards(JwtAuthGuard)
  importSkillMarkdown(@CurrentUser() user: AuthUser, @Body() dto: ImportWritingSkillMarkdownDto) {
    return this.skills.importSkillMarkdown(user.id, dto);
  }

  @Post('skills/default')
  @UseGuards(JwtAuthGuard)
  setDefaultSkill(@CurrentUser() user: AuthUser, @Body() dto: SetDefaultWritingSkillDto) {
    return this.skills.setDefaultSkill(user.id, dto.skillId);
  }

  @Post('skills/presets/:presetSlug/install')
  @UseGuards(JwtAuthGuard)
  installPresetSkill(@CurrentUser() user: AuthUser, @Param('presetSlug') presetSlug: string) {
    return this.skills.installPreset(user.id, presetSlug);
  }

  @Get('skills/:id/export')
  @UseGuards(JwtAuthGuard)
  exportSkillMarkdown(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.skills.exportSkillMarkdown(user.id, id);
  }

  @Post('skills/:id/clone')
  @UseGuards(JwtAuthGuard)
  cloneSkill(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.skills.cloneSkill(user.id, id);
  }

  @Get('skills/:id')
  @UseGuards(JwtAuthGuard)
  getSkill(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.skills.getSkill(user.id, id);
  }

  @Patch('skills/:id')
  @UseGuards(JwtAuthGuard)
  updateSkill(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateWritingSkillDto,
  ) {
    return this.skills.updateSkill(user.id, id, dto);
  }

  @Delete('skills/:id')
  @UseGuards(JwtAuthGuard)
  deleteSkill(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.skills.deleteSkill(user.id, id);
  }

  @Get('projects')
  @UseGuards(JwtAuthGuard)
  listProjects(
    @CurrentUser() user: AuthUser,
    @Query('targetWebsite') targetWebsite?: string,
    @Query('mode') mode?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.service.listProjects(user.id, {
      targetWebsite,
      mode,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get('projects/:id')
  @UseGuards(JwtAuthGuard)
  getProject(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getProject(user.id, id);
  }

  @Post('projects')
  @UseGuards(JwtAuthGuard)
  saveProject(@CurrentUser() user: AuthUser, @Body() dto: SaveContentAiProjectDto) {
    return this.service.saveProject(user.id, dto);
  }

  @Delete('projects/:id')
  @UseGuards(JwtAuthGuard)
  deleteProject(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteProject(user.id, id);
  }

  @Post('duplicate-check')
  @UseGuards(JwtAuthGuard)
  duplicateCheck(@CurrentUser() user: AuthUser, @Body() dto: DuplicateCheckDto) {
    return this.service.duplicateCheck(user.id, dto);
  }

  @Post('suggest')
  @UseGuards(JwtAuthGuard)
  suggestField(@CurrentUser() user: AuthUser, @Body() dto: SuggestFieldDto) {
    return this.service.suggestField(user.id, dto);
  }

  @Post('outline-reference')
  @UseGuards(JwtAuthGuard)
  outlineReference(@CurrentUser() user: AuthUser, @Body() dto: OutlineReferenceDto) {
    return this.service.outlineReference(user.id, dto);
  }

  @Post('generate')
  @UseGuards(JwtAuthGuard)
  startGeneration(@CurrentUser() user: AuthUser, @Body() dto: GenerateContentDto) {
    return this.service.startGeneration(user.id, dto);
  }

  @Get('jobs/:id')
  @UseGuards(JwtAuthGuard)
  getJob(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getJob(user.id, id);
  }

  @Post('jobs/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancelJob(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.cancelJob(user.id, id);
  }

  @Post('seo-score')
  @UseGuards(JwtAuthGuard)
  scoreContent(@Body() dto: SeoScoreDto) {
    return this.service.scoreContent(dto);
  }

  @Post('seo-autofix')
  @UseGuards(JwtAuthGuard)
  autofixContent(@CurrentUser() user: AuthUser, @Body() dto: SeoAutofixDto) {
    return this.service.autofixContent(user.id, dto);
  }

  @Post('internal-links/suggest')
  @UseGuards(JwtAuthGuard)
  suggestInternalLinks(@CurrentUser() user: AuthUser, @Body() dto: InternalLinkSuggestDto) {
    return this.service.suggestInternalLinks(user.id, dto);
  }

  @Post('internal-links/apply')
  @UseGuards(JwtAuthGuard)
  applyInternalLinks(@Body() dto: InternalLinkApplyDto) {
    return this.service.applyInternalLinks(dto);
  }

  @Post('web-images/search')
  @UseGuards(JwtAuthGuard)
  searchWebImages(@Body() dto: WebImageSearchDto) {
    return this.service.searchWebImages(dto);
  }

  @Post('publish-wordpress')
  @UseGuards(JwtAuthGuard)
  publishToWordpress(@CurrentUser() user: AuthUser, @Body() dto: PublishWordpressDto) {
    return this.service.publishToWordpress(user.id, dto);
  }

  // -------------------------
  // Bulk Writer & Schedule Board (Phần 4)
  // -------------------------

  @Get('bulk/board')
  @UseGuards(JwtAuthGuard)
  getBulkBoard(@CurrentUser() user: AuthUser) {
    return this.service.getBulkBoard(user.id);
  }

  @Post('bulk/add-keywords')
  @UseGuards(JwtAuthGuard)
  bulkAddKeywords(@CurrentUser() user: AuthUser, @Body() dto: BulkAddKeywordsDto) {
    return this.service.bulkAddKeywords(user.id, dto);
  }

  @Post('bulk/import-file')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    }),
  )
  bulkImportFile(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: { originalname: string; buffer: Buffer },
    @Body() body: { importMode?: string; targetWebsite?: string; brandName?: string },
  ) {
    return this.service.bulkImportFile(user.id, file, body);
  }

  @Post('bulk/write')
  @UseGuards(JwtAuthGuard)
  bulkStartWrite(@CurrentUser() user: AuthUser, @Body() dto: BulkWriteDto) {
    return this.service.bulkStartWrite(user.id, dto);
  }

  @Post('bulk/fetch-images')
  @UseGuards(JwtAuthGuard)
  bulkFetchImages(@CurrentUser() user: AuthUser, @Body() dto: BulkFetchImagesDto) {
    return this.service.bulkFetchImages(user.id, dto);
  }

  @Post('bulk/delete')
  @UseGuards(JwtAuthGuard)
  bulkDelete(@CurrentUser() user: AuthUser, @Body() dto: BulkDeleteDto) {
    return this.service.bulkDelete(user.id, dto);
  }

  @Post('bulk/publish')
  @UseGuards(JwtAuthGuard)
  bulkPublish(@CurrentUser() user: AuthUser, @Body() dto: BulkPublishDto) {
    return this.service.bulkPublish(user.id, dto);
  }

  @Get('bulk/schedules')
  @UseGuards(JwtAuthGuard)
  getBulkSchedules(@CurrentUser() user: AuthUser) {
    return this.service.getBulkSchedules(user.id);
  }

  @Post('bulk/schedule')
  @UseGuards(JwtAuthGuard)
  bulkSchedule(@CurrentUser() user: AuthUser, @Body() dto: BulkScheduleDto) {
    return this.service.bulkSchedule(user.id, dto);
  }

  @Post('bulk/cancel-schedule')
  @UseGuards(JwtAuthGuard)
  bulkCancelSchedule(@CurrentUser() user: AuthUser, @Body() dto: BulkCancelScheduleDto) {
    return this.service.bulkCancelSchedule(user.id, dto);
  }

  // -------------------------
  // Content Auto Update (Phần 5)
  // -------------------------

  @Post('auto-update/scan-posts')
  @UseGuards(JwtAuthGuard)
  cauScanPosts(@CurrentUser() user: AuthUser, @Body() dto: CauScanPostsDto) {
    return this.service.cauScanPosts(user.id, dto);
  }

  @Post('auto-update/fetch-url')
  @UseGuards(JwtAuthGuard)
  cauFetchUrl(@CurrentUser() user: AuthUser, @Body() dto: CauFetchUrlDto) {
    return this.service.cauFetchUrl(user.id, dto);
  }

  @Post('auto-update/generate')
  @UseGuards(JwtAuthGuard)
  cauGenerate(@CurrentUser() user: AuthUser, @Body() dto: CauGenerateDto) {
    return this.service.cauGenerate(user.id, dto);
  }

  @Patch('auto-update/snapshots/:id')
  @UseGuards(JwtAuthGuard)
  cauUpdateSnapshot(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CauUpdateSnapshotDto,
  ) {
    return this.service.cauUpdateSnapshot(user.id, id, dto);
  }

  @Post('auto-update/publish')
  @UseGuards(JwtAuthGuard)
  cauPublish(@CurrentUser() user: AuthUser, @Body() dto: CauPublishDto) {
    return this.service.cauPublish(user.id, dto);
  }

  @Post('auto-update/restore')
  @UseGuards(JwtAuthGuard)
  cauRestore(@CurrentUser() user: AuthUser, @Body() dto: CauRestoreDto) {
    return this.service.cauRestore(user.id, dto);
  }

  @Get('auto-update/history')
  @UseGuards(JwtAuthGuard)
  cauHistory(@CurrentUser() user: AuthUser) {
    return this.service.cauHistory(user.id);
  }
}
