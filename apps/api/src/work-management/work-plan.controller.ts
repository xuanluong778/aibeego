import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsInt, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkContextGuard } from './work-context.guard';
import { WorkPlanService } from './work-plan.service';
export class WorkPlanDraftDto {
  @IsUUID() projectId!: string;
  @IsUUID() requestId!: string;
  @IsString() @MaxLength(2000) goal!: string;
}
export class WorkPlanVersionDto {
  @IsInt() @Min(1) expectedVersion!: number;
}
export class WorkPlanEditDto extends WorkPlanVersionDto {
  @IsArray() @ArrayMaxSize(20) tasks!: unknown[];
}
@Controller('work-management/plans')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkPlanController {
  constructor(private readonly plans: WorkPlanService) {}
  @Get() list(@CurrentUser() u: AuthUser, @Query('projectId') projectId: string) {
    return this.plans.list(u, projectId);
  }
  @Post() draft(@CurrentUser() u: AuthUser, @Body() d: WorkPlanDraftDto) {
    return this.plans.draft(u, d);
  }
  @Get(':id') get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.plans.get(u, id);
  }
  @Patch(':id') edit(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkPlanEditDto,
  ) {
    return this.plans.edit(u, id, d.expectedVersion, d.tasks);
  }
  @Post(':id/confirm') confirm(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkPlanVersionDto,
  ) {
    return this.plans.confirm(u, id, d.expectedVersion);
  }
  @Post(':id/cancel') cancel(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkPlanVersionDto,
  ) {
    return this.plans.cancel(u, id, d.expectedVersion);
  }
}
