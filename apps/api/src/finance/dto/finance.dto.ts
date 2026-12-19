import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus, PaymentMethod, PaymentStatus, ExpenseCategory } from '@marketingspa/database';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class OrderItemDto {
  @IsOptional()
  @IsUUID()
  serviceId?: string;

  @IsString()
  name!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @Type(() => Number)
  unitPrice!: number;
}

export class CreateOrderDto {
  @IsUUID()
  customerId!: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @IsOptional()
  @Type(() => Number)
  discount?: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  leadId?: string;
}

export class CreatePaymentDto {
  @IsUUID()
  orderId!: string;

  @Type(() => Number)
  amount!: number;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}

export class CreateExpenseDto {
  @IsEnum(ExpenseCategory)
  category!: ExpenseCategory;

  @IsString()
  description!: string;

  @Type(() => Number)
  @IsNumber()
  amount!: number;

  @IsDateString()
  expenseDate!: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  adCampaignId?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateExpenseDto {
  @IsOptional()
  @IsEnum(ExpenseCategory)
  category?: ExpenseCategory;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  amount?: number;

  @IsOptional()
  @IsDateString()
  expenseDate?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  adCampaignId?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class FinanceQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  orderStatus?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsEnum(ExpenseCategory)
  expenseCategory?: ExpenseCategory;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsUUID()
  customerId?: string;
}

export class DashboardQueryDto {
  @IsOptional()
  @IsEnum(['day', 'week', 'month'])
  period?: 'day' | 'week' | 'month';

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class NormalizeTransactionEventsDto {
  @IsIn(['FINANCE_ORDER', 'SALES_ORDER', 'PLATFORM_PAYMENT_ORDER', 'PLATFORM_CREDIT_TX'])
  sourceModel!: 'FINANCE_ORDER' | 'SALES_ORDER' | 'PLATFORM_PAYMENT_ORDER' | 'PLATFORM_CREDIT_TX';

  @IsUUID()
  entityId!: string;

  @IsOptional()
  @IsBoolean()
  persist?: boolean;
}

export class TransactionEventsQueryDto {
  @IsOptional()
  @IsIn(['CUSTOMER_COMMERCE', 'PLATFORM_BILLING'])
  domain?: 'CUSTOMER_COMMERCE' | 'PLATFORM_BILLING';

  @IsOptional()
  @IsBoolean()
  includePlatformBilling?: boolean;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  leadId?: string;

  @IsOptional()
  @IsString()
  eventType?: string;

  @IsOptional()
  @IsBoolean()
  isCod?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}

export class MetricsContractQueryDto {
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
