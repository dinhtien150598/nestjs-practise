import { Inject, Injectable, Logger } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, type Observable } from 'rxjs';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { EVENTS } from '@app/contracts';
import type { PostCreatedEvent } from './post-created.event.js';

/** Emitted by the saga — the single orchestration point for notifications. */
export class SchedulePostNotificationCommand {
  constructor(public readonly event: PostCreatedEvent) {}
}

/**
 * Fans the domain event out over RabbitMQ (notification-service consumes).
 * `emit` = fire-and-forget: the broker owns durability (durable queue,
 * handler acks after processing). The ClientProxy is lazy — first emit
 * opens the AMQP connection.
 */
@Injectable()
@CommandHandler(SchedulePostNotificationCommand)
export class SchedulePostNotificationHandler implements ICommandHandler<
  SchedulePostNotificationCommand,
  void
> {
  private readonly logger = new Logger(SchedulePostNotificationHandler.name);

  constructor(
    @Inject('NOTIFICATIONS_RMQ') private readonly rmq: ClientProxy,
    @InjectQueue('email') private readonly emailQueue: Queue,
  ) {}

  async execute(command: SchedulePostNotificationCommand): Promise<void> {
    const payload = command.event.toPayload();

    // Queue the notification email for the worker (retries + backoff live
    // on the job, not in this handler).
    const job = await this.emailQueue.add(
      'post-created-email',
      {
        to: 'reader@nest.local',
        subject: `New post: ${payload.title}`,
        body: `A new post was just published: /blog/${payload.slug}`,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2_000 },
        removeOnComplete: 50,
      },
    );
    this.logger.log(`email job queued: ${String(job.id)}`);

    // CLASSIC GOTCHA: `emit()` returns a cold Observable — without a
    // subscription NOTHING is published. Always subscribe (and log failures).
    const publish: Observable<void> = this.rmq.emit(
      EVENTS.POST_CREATED,
      payload,
    );
    publish
      .pipe(
        catchError((error: unknown) => {
          this.logger.error(
            `RMQ emit failed for "${payload.slug}": ${error instanceof Error ? error.message : String(error)}`,
          );
          return [];
        }),
      )
      .subscribe();
    this.logger.log(
      `emitted ${EVENTS.POST_CREATED} for "${payload.slug}" over RMQ`,
    );
  }
}
