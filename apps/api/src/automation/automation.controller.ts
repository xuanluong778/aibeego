import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AutomationService } from './automation.service';
import { QuoteFollowUpService } from './quote-followup.service';
import { PostPurchaseCareService } from './post-purchase-care.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  CreateMessageTemplateDto,
  UpdateMessageTemplateDto,
  PreviewMessageTemplateDto,
  CreateAutomationFlowDto,
  UpdateAutomationFlowDto,
  SimulateAutomationDto,
  TemplateQueryDto,
  LogQueryDto,
  CreateQuoteFollowUpDraftDto,
  EvaluateQuoteFollowUpPreviewDto,
  TriggerQuoteFollowUpEventDto,
  DismissQuoteFollowUpDraftDto,
  ProcessTransactionStopEventDto,
  CreatePostPurchaseFlowDraftDto,
  CreatePostPurchaseDraftsFromTxDto,
  AdjustPostPurchaseCareDto,
} from './dto/automation.dto';

@Controller('automation')
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
export class AutomationController {
  constructor(
    private readonly service: AutomationService,
    private readonly quoteFollowUp: QuoteFollowUpService,
    private readonly postPurchaseCare: PostPurchaseCareService,
  ) {}

  private canApprove(user: AuthUser) {
    return (
      user.role === 'OWNER' || (user.permissions ?? []).includes('automation.campaign.approve')
    );
  }

  @Get('variables')
  @RequirePermissions('automation.view')
  listVariables() {
    return this.service.getVariableCatalog();
  }

  @Get('quote-followup/contract')
  @RequirePermissions('automation.view')
  getQuoteFollowUpContract() {
    return this.service.getQuoteFollowUpContract();
  }

  @Post('quote-followup/draft')
  @RequirePermissions('automation.campaign.create')
  createQuoteFollowUpDraft(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateQuoteFollowUpDraftDto,
  ) {
    return this.service.createQuoteFollowUpDraftFlow(user.organizationId, dto, user.id);
  }

  @Post('quote-followup/evaluate-preview')
  @RequirePermissions('automation.view')
  evaluateQuoteFollowUpPreview(@Body() dto: EvaluateQuoteFollowUpPreviewDto) {
    return this.service.evaluateQuoteFollowUpPreview(dto);
  }

  @Get('quote-followup/drafts')
  @RequirePermissions('automation.view')
  listQuoteFollowUpDrafts(@CurrentUser() user: AuthUser) {
    return this.quoteFollowUp.listPendingDrafts(user.organizationId);
  }

  @Post('quote-followup/drafts/:id/approve-and-send')
  @RequirePermissions('automation.campaign.approve', 'automation.campaign.send')
  approveQuoteFollowUpDraft(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.quoteFollowUp.approveDraftAndSend(user.organizationId, id, user.id);
  }

  @Post('quote-followup/drafts/:id/dismiss')
  @RequirePermissions('automation.campaign.create')
  dismissQuoteFollowUpDraft(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: DismissQuoteFollowUpDraftDto,
  ) {
    return this.quoteFollowUp.dismissDraft(user.organizationId, id, user.id, dto.reason);
  }

  @Post('quote-followup/quote-event')
  @RequirePermissions('automation.campaign.send')
  triggerQuoteFollowUpEvent(
    @CurrentUser() user: AuthUser,
    @Body() dto: TriggerQuoteFollowUpEventDto,
  ) {
    return this.quoteFollowUp.handleOutboundMessageForQuoteTrigger({
      organizationId: user.organizationId,
      quoteId: dto.quoteId,
      text: dto.text,
      customerId: dto.customerId,
      leadId: dto.leadId,
      conversationId: dto.conversationId,
      channel: dto.channel,
      productRef: dto.productRef,
      quotedAmount: dto.quotedAmount,
      forceQuoteEvent: dto.forceQuoteEvent,
    });
  }

  @Get('templates')
  @RequirePermissions('automation.view')
  listTemplates(@CurrentUser() user: AuthUser, @Query() query: TemplateQueryDto) {
    return this.service.listTemplates(user.organizationId, query);
  }

  @Post('templates')
  @RequirePermissions('automation.template.manage')
  createTemplate(@CurrentUser() user: AuthUser, @Body() dto: CreateMessageTemplateDto) {
    return this.service.createTemplate(user.organizationId, dto, user.id);
  }

  @Patch('templates/:id')
  @RequirePermissions('automation.template.manage')
  updateTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateMessageTemplateDto,
  ) {
    return this.service.updateTemplate(user.organizationId, id, dto, user.id);
  }

  @Post('templates/:id/preview')
  @RequirePermissions('automation.view')
  previewTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: PreviewMessageTemplateDto,
  ) {
    return this.service.previewTemplate(user.organizationId, id, dto);
  }

  @Delete('templates/:id')
  @RequirePermissions('automation.template.manage')
  deleteTemplate(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteTemplate(user.organizationId, id, user.id);
  }

  @Get('funnels')
  @RequirePermissions('automation.view')
  listFunnels(@CurrentUser() user: AuthUser) {
    return this.service.listFunnels(user.organizationId);
  }

  @Get('flows')
  @RequirePermissions('automation.view')
  listFlows(@CurrentUser() user: AuthUser) {
    return this.service.listFlows(user.organizationId);
  }

  @Post('flows')
  @RequirePermissions('automation.campaign.create')
  createFlow(@CurrentUser() user: AuthUser, @Body() dto: CreateAutomationFlowDto) {
    return this.service.createFlow(user.organizationId, dto, user.id, this.canApprove(user));
  }

  @Patch('flows/:id')
  @RequirePermissions('automation.campaign.create')
  updateFlow(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateAutomationFlowDto,
  ) {
    return this.service.updateFlow(user.organizationId, id, dto, user.id, this.canApprove(user));
  }

  @Post('flows/:id/approve')
  @RequirePermissions('automation.campaign.approve')
  approveFlow(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.approveFlow(user.organizationId, id, user.id);
  }

  @Delete('flows/:id')
  @RequirePermissions('automation.campaign.create')
  deleteFlow(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteFlow(user.organizationId, id, user.id);
  }

  @Patch('flows/:id/pause')
  @RequirePermissions('automation.campaign.pause')
  pauseFlow(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { isPaused?: boolean },
  ) {
    return this.service.pauseFlow(user.organizationId, id, body.isPaused ?? true, user.id);
  }

  @Post('flows/:id/simulate')
  @RequirePermissions('automation.campaign.send')
  simulate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SimulateAutomationDto,
  ) {
    return this.service.simulate(user.organizationId, id, dto, user.id);
  }

  @Get('logs')
  @RequirePermissions('automation.logs.view')
  listLogs(@CurrentUser() user: AuthUser, @Query() query: LogQueryDto) {
    return this.service.listLogs(user.organizationId, query);
  }

  /** Prompt 10.2 — Xử lý sự kiện giao dịch 10.1 để dừng chuỗi thúc chốt đúng cơ hội/sản phẩm. */
  @Post('quote-followup/process-transaction-event')
  @RequirePermissions('automation.campaign.create')
  processTransactionStopEvent(
    @CurrentUser() user: AuthUser,
    @Body() dto: ProcessTransactionStopEventDto,
  ) {
    return this.quoteFollowUp.handleTransactionEventForStop({
      organizationId: user.organizationId,
      sourceModel: dto.sourceModel,
      entityId: dto.entityId,
      purchaseStopScope: dto.purchaseStopScope,
      userId: user.id,
    });
  }

  /** Prompt 10.2 — Danh sách lý do hủy tác vụ / bản nháp thúc chốt khi gặp điều kiện dừng. */
  @Get('quote-followup/stop-reasons')
  @RequirePermissions('automation.view')
  listQuoteFollowUpStopReasons(@CurrentUser() user: AuthUser) {
    return this.quoteFollowUp.listStopCancellationReasons(user.organizationId);
  }

  /** Prompt 10.3 — Contract chăm sóc sau mua (giai đoạn, loại tin, policy không tự tạo ưu đãi/hoàn tiền/bán thêm). */
  @Get('post-purchase/contract')
  @RequirePermissions('automation.view')
  getPostPurchaseContract() {
    return this.postPurchaseCare.getContractSpec();
  }

  /** Prompt 10.3 — Tạo bản nháp quy trình sau mua chờ duyệt (isActive=false, mẫu APPROVED). */
  @Post('post-purchase/draft-flow')
  @RequirePermissions('automation.campaign.create')
  createPostPurchaseDraftFlow(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePostPurchaseFlowDraftDto,
  ) {
    return this.postPurchaseCare.createDraftFlow(user.organizationId, dto, user.id);
  }

  /** Prompt 10.3 — Tạo bản nháp xác nhận, hướng dẫn, nhắc lịch, gợi ý mua lại từ sự kiện giao dịch 10.1. */
  @Post('post-purchase/drafts-from-transaction')
  @RequirePermissions('automation.campaign.create')
  createPostPurchaseDraftsFromTx(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePostPurchaseDraftsFromTxDto,
  ) {
    return this.postPurchaseCare.createDraftsFromTransaction(user.organizationId, dto, user.id);
  }

  /** Prompt 10.3 — Điều chỉnh luồng sau mua khi đơn hủy/hoàn hoặc có khiếu nại. */
  @Post('post-purchase/adjust-for-event')
  @RequirePermissions('automation.campaign.create')
  adjustPostPurchaseCare(
    @CurrentUser() user: AuthUser,
    @Body() dto: AdjustPostPurchaseCareDto,
  ) {
    return this.postPurchaseCare.adjustForTransactionOrComplaint(user.organizationId, dto, user.id);
  }

  /** Prompt 10.3 — Danh sách bản nháp chăm sóc sau mua chờ duyệt. */
  @Get('post-purchase/drafts')
  @RequirePermissions('automation.view')
  listPostPurchaseDrafts(@CurrentUser() user: AuthUser) {
    return this.postPurchaseCare.listPendingDrafts(user.organizationId);
  }

  /** Prompt 10.3 — Duyệt & gửi 1 bước chăm sóc sau mua (kiểm tra lại điều kiện + consent ngay trước gửi). */
  @Post('post-purchase/drafts/:id/approve-send')
  @RequirePermissions('automation.campaign.approve')
  approvePostPurchaseDraft(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.postPurchaseCare.approveAndSendDraft(user.organizationId, id, user.id);
  }
}
