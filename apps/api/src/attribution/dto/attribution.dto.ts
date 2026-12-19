import { IsBoolean, IsEnum, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { AdPlatform } from '@marketingspa/database';
import {
  ATTRIBUTION_DEDUPE_MODES,
  SHARED_COST_ALLOCATION_METHODS,
  type AttributionDedupeMode,
  type FunnelTouchModel,
  type SharedCostAllocationMethod,
} from '@marketingspa/shared';

export class AttributionDashboardQueryDto {
  @IsOptional()
  @IsString()
  adCampaignId?: string;
  @IsOptional()
  @IsString()
  adId?: string;
  @IsOptional()
  @IsString()
  branchId?: string;
  @IsOptional()
  @IsEnum(AdPlatform)
  channel?: AdPlatform;
  @IsOptional()
  @IsString()
  customerType?: string;
  @IsOptional()
  @IsString()
  employeeId?: string;
  @IsOptional()
  @IsString()
  from?: string;
  @IsOptional()
  @IsBoolean()
  groupByAd?: boolean;
  @IsOptional()
  @IsString()
  serviceId?: string;
  @IsOptional()
  @IsString()
  to?: string;
  @IsOptional()
  @IsString()
  utmSource?: string;

  @IsOptional()
  @IsIn(['first', 'last'])
  touchModel?: FunnelTouchModel;
}

export class AttributionInputDto {
  @IsOptional()
  @IsString()
  adCampaignId?: string;
  @IsOptional()
  @IsString()
  adId?: string;
  @IsOptional()
  @IsString()
  adSetId?: string;
  @IsOptional()
  @IsEnum(AdPlatform)
  channel?: AdPlatform;
  @IsOptional()
  @IsString()
  externalAdId?: string;
  @IsOptional()
  @IsString()
  externalAdSetId?: string;
  @IsOptional()
  @IsString()
  externalCampaignId?: string;
  @IsOptional()
  @IsString()
  fbclid?: string;
  @IsOptional()
  @IsString()
  gclid?: string;
  @IsOptional()
  @IsString()
  landingPage?: string;
  @IsOptional()
  @IsString()
  referrer?: string;
  @IsOptional()
  @IsString()
  utmCampaign?: string;
  @IsOptional()
  @IsString()
  utmContent?: string;
  @IsOptional()
  @IsString()
  utmMedium?: string;
  @IsOptional()
  @IsString()
  utmSource?: string;
  @IsOptional()
  @IsString()
  utmTerm?: string;
}

export class UpdateSourceAttributionRuleDto {
  @IsOptional()
  @IsIn([...ATTRIBUTION_DEDUPE_MODES])
  dedupeMode?: AttributionDedupeMode;

  @IsOptional()
  @IsIn([...SHARED_COST_ALLOCATION_METHODS])
  sharedCostMethod?: SharedCostAllocationMethod;
}

export class LinkEntitySourceDto extends AttributionInputDto {
  @IsIn([
    'LEAD',
    'CUSTOMER',
    'FINANCE_ORDER',
    'SALES_ORDER',
    'PLATFORM_PAYMENT_ORDER',
    'PLATFORM_CREDIT_TX',
  ])
  targetEntityType!:
    | 'LEAD'
    | 'CUSTOMER'
    | 'FINANCE_ORDER'
    | 'SALES_ORDER'
    | 'PLATFORM_PAYMENT_ORDER'
    | 'PLATFORM_CREDIT_TX';

  @IsUUID()
  targetEntityId!: string;

  @IsOptional()
  @IsString()
  trackingCode?: string;

  @IsOptional()
  @IsString()
  contentPublishLinkId?: string;

  @IsOptional()
  @IsUUID()
  autoPostId?: string;

  @IsOptional()
  @IsString()
  facebookPostId?: string;

  @IsOptional()
  @IsUUID()
  emailCampaignId?: string;

  @IsOptional()
  @IsUUID()
  landingPageId?: string;

  @IsOptional()
  @IsString()
  landingPageBlockId?: string;

  @IsOptional()
  @IsString()
  capturedAt?: string;
}

export class SourceAttributionSummaryQueryDto {
  @IsOptional()
  @IsIn(['today', '7d', '30d', 'month', 'year', 'custom'])
  preset?: string;

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @IsString()
  timeZone?: string;

  @IsOptional()
  @IsIn([...ATTRIBUTION_DEDUPE_MODES])
  dedupeMode?: AttributionDedupeMode;

  @IsOptional()
  @IsIn([...SHARED_COST_ALLOCATION_METHODS])
  sharedCostMethod?: SharedCostAllocationMethod;

  @IsOptional()
  take?: unknown;

  @IsOptional()
  skip?: unknown;

  @IsOptional()
  page?: unknown;

  @IsOptional()
  pageSize?: unknown;

  @IsOptional()
  limit?: unknown;

  @IsOptional()
  slice?: unknown;
}
