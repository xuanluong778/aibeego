import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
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
import { WorkAssignmentService } from './work-assignment.service';
export class AssignmentProfileDto {
  @IsUUID() employeeId!: string;
  @IsInt() @Min(0) expectedVersion!: number;
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) skills!: string[];
  @IsInt() @Min(0) @Max(525600) capacityMinutes!: number;
  @IsInt() @Min(1) @Max(100) maxActiveTasks!: number;
  @IsBoolean() available!: boolean;
  @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) weekdays!: number[];
  @IsInt() @Min(0) @Max(23) startHour!: number;
  @IsInt() @Min(1) @Max(24) endHour!: number;
  @IsString() @MaxLength(80) timezone!: string;
  @IsOptional() @IsString() awayUntil?: string | null;
}
export class AssignmentPolicyDto {
  @IsInt() @Min(0) expectedVersion!: number;
  @IsBoolean() enabled!: boolean;
  @IsArray() @ArrayMaxSize(100) @IsUUID('all', { each: true }) employeeIds!: string[];
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) requiredSkills!: string[];
  @IsInt() @Min(1) @Max(10080) defaultEstimateMinutes!: number;
}
export class ApplyAssignmentDto {
  @IsUUID() employeeId!: string;
  @IsInt() @Min(0) expectedVersion!: number;
}
@Controller('work-management/assignment')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkAssignmentController {
  constructor(private readonly service: WorkAssignmentService) {}
  @Get('settings') settings(@CurrentUser() u: AuthUser) {
    return this.service.settings(u);
  }
  @Patch('profile') profile(@CurrentUser() u: AuthUser, @Body() d: AssignmentProfileDto) {
    return this.service.profile(u, d);
  }
  @Patch('policy') policy(@CurrentUser() u: AuthUser, @Body() d: AssignmentPolicyDto) {
    return this.service.policy(u, d);
  }
  @Get('tasks/:id') suggestions(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.service.recommendations(u, id);
  }
  @Post('tasks/:id') assign(
    @CurrentUser() u: AuthUser,
    @Param('id') id: string,
    @Body() d: ApplyAssignmentDto,
  ) {
    return this.service.assign(u, id, d);
  }
}
