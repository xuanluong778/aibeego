import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { PlatformAdminGuard } from '../common/guards/platform-admin.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { AdminGiftsService } from './admin-gifts.service';

@Controller('admin/organizations/:organizationId/gifts')
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
export class AdminGiftsController {
  constructor(private readonly gifts: AdminGiftsService) {}
  @Get() bootstrap(@CurrentUser() actor: AuthUser, @Param('organizationId') id: string) {
    return this.gifts.bootstrap(actor, id);
  }
  @Post('preview')
  @HttpCode(200)
  preview(
    @CurrentUser() actor: AuthUser,
    @Param('organizationId') id: string,
    @Body() input: unknown,
  ) {
    return this.gifts.preview(actor, id, input);
  }
  @Post('confirm')
  @HttpCode(201)
  confirm(
    @CurrentUser() actor: AuthUser,
    @Param('organizationId') id: string,
    @Body() input: unknown,
  ) {
    return this.gifts.confirm(actor, id, input);
  }
  @Post(':giftId/revoke')
  @HttpCode(200)
  revoke(
    @CurrentUser() actor: AuthUser,
    @Param('organizationId') id: string,
    @Param('giftId') giftId: string,
    @Body() input: unknown,
  ) {
    return this.gifts.revoke(actor, id, giftId, input);
  }
}
