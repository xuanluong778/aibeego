import { Module } from '@nestjs/common';
import { AutomationController } from './automation.controller';
import { AutomationService } from './automation.service';
import { QuoteFollowUpService } from './quote-followup.service';
import { PostPurchaseCareService } from './post-purchase-care.service';
import { MessagingModule } from '../messaging/messaging.module';

@Module({
  imports: [MessagingModule],
  controllers: [AutomationController],
  providers: [AutomationService, QuoteFollowUpService, PostPurchaseCareService],
  exports: [AutomationService, QuoteFollowUpService, PostPurchaseCareService],
})
export class AutomationModule {}
