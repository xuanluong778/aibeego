import { Body, Controller, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkContextGuard } from './work-context.guard';
import { WorkOperationsService } from './work-operations.service';
export class WorkReasonDto {
  @IsString() @MinLength(10) @MaxLength(1000) reason!: string;
}
export class WorkFlagsDto extends WorkReasonDto {
  @IsInt() @Min(0) expectedVersion!: number;
  @IsObject() flags!: Record<string, boolean>;
}
export class WorkJobsQueryDto {
  @IsOptional() @IsUUID() afterId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @IsOptional() @IsIn(['PENDING', 'PROCESSING', 'DONE', 'FAILED', 'CANCELLED']) status?: string;
}
export class WorkOrphansQueryDto {
  @IsOptional() @IsUUID() afterId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;
}
export class WorkRecoverOwnerDto extends WorkReasonDto {
  @IsUUID() newOwnerUserId!: string;
  @IsOptional() @IsInt() @Min(0) expectedVersion?: number;
  @IsOptional() @IsDateString() expectedUpdatedAt?: string;
}
@Controller('work-management/operations')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkOperationsController {
  constructor(private readonly service: WorkOperationsService) {}
  @Get() overview(@CurrentUser() u: AuthUser) {
    return this.service.overview(u);
  }
  @Patch('flags') flags(@CurrentUser() u: AuthUser, @Body() d: WorkFlagsDto) {
    return this.service.flags(u, d);
  }
  @Get('jobs') jobs(@CurrentUser() u: AuthUser, @Query() q: WorkJobsQueryDto) {
    return this.service.jobs(u, q);
  }
  @Post('jobs/:id/retry') retry(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkReasonDto,
  ) {
    return this.service.retry(u, id, d.reason);
  }
  @Get('orphans') orphans(@CurrentUser() u: AuthUser, @Query() q: WorkOrphansQueryDto) {
    return this.service.orphans(u, q);
  }
  @Post('tasks/:id/recover-owner') recoverTask(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkRecoverOwnerDto,
  ) {
    return this.service.recover(u, 'TASK', id, d);
  }
  @Post('projects/:id/recover-owner') recoverProject(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: WorkRecoverOwnerDto,
  ) {
    return this.service.recover(u, 'PROJECT', id, d);
  }
  @Get('export') async export(@CurrentUser() u: AuthUser, @Res() response: Response) {
    const file = await this.service.exportTasks(u);
    response.setHeader('Content-Type', file.contentType);
    response.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"');
    return response.send(file.body);
  }
}
