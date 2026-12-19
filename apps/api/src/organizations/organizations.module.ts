import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { WorkspaceReadinessService } from './workspace-readiness.service';
import { VerticalTemplatePackService } from './vertical-template-pack.service';

@Module({
  controllers: [OrganizationsController],
  providers: [OrganizationsService, WorkspaceReadinessService, VerticalTemplatePackService],
  exports: [OrganizationsService, WorkspaceReadinessService, VerticalTemplatePackService],
})
export class OrganizationsModule {}
