import {
  IsOptional,
  IsString,
  IsEmail,
  IsEnum,
  IsIn,
  IsUUID,
  IsArray,
  IsDateString,
  MinLength,
} from 'class-validator';
import { Gender } from '@marketingspa/database';
import {
  CUSTOMER_BARRIER_CODES,
  CUSTOMER_INTENT_CODES,
  CURRENT_OPPORTUNITY_STATES,
  ENGAGEMENT_STATES,
  PURCHASE_HISTORY_STATES,
  REACHABILITY_STATES,
  type CurrentOpportunityState,
  type CustomerBarrierCode,
  type CustomerIntentCode,
  type EngagementState,
  type PurchaseHistoryState,
  type ReachabilityState,
} from '@marketingspa/shared';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Transform } from 'class-transformer';

export class CreateCustomerDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsDateString()
  birthday?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsUUID()
  leadSourceId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class UpdateCustomerDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsDateString()
  birthday?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsUUID()
  leadSourceId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class CustomerQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  tag?: string;

  @IsOptional()
  @IsUUID()
  leadSourceId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;

  /** Canonical ingress source (crm_manual / funnel_form / zalo / …). */
  @IsOptional()
  @IsString()
  source?: string;

  /** Include E2E/test-tagged customers. Default hides them from live CRM. */
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  includeTest?: boolean;

  @IsOptional()
  @IsIn(PURCHASE_HISTORY_STATES)
  purchaseHistory?: PurchaseHistoryState;

  @IsOptional()
  @IsIn(CURRENT_OPPORTUNITY_STATES)
  currentOpportunity?: CurrentOpportunityState;

  @IsOptional()
  @IsIn(CUSTOMER_INTENT_CODES)
  intent?: CustomerIntentCode;

  @IsOptional()
  @IsIn(CUSTOMER_BARRIER_CODES)
  barrier?: CustomerBarrierCode;

  @IsOptional()
  @IsIn(ENGAGEMENT_STATES)
  engagement?: EngagementState;

  @IsOptional()
  @IsIn(REACHABILITY_STATES)
  reachability?: ReachabilityState;
}
