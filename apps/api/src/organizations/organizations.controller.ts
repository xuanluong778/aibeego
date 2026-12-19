import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { WorkspaceReadinessService } from './workspace-readiness.service';
import { VerticalTemplatePackService } from './vertical-template-pack.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import {
  RequirePermissions,
  RequirePermissionsEnforced,
} from '../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@Controller('organizations')
@UseGuards(JwtAuthGuard, TenantGuard)
export class OrganizationsController {
  constructor(
    private readonly service: OrganizationsService,
    private readonly readiness: WorkspaceReadinessService,
    private readonly verticalTemplates: VerticalTemplatePackService,
  ) {}

  @Get('readiness')
  getReadiness(@CurrentUser() user: AuthUser) {
    return this.readiness.evaluateWorkspaceReadiness(user.organizationId);
  }

  @Get('vertical-templates')
  listVerticalTemplates(@CurrentUser() user: AuthUser) {
    return this.verticalTemplates.listPacksForOrganization(user.organizationId);
  }

  @Post('vertical-templates/apply')
  @UseGuards(PermissionsGuard)
  @RequirePermissionsEnforced('settings.manage')
  applyVerticalTemplate(
    @CurrentUser() user: AuthUser,
    @Body() body: { packId?: string },
  ) {
    return this.verticalTemplates.applyPackAsDraft(user, body);
  }

  @Get('current')
  getCurrent(@CurrentUser() user: AuthUser) {
    return this.service.getCurrent(user.organizationId);
  }

  @Patch('current')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('settings.manage')
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateOrganizationDto) {
    return this.service.update(user.organizationId, dto);
  }

  @Get('branches')
  listBranches(@CurrentUser() user: AuthUser) {
    return this.service.listBranches(user.organizationId);
  }

  @Post('branches')
  @UseGuards(PermissionsGuard)
  @RequirePermissionsEnforced('settings.manage')
  createBranch(@CurrentUser() user: AuthUser, @Body() dto: CreateBranchDto) {
    return this.service.createBranch(user.organizationId, dto);
  }

  @Patch('branches/:id')
  @UseGuards(PermissionsGuard)
  @RequirePermissionsEnforced('settings.manage')
  updateBranch(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.service.updateBranch(user.organizationId, id, dto);
  }

  @Delete('branches/:id')
  @UseGuards(PermissionsGuard)
  @RequirePermissionsEnforced('settings.manage')
  deleteBranch(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteBranch(user.organizationId, id);
  }
}
