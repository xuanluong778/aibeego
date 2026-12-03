import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkContextGuard } from './work-context.guard';
import { WorkIntegrationService } from './work-integration.service';
export class IntegrationPreviewDto {
  @IsIn(['LEAD_CREATED', 'LEAD_STATUS_CHANGED', 'SALES_PAYMENT_RECORDED']) trigger!: string;
  @IsUUID() templateId!: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  statuses!: string[];
  @IsUUID() auditEventId!: string;
}
export class IntegrationSaveDto {
  @IsOptional() @IsUUID() id?: string;
  @IsOptional() @IsInt() @Min(1) expectedVersion?: number;
  @IsString() @MaxLength(120) name!: string;
  @IsIn(['LEAD_CREATED', 'LEAD_STATUS_CHANGED', 'SALES_PAYMENT_RECORDED']) trigger!: string;
  @IsUUID() templateId!: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  statuses!: string[];
  @IsBoolean() enabled!: boolean;
}
@Controller('work-management/integrations')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkIntegrationController {
  constructor(private readonly service: WorkIntegrationService) {}
  @Get() list(@CurrentUser() u: AuthUser) {
    return this.service.list(u);
  }
  @Get('events') events(@CurrentUser() u: AuthUser, @Query('trigger') trigger: string) {
    return this.service.recentEvents(u, trigger);
  }
  @Post() save(@CurrentUser() u: AuthUser, @Body() d: IntegrationSaveDto) {
    return this.service.save(u, d);
  }
  @Post('dry-run') dry(@CurrentUser() u: AuthUser, @Body() d: IntegrationPreviewDto) {
    return this.service.dryRun(u, d);
  }
  @Get('tasks/:id') sources(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.service.taskSources(u, id);
  }
}
