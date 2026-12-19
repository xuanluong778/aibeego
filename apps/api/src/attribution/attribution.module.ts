import { Module } from '@nestjs/common';
import { AttributionController } from './attribution.controller';
import { AttributionService } from './attribution.service';
import { AttributionDashboardService } from './attribution-dashboard.service';
import { OfflineConversionService } from './offline-conversion.service';
import { AttributionHooksService } from './attribution-hooks.service';
import { SourceAttributionService } from './source-attribution.service';

@Module({
  controllers: [AttributionController],
  providers: [
    AttributionService,
    AttributionDashboardService,
    OfflineConversionService,
    AttributionHooksService,
    SourceAttributionService,
  ],
  exports: [
    AttributionService,
    AttributionHooksService,
    OfflineConversionService,
    AttributionDashboardService,
    SourceAttributionService,
  ],
})
export class AttributionModule {}
