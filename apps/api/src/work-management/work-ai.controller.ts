import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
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
import { WorkAiService } from './work-ai.service';
export class WorkAiPolicyDto {
  @IsInt() @Min(0) expectedVersion!: number;
  @IsBoolean() enabled!: boolean;
  @IsInt() @Min(0) @Max(10000000) monthlyCredits!: number;
  @IsInt() @Min(0) @Max(10000000) memberMonthlyCredits!: number;
  @IsArray() @ArrayMaxSize(100) @IsUUID('all', { each: true }) approvedUserIds!: string[];
}
export class WorkAiAssistDto {
  @IsUUID() taskId!: string;
  @IsUUID() requestId!: string;
  @IsString() @MaxLength(2000) prompt!: string;
}
@Controller('work-management/ai')
@UseGuards(JwtAuthGuard, WorkContextGuard, TenantGuard)
export class WorkAiController {
  constructor(private readonly ai: WorkAiService) {}
  @Get('policy') status(@CurrentUser() u: AuthUser) {
    return this.ai.status(u);
  }
  @Patch('policy') configure(@CurrentUser() u: AuthUser, @Body() d: WorkAiPolicyDto) {
    return this.ai.configure(u, d);
  }
  @Post('assist') assist(@CurrentUser() u: AuthUser, @Body() d: WorkAiAssistDto) {
    return this.ai.assist(u, d);
  }
}
