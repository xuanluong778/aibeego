import {
  Body,
  ForbiddenException,
  NotFoundException,
  Controller,
  Delete,
  Get,
  Optional,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkWorkspaceService } from './work-workspace.service';
import { WorkContextGuard } from './work-context.guard';
import { InviteWorkMemberDto } from './dto/work-workspace.dto';
import { WorkInboxService } from './work-inbox.service';
import { WorkInsightsService } from './work-insights.service';
import { WorkManagementService } from './work-management.service';
import { SkipSubscription } from '../common/decorators/skip-subscription.decorator';
import { BillingService } from '../billing/billing.service';
import { vnDateString, WORK_TZ } from './work-metrics';

@Controller('work-workspaces')
@UseGuards(JwtAuthGuard)
export class WorkWorkspaceController {
  constructor(
    private readonly service: WorkWorkspaceService,
    private readonly inbox: WorkInboxService,
    private readonly insights: WorkInsightsService,
    private readonly work: WorkManagementService,
    @Optional() private readonly billing?: BillingService,
  ) {}
  @Get('roster')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  roster(@CurrentUser() user: AuthUser, @Query('taskId') taskId?: string) {
    return this.service.roster(user, taskId);
  }
  @Get('projects')
  @SkipSubscription()
  async projects(
    @CurrentUser() user: AuthUser,
    @Query('includeArchived') includeArchived?: string,
  ) {
    const result = [];
    for (const context of await this.service.contexts(user)) {
      try {
        const actor = await this.service.resolveContext(user, context.id);
        if (
          this.billing &&
          !(await this.billing.isFeatureAllowedForOrg(context.id, '/work-management'))
        )
          continue;
        result.push(...(await this.work.listProjects(context.id, actor, includeArchived === '1')));
      } catch (error) {
        if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
          throw error;
      }
    }
    return result;
  }
  @Get('my-work')
  @SkipSubscription()
  async myWork(@CurrentUser() user: AuthUser) {
    const buckets: Record<string, unknown[]> = {
      today: [],
      upcoming: [],
      overdue: [],
      inProgress: [],
      pendingReview: [],
      done: [],
      assignedByMe: [],
    };
    let today = vnDateString(),
      timezone = WORK_TZ;
    for (const context of await this.service.contexts(user)) {
      try {
        const actor = await this.service.resolveContext(user, context.id);
        if (
          this.billing &&
          !(await this.billing.isFeatureAllowedForOrg(context.id, '/work-management'))
        )
          continue;
        const result = await this.insights.myWork(context.id, actor);
        today = result.today;
        timezone = result.timezone;
        for (const [key, items] of Object.entries(result.buckets))
          (buckets[key] ||= []).push(...items);
      } catch (error) {
        if (!(error instanceof ForbiddenException || error instanceof NotFoundException))
          throw error;
      }
    }
    return {
      today,
      timezone,
      buckets,
      counts: Object.fromEntries(Object.entries(buckets).map(([key, rows]) => [key, rows.length])),
    };
  }
  @Get('inbox') @SkipSubscription() inboxList(
    @CurrentUser() user: AuthUser,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.inbox.list(user, {
      cursor,
      limit: limit === undefined ? undefined : Number(limit),
      organizationId,
    });
  }
  @Patch('inbox/read-all') @SkipSubscription() markAllRead(
    @CurrentUser() user: AuthUser,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.inbox.markAllRead(user, organizationId);
  }
  @Patch('inbox/:id/read') @SkipSubscription() markRead(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.inbox.markRead(user, id);
  }
  @Get() @SkipSubscription() contexts(@CurrentUser() user: AuthUser) {
    return this.service.contexts(user);
  }
  @Get('invitations') @SkipSubscription() invitations(@CurrentUser() user: AuthUser) {
    return this.service.invitations(user);
  }
  @Post('invitations/:id/accept') @SkipSubscription() accept(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.service.accept(user, id);
  }
  @Post('invitations')
  @UseGuards(WorkContextGuard)
  invite(@CurrentUser() user: AuthUser, @Body() dto: InviteWorkMemberDto) {
    return this.service.invite(user, dto);
  }
  @Delete('invitations/:id')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  revoke(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.revoke(user, id);
  }
  @Patch('members/:userId/restore')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  restoreMember(@CurrentUser() user: AuthUser, @Param('userId') userId: string) {
    return this.service.restoreMember(user, userId);
  }
  @Delete('members/:userId')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  revokeMember(@CurrentUser() user: AuthUser, @Param('userId') userId: string) {
    return this.service.revokeMember(user, userId);
  }
  @Get('capacity')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  capacity(@CurrentUser() user: AuthUser) {
    return this.service.capacity(user);
  }
  @Post('invitations/:id/decline')
  @SkipSubscription()
  decline(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.decline(user, id);
  }
  @Get('context')
  @UseGuards(WorkContextGuard)
  @SkipSubscription()
  context(@CurrentUser() user: AuthUser) {
    return user;
  }
}
