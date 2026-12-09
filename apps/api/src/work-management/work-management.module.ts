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
import { WorkResponsibilityService } from './work-responsibility.service';
import { WorkOutboxService } from './work-outbox.service';
import { WorkLifecycleService } from './work-lifecycle.service';
import { WorkTemplateService } from './work-template.service';
import { WorkAutomationService } from './work-automation.service';
import { WorkAutomationController } from './work-automation.controller';
import { WorkAiService } from './work-ai.service';
import { WorkAiController } from './work-ai.controller';
import { WorkPlanService } from './work-plan.service';
import { WorkPlanController } from './work-plan.controller';
import { WorkAssignmentService } from './work-assignment.service';
import { WorkAssignmentController } from './work-assignment.controller';
import { WorkIntegrationService } from './work-integration.service';
import { WorkIntegrationController } from './work-integration.controller';
import { WorkReportService } from './work-report.service';
import { WorkReportController } from './work-report.controller';
import { WorkOperationsService } from './work-operations.service';
import { WorkOperationsController } from './work-operations.controller';
import { WorkSchedulerService } from './work-scheduler.service';
import { WorkInboxService } from './work-inbox.service';
import { EventsModule } from '../events/events.module';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [EventsModule, BillingModule],
  controllers: [
    WorkManagementController,
    WorkWorkspaceController,
    WorkAutomationController,
    WorkAiController,
    WorkPlanController,
    WorkAssignmentController,
    WorkIntegrationController,
    WorkReportController,
    WorkOperationsController,
  ],
  providers: [
    AuthMailService,
    WorkInvitationMailService,
    WorkInboxService,
    WorkWorkspaceService,
    WorkContextGuard,
    WorkResponsibilityService,
    WorkOutboxService,
    WorkLifecycleService,
    WorkTemplateService,
    WorkAutomationService,
    WorkAiService,
    WorkPlanService,
    WorkAssignmentService,
    WorkIntegrationService,
    WorkReportService,
    WorkOperationsService,
    WorkSchedulerService,
    WorkManagementService,
    WorkCollabService,
    WorkInsightsService,
    WorkManagementSchemaService,
  ],
  exports: [
    WorkManagementService,
    WorkCollabService,
    WorkInsightsService,
    WorkOutboxService,
    WorkWorkspaceService,
  ],
})
export class WorkManagementModule {}
