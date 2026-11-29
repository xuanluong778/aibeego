import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module';
import { AccountResourceService } from './services/account-resource.service';
import { AccountResourceInterceptor } from './interceptors/account-resource.interceptor';
@Module({
  imports: [PrismaModule],
  providers: [
    AccountResourceService,
    { provide: APP_INTERCEPTOR, useClass: AccountResourceInterceptor },
  ],
  exports: [AccountResourceService],
})
export class AccountResourceModule {}
