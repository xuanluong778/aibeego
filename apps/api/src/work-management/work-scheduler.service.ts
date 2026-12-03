import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { WorkOutboxService } from './work-outbox.service';
import { WorkInsightsService } from './work-insights.service';
import { WorkAssignmentService } from './work-assignment.service';
import { WorkIntegrationService } from './work-integration.service';
import { WorkReportService } from './work-report.service';
/** A scoped scheduler: does not activate unrelated module decorators or cron jobs. */
@Injectable()
export class WorkSchedulerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(WorkSchedulerService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private readonly buckets = new Map<string, number>();
  constructor(
    private readonly outbox: WorkOutboxService,
    private readonly insights: WorkInsightsService,
    private readonly assignment: WorkAssignmentService,
    private readonly integrations: WorkIntegrationService,
    private readonly reports: WorkReportService,
  ) {}
  onApplicationBootstrap() {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(), 30000);
    this.timer.unref();
    void this.tick();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }
  async tick(now = Date.now()) {
    if (this.running) return;
    this.running = true;
    try {
      await this.outbox.tick();
      const jobs: Array<[string, number, () => Promise<unknown>]> = [
        ['insights', 15, () => this.insights.cronReminders()],
        ['assignment', 5, () => this.assignment.scan()],
        ['integrations', 2, () => this.integrations.scan()],
        ['reports', 15, () => this.reports.scan()],
      ];
      for (const [key, minutes, run] of jobs) {
        const bucket = Math.floor(now / (minutes * 60000));
        if (this.buckets.get(key) === bucket) continue;
        this.buckets.set(key, bucket);
        try {
          await run();
        } catch {
          this.logger.warn('Work schedule deferred: ' + key);
        }
      }
    } catch {
      this.logger.warn('Work scheduler deferred; durable queue retained');
    } finally {
      this.running = false;
    }
  }
}
