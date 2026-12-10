import { Controller, Delete, Get, Param, ParseUUIDPipe, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RequirePermissionsEnforced } from '../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ClientIp } from '../common/decorators/client-ip.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { HrmDocumentsService } from './hrm-documents.service';

@Controller('hrm/documents')
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
export class HrmDocumentsController {
  constructor(private readonly documents: HrmDocumentsService) {}

  @Get(':id/download')
  @RequirePermissionsEnforced('hrm.document.read')
  async download(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.documents.download(user, id);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('Content-Length', String(result.size));
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
    return result.file;
  }

  @Delete(':id')
  @RequirePermissionsEnforced('hrm.document.write')
  archive(@CurrentUser() user: AuthUser, @Param('id') id: string, @ClientIp() ipAddress?: string) {
    return this.documents.archive(user.organizationId, id, {
      userId: user.id,
      ipAddress,
      auth: user,
    });
  }
}
