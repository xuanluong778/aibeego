import { AuthMailService } from '../auth/auth-mail.service';
import { WorkInvitationMailService } from './work-invitation-mail.service';
import { Module } from '@nestjs/common';
import { WorkManagementController } from './work-management.controller';
import { WorkManagementService } from './work-management.service';
import { WorkCollabService } from './work-collab.service';
import { WorkInsightsService } from './work-insights.service';
import { WorkManagementSchemaService } from './work-management-schema.service';
import { WorkWorkspaceService } from './work-workspace.service';
import { WorkWorkspaceController } from './work-workspace.controller';
import { WorkContextGuard } from './work-context.guard';
import { WorkInboxService } from './work-inbox.service';
import { EventsModule } from '../events/events.module';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [EventsModule, BillingModule],
  controllers: [WorkManagementController, WorkWorkspaceController],
  providers: [
    AuthMailService,
    WorkInvitationMailService,
    WorkInboxService,
    WorkWorkspaceService,
    WorkContextGuard,
    WorkManagementService,
    WorkCollabService,
    WorkInsightsService,
    WorkManagementSchemaService,
  ],
  exports: [WorkManagementService, WorkCollabService, WorkInsightsService],
})
export class WorkManagementModule {}
