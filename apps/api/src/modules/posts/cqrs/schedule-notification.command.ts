import { Injectable, Logger } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { PostCreatedEvent } from './post-created.event.js';

/** Emitted by the saga — the single orchestration point for notifications. */
export class SchedulePostNotificationCommand {
  constructor(public readonly event: PostCreatedEvent) {}
}

/**
 * P8 stub: logs what would be delivered. P9 replaces the body with a
 * RabbitMQ emit to notification-service (queue: notifications).
 */
@Injectable()
@CommandHandler(SchedulePostNotificationCommand)
export class SchedulePostNotificationHandler
  implements ICommandHandler<SchedulePostNotificationCommand, void>
{
  private readonly logger = new Logger(SchedulePostNotificationHandler.name);

  async execute(command: SchedulePostNotificationCommand): Promise<void> {
    this.logger.log(
      `would schedule notification for post "${command.event.slug}" (RMQ emit lands in P9)`,
    );
  }
}
