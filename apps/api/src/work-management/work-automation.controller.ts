import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsObject,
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
import { WorkAutomationService } from './work-automation.service';
export class SaveWorkRuleDto {
  @IsOptional() @IsUUID() id?: string;
  @IsOptional() @IsInt() @Min(1) expectedVersion?: number;
  @IsString() @MaxLength(120) name!: string;
  @IsBoolean() enabled!: boolean;
  @IsString() @MaxLength(40) trigger!: string;
  @IsObject() definition!: Record<string, unknown>;
}
export class DryRunWorkRuleDto {
  @IsUUID() taskId!: string;
  @IsObject() definition!: Record<string, unknown>;
}
@Controller('work-management/automation')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkAutomationController {
  constructor(private readonly service: WorkAutomationService) {}
  @Get() list(@CurrentUser() u: AuthUser) {
    return this.service.list(u);
  }
  @Post() save(@CurrentUser() u: AuthUser, @Body() d: SaveWorkRuleDto) {
    return this.service.save(u, d);
  }
  @Post('dry-run') dryRun(@CurrentUser() u: AuthUser, @Body() d: DryRunWorkRuleDto) {
    return this.service.dryRun(u, d.taskId, d.definition);
  }
}
