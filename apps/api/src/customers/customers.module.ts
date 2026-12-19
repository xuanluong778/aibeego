import { Module } from '@nestjs/common';
import { CustomersController, ContactsLegacyController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomerOutboxService } from './customer-outbox.service';
import { CustomerClassificationService } from './customer-classification.service';

@Module({
  controllers: [CustomersController, ContactsLegacyController],
  providers: [CustomersService, CustomerOutboxService, CustomerClassificationService],
  exports: [CustomersService, CustomerOutboxService, CustomerClassificationService],
})
export class CustomersModule {}
