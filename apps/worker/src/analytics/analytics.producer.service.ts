import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Interval } from '@nestjs/schedule';
import { EVENTS } from '@app/contracts';

/**
 * Kafka producer via the @nestjs/microservices ClientProxy
 * (producerOnlyMode — no consumer group is joined). Each emit publishes to
 * the analytics topic; notification-service consumes with a RegExp
 * /analytics\./ pattern.
 */
@Injectable()
export class AnalyticsProducer {
  private readonly logger = new Logger(AnalyticsProducer.name);

  constructor(@Inject('ANALYTICS_KAFKA') private readonly kafka: ClientProxy) {}

  @Interval('analytics-emit', 25_000)
  emitPageView(): void {
    const payload = {
      event: 'page-view',
      page: `/demo/page-${Math.ceil(Math.random() * 5)}`,
      occurredAt: new Date().toISOString(),
    };
    // Same gotcha as RMQ emit: cold Observable — subscription publishes.
    this.kafka.emit(EVENTS.ANALYTICS_PAGE_VIEW, payload).subscribe({
      error: (error: unknown) =>
        this.logger.error(
          `kafka emit failed: ${error instanceof Error ? error.message : String(error)}`,
        ),
    });
    this.logger.log(`kafka -> ${EVENTS.ANALYTICS_PAGE_VIEW} ${payload.page}`);
  }
}
