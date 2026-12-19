import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { TransactionEventsService } from './transaction-events.service';
import { ReportingContractService } from './reporting-contract.service';
import { AttributionModule } from '../attribution/attribution.module';
import { CrmModule } from '../crm/crm.module';
import { EventsModule } from '../events/events.module';
import { AutomationModule } from '../automation/automation.module';

@Module({
  imports: [AttributionModule, CrmModule, EventsModule, AutomationModule],
  controllers: [FinanceController],
  providers: [FinanceService, TransactionEventsService, ReportingContractService],
  exports: [FinanceService, TransactionEventsService, ReportingContractService],
})
export class FinanceModule {}
