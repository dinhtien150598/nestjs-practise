import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { Cron, Interval, Timeout } from '@nestjs/schedule';
import { SchedulerRegistry } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * All three declarative schedulers plus the dynamic registry API:
 * - @Cron   — wall-clock expressions ("3 * * * * *" :03 of every minute,
 *             avoiding the :00 fleet-synchronised minute),
 * - @Interval — fixed-rate ticking,
 * - @Timeout — one-shot after boot,
 * - SchedulerRegistry — add/remove jobs at runtime.
 */
@Injectable()
export class SchedulesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulesService.name);
  private ticks = 0;

  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly events: EventEmitter2,
  ) {}

  /** Avoid :00/:30 — cron fires at :03 of every minute. */
  @Cron('3 * * * * *', { name: 'minute-mark', timeZone: 'Asia/Ho_Chi_Minh' })
  minuteMark(): void {
    this.logger.log('cron: minute mark (local Ho_Chi_Minh)');
  }

  @Interval('analytics-tick', 20_000)
  analyticsTick(): void {
    this.ticks += 1;
    // Self-produced local event — the event-emitter listener demo consumes it.
    this.events.emit('worker.tick', {
      ticks: this.ticks,
      at: new Date().toISOString(),
    });
  }

  @Timeout('boot-banner', 1_500)
  bootBanner(): void {
    this.logger.log('timeout: worker finished booting');
  }

  /** Dynamic scheduling — jobs registered (and removable) at runtime. */
  onApplicationBootstrap(): void {
    const dynamic = setInterval(() => {
      this.logger.log('dynamic interval (SchedulerRegistry-managed)');
    }, 30_000);
    this.schedulerRegistry.addInterval('dynamic-demo', dynamic);
    this.logger.log('registered dynamic interval "dynamic-demo"');
  }
}
