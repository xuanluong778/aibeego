import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlatformAdminController } from './platform-admin.controller';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformAdminOpsService } from './platform-admin-ops.service';
import { CreditCostsAdminController } from './credit-costs-admin.controller';
import { CreditCostsAdminService } from './credit-costs-admin.service';
import { AdminGiftsController } from './admin-gifts.controller';
import { AdminGiftsService } from './admin-gifts.service';

@Module({
  imports: [AuthModule],
  controllers: [PlatformAdminController, CreditCostsAdminController, AdminGiftsController],
  providers: [
    PlatformAdminService,
    PlatformAdminOpsService,
    CreditCostsAdminService,
    AdminGiftsService,
  ],
})
export class PlatformAdminModule {}
