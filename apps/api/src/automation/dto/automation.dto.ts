import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';
import {
  MessageChannel,
  AutomationTriggerType,
  MessageTemplateApprovalStatus,
  MessagingCampaignKind,
} from '@marketingspa/database';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class CreateMessageTemplateDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(MessageChannel)
  channel!: MessageChannel;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsString()
  @MinLength(1)
  body!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  variables?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsEnum(MessageTemplateApprovalStatus)
  approvalStatus?: MessageTemplateApprovalStatus;
  @IsOptional()
  @IsEnum(MessagingCampaignKind)
  campaignKind?: MessagingCampaignKind;
  @IsOptional()
  @IsArray()
  contentBlocks?: any[];
  @IsOptional()
  @IsString()
  ctaLabel?: string;
  @IsOptional()
  @IsString()
  ctaUrl?: string;
  @IsOptional()
  @IsString()
  mediaUrl?: string;
  @IsOptional()
  @IsString()
  providerMode?: string;
  @IsOptional()
  @IsString()
  providerTemplateId?: string;
  @IsOptional()
  variableFallbacks?: Record<string, unknown>;
}

export class UpdateMessageTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  variables?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  contentBlocks?: any[];
  @IsOptional()
  variableFallbacks?: Record<string, unknown>;
}

export class CreateAutomationFlowDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(AutomationTriggerType)
  triggerType!: AutomationTriggerType;

  /** FunnelRecommendation.id — bắt buộc cho flow mới (Prompt 9) */
  @IsOptional()
  @IsUUID()
  funnelId?: string;

  @IsOptional()
  @IsUUID()
  messageTemplateId?: string;

  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;

  @IsOptional()
  @IsInt()
  @Min(0)
  delayMinutes?: number;

  @IsOptional()
  @IsObject()
  triggerConfig?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  actions?: any[];
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  cooldownMinutes?: number;
  @IsOptional()
  @IsBoolean()
  isPaused?: boolean;
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxSendsPerDay?: number;
  @IsOptional()
  @IsString()
  quietHoursEnd?: string;
  @IsOptional()
  @IsString()
  quietHoursStart?: string;
}

export class UpdateAutomationFlowDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(AutomationTriggerType)
  triggerType?: AutomationTriggerType;

  @IsOptional()
  @IsUUID()
  messageTemplateId?: string;

  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;

  @IsOptional()
  @IsInt()
  @Min(0)
  delayMinutes?: number;

  @IsOptional()
  @IsObject()
  triggerConfig?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  actions?: any[];
}

export class SimulateAutomationDto {
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  leadId?: string;

  @IsOptional()
  @IsObject()
  context?: Record<string, string>;
}

export class TemplateQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;
}

export class PreviewMessageTemplateDto {
  @IsOptional()
  @IsObject()
  context?: Record<string, string>;
}

export class LogQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;
}

export class CreateQuoteFollowUpDraftDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsUUID()
  funnelId?: string;

  @IsOptional()
  @IsUUID()
  messageTemplateId?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class EvaluateQuoteFollowUpPreviewDto {
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @IsObject()
  quote!: Record<string, unknown>;

  @IsObject()
  facts!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  now?: string;
}

export class TriggerQuoteFollowUpEventDto {
  @IsString()
  @MinLength(1)
  quoteId!: string;

  @IsString()
  @MinLength(1)
  text!: string;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  leadId?: string;

  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @IsOptional()
  @IsString()
  channel?: string;

  @IsOptional()
  @IsString()
  productRef?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  quotedAmount?: number;

  @IsOptional()
  @IsBoolean()
  forceQuoteEvent?: boolean;
}

export class DismissQuoteFollowUpDraftDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ProcessTransactionStopEventDto {
  @IsIn(['FINANCE_ORDER', 'SALES_ORDER', 'PLATFORM_PAYMENT_ORDER', 'PLATFORM_CREDIT_TX'])
  sourceModel!: 'FINANCE_ORDER' | 'SALES_ORDER' | 'PLATFORM_PAYMENT_ORDER' | 'PLATFORM_CREDIT_TX';

  @IsUUID()
  entityId!: string;

  @IsOptional()
  @IsIn(['ANY_PURCHASE_AFTER_QUOTE', 'MATCHING_PRODUCT_OR_UNKNOWN'])
  purchaseStopScope?: 'ANY_PURCHASE_AFTER_QUOTE' | 'MATCHING_PRODUCT_OR_UNKNOWN';
}

export class CreatePostPurchaseFlowDraftDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsUUID()
  funnelId?: string;

  @IsUUID()
  messageTemplateId!: string;

  @IsOptional()
  @IsEnum(MessageChannel)
  channel?: MessageChannel;

  @IsOptional()
  @IsIn(['ORDER_COMPLETED', 'PURCHASED'])
  triggerType?: 'ORDER_COMPLETED' | 'PURCHASED';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  guideDelayMinutes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  reminderDelayDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(3)
  repurchaseCycleDays?: number;

  @IsOptional()
  @IsBoolean()
  autoCreatePromotion?: boolean;

  @IsOptional()
  @IsBoolean()
  autoIssueRefund?: boolean;

  @IsOptional()
  @IsBoolean()
  enableUpsell?: boolean;

  @IsOptional()
  @IsBoolean()
  autoActivate?: boolean;
}

export class CreatePostPurchaseDraftsFromTxDto {
  @IsUUID()
  flowId!: string;

  @IsIn(['FINANCE_ORDER', 'SALES_ORDER', 'PLATFORM_PAYMENT_ORDER', 'PLATFORM_CREDIT_TX'])
  sourceModel!: 'FINANCE_ORDER' | 'SALES_ORDER' | 'PLATFORM_PAYMENT_ORDER' | 'PLATFORM_CREDIT_TX';

  @IsUUID()
  entityId!: string;

  @IsOptional()
  @IsArray()
  @IsIn(['ORDER_CONFIRMATION', 'USAGE_GUIDE', 'USAGE_REMINDER', 'REPURCHASE_TIMING'], {
    each: true,
  })
  stages?: Array<'ORDER_CONFIRMATION' | 'USAGE_GUIDE' | 'USAGE_REMINDER' | 'REPURCHASE_TIMING'>;

  @IsOptional()
  @IsObject()
  stageTemplateIds?: Partial<
    Record<'ORDER_CONFIRMATION' | 'USAGE_GUIDE' | 'USAGE_REMINDER' | 'REPURCHASE_TIMING', string>
  >;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  guideDelayMinutes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  reminderDelayDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(3)
  repurchaseCycleDays?: number;

  @IsOptional()
  @IsBoolean()
  autoCreatePromotion?: boolean;

  @IsOptional()
  @IsBoolean()
  autoIssueRefund?: boolean;

  @IsOptional()
  @IsBoolean()
  enableUpsell?: boolean;

  @IsOptional()
  @IsBoolean()
  autoActivate?: boolean;
}

export class AdjustPostPurchaseCareDto {
  @IsIn(['FINANCE_ORDER', 'SALES_ORDER', 'PLATFORM_PAYMENT_ORDER', 'PLATFORM_CREDIT_TX'])
  sourceModel!: 'FINANCE_ORDER' | 'SALES_ORDER' | 'PLATFORM_PAYMENT_ORDER' | 'PLATFORM_CREDIT_TX';

  @IsUUID()
  entityId!: string;

  @IsOptional()
  @IsString()
  complaintText?: string;
}
