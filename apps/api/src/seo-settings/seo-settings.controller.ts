import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { SeoSettingsService } from './seo-settings.service';
import {
  CloneKnowledgeBaseDto,
  CreateApiKeyDto,
  CreateKnowledgeBaseDto,
  CreatePublishingSiteDto,
  ImportKbTextDto,
  ImportKbUrlDto,
  SearchKbDto,
  TestPublishingSiteDto,
  UpdateAiProviderPrefDto,
  UpdateApiKeyDto,
  UpdateKnowledgeBaseDto,
  UpdatePublishingSiteDto,
  UpdateUserPreferencesDto,
  VerifyApiKeyDto,
} from './dto/seo-settings.dto';

@Controller('seo-settings')
export class SeoSettingsController {
  constructor(private readonly service: SeoSettingsService) {}

  @Get('health')
  health() {
    return this.service.health();
  }

  @Get('bootstrap')
  @UseGuards(JwtAuthGuard)
  bootstrap(@CurrentUser() user: AuthUser) {
    return this.service.getBootstrap(user.id);
  }

  @Post('api-keys/verify')
  @UseGuards(JwtAuthGuard)
  verifyApiKey(@Body() dto: VerifyApiKeyDto) {
    return this.service.verifyApiKey(dto.provider, dto.apiKey);
  }

  @Post('api-keys')
  @UseGuards(JwtAuthGuard)
  createApiKey(@CurrentUser() user: AuthUser, @Body() dto: CreateApiKeyDto) {
    return this.service.createApiKey(user.id, dto);
  }

  @Patch('api-keys/:id')
  @UseGuards(JwtAuthGuard)
  updateApiKey(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateApiKeyDto,
  ) {
    return this.service.updateApiKey(user.id, id, dto);
  }

  @Delete('api-keys/:id')
  @UseGuards(JwtAuthGuard)
  deleteApiKey(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteApiKey(user.id, id);
  }

  @Post('api-keys/:id/test')
  @UseGuards(JwtAuthGuard)
  testSavedApiKey(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.testSavedApiKey(user.id, id);
  }

  @Patch('ai-provider')
  @UseGuards(JwtAuthGuard)
  updateAiProviderPref(@CurrentUser() user: AuthUser, @Body() dto: UpdateAiProviderPrefDto) {
    return this.service.updateAiProviderPref(user.id, dto);
  }

  @Post('knowledge-bases')
  @UseGuards(JwtAuthGuard)
  createKnowledgeBase(@CurrentUser() user: AuthUser, @Body() dto: CreateKnowledgeBaseDto) {
    return this.service.createKnowledgeBase(user.id, dto);
  }

  @Patch('knowledge-bases/:id')
  @UseGuards(JwtAuthGuard)
  updateKnowledgeBase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateKnowledgeBaseDto,
  ) {
    return this.service.updateKnowledgeBase(user.id, id, dto);
  }

  @Delete('knowledge-bases/:id')
  @UseGuards(JwtAuthGuard)
  deleteKnowledgeBase(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteKnowledgeBase(user.id, id);
  }

  @Post('knowledge-bases/:id/clone')
  @UseGuards(JwtAuthGuard)
  cloneKnowledgeBase(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CloneKnowledgeBaseDto,
  ) {
    return this.service.cloneKnowledgeBase(user.id, id, dto);
  }

  @Get('knowledge-bases/:id/documents')
  @UseGuards(JwtAuthGuard)
  listKbDocuments(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.listKbDocuments(user.id, id);
  }

  @Post('knowledge-bases/:id/import-text')
  @UseGuards(JwtAuthGuard)
  importKbText(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ImportKbTextDto,
  ) {
    return this.service.importKbText(user.id, id, dto);
  }

  @Post('knowledge-bases/:id/import-url')
  @UseGuards(JwtAuthGuard)
  importKbUrl(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ImportKbUrlDto) {
    return this.service.importKbUrl(user.id, id, dto);
  }

  @Delete('knowledge-bases/:id/documents/:docId')
  @UseGuards(JwtAuthGuard)
  deleteKbDocument(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('docId') docId: string,
  ) {
    return this.service.deleteKbDocument(user.id, id, docId);
  }

  @Post('knowledge-bases/:id/search')
  @UseGuards(JwtAuthGuard)
  searchKb(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SearchKbDto) {
    return this.service.searchKb(user.id, id, dto.query);
  }

  @Post('publishing-sites/test-connection')
  @UseGuards(JwtAuthGuard)
  testPublishingConnection(@Body() dto: TestPublishingSiteDto) {
    return this.service.testPublishingConnection(dto);
  }

  @Post('publishing-sites')
  @UseGuards(JwtAuthGuard)
  createPublishingSite(@CurrentUser() user: AuthUser, @Body() dto: CreatePublishingSiteDto) {
    return this.service.createPublishingSite(user.id, dto);
  }

  @Patch('publishing-sites/:id')
  @UseGuards(JwtAuthGuard)
  updatePublishingSite(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePublishingSiteDto,
  ) {
    return this.service.updatePublishingSite(user.id, id, dto);
  }

  @Delete('publishing-sites/:id')
  @UseGuards(JwtAuthGuard)
  deletePublishingSite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deletePublishingSite(user.id, id);
  }

  @Post('publishing-sites/:id/verify')
  @UseGuards(JwtAuthGuard)
  verifySavedPublishingSite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.verifySavedPublishingSite(user.id, id);
  }

  @Patch('preferences')
  @UseGuards(JwtAuthGuard)
  updatePreferences(@CurrentUser() user: AuthUser, @Body() dto: UpdateUserPreferencesDto) {
    return this.service.updatePreferences(user.id, dto);
  }
}
