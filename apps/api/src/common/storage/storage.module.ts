import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MediaLifecycleService } from './media-lifecycle.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [
    {
      provide: StorageService,
      useFactory: () => new StorageService(),
    },
    {
      provide: MediaLifecycleService,
      useFactory: (storage: StorageService, prisma?: PrismaService) =>
        new MediaLifecycleService(storage, prisma),
      inject: [StorageService, { token: PrismaService, optional: true }],
    },
  ],
  exports: [StorageService, MediaLifecycleService],
})
export class StorageModule {}
