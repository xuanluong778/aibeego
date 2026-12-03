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
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkContextGuard } from './work-context.guard';
import { WorkReportService } from './work-report.service';
export class WorkReportQueryDto {
  @IsOptional() @IsIn(['DAY', 'WEEK']) period?: 'DAY' | 'WEEK';
  @IsOptional() @IsString() @MaxLength(80) timezone?: string;
  @IsOptional() @IsUUID() projectId?: string;
}
export class GenerateWorkReportDto extends WorkReportQueryDto {
  @IsUUID() requestId!: string;
}
export class WorkReportScheduleDto {
  @IsOptional() @IsUUID() id?: string;
  @IsOptional() @IsInt() @Min(1) expectedVersion?: number;
  @IsBoolean() enabled!: boolean;
  @IsIn(['DAY', 'WEEK']) period!: 'DAY' | 'WEEK';
  @IsString() @MaxLength(80) timezone!: string;
  @IsInt() @Min(0) @Max(23) sendHour!: number;
  @IsInt() @Min(0) @Max(6) weekDay!: number;
  @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) weekdays!: number[];
  @IsInt() @Min(0) @Max(23) quietStart!: number;
  @IsInt() @Min(0) @Max(23) quietEnd!: number;
  @IsArray() @ArrayMaxSize(20) @IsUUID('all', { each: true }) recipientUserIds!: string[];
}
@Controller('work-management/reports')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkReportController {
  constructor(private readonly reports: WorkReportService) {}
  @Get() list(@CurrentUser() u: AuthUser) {
    return this.reports.list(u);
  }
  @Get('facts') facts(@CurrentUser() u: AuthUser, @Query() q: WorkReportQueryDto) {
    return this.reports.facts(u, {
      period: q.period || 'DAY',
      timezone: q.timezone || 'Asia/Ho_Chi_Minh',
      projectId: q.projectId,
    });
  }
  @Get('schedules') schedules(@CurrentUser() u: AuthUser) {
    return this.reports.schedules(u);
  }
  @Post('schedules') schedule(@CurrentUser() u: AuthUser, @Body() d: WorkReportScheduleDto) {
    return this.reports.schedule(u, d);
  }
  @Post() generate(@CurrentUser() u: AuthUser, @Body() d: GenerateWorkReportDto) {
    return this.reports.generate(u, {
      period: d.period || 'DAY',
      timezone: d.timezone || 'Asia/Ho_Chi_Minh',
      projectId: d.projectId,
      requestId: d.requestId,
    });
  }
  @Get(':id') get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.reports.get(u, id);
  }
}
