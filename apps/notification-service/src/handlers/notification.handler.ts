import { Controller, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { MESSAGE_PATTERNS } from '@app/contracts';
import type { PageViewPayload, PostCreatedPayload } from '@app/contracts';
import { NotificationsGateway } from '../gateways/notifications.gateway.js';

/**
 * Microservice handlers served over RabbitMQ (@MessagePattern/@EventPattern)
 * and Kafka (@EventPattern with a RegExp — matched against the topic/pattern
 * key, a Nest 12 addition for Kafka).
 */
@Controller()
export class NotificationHandler {
  private readonly logger = new Logger(NotificationHandler.name);

  constructor(
    private readonly gateway: NotificationsGateway,
    private readonly events: EventEmitter2, // feeds the SSE stream
  ) {}

  /** Request/response over RMQ — api calls this before/while streaming. */
  @MessagePattern(MESSAGE_PATTERNS.NOTIFICATION_HEALTH)
  health(): { status: string; subscribers: number } {
    return {
      status: 'ok',
      subscribers: this.gateway.connectedClients,
    };
  }

  /** Fire-and-forget: fan a new post out to every connected websocket + SSE client. */
  @EventPattern('blog.post.created')
  postCreated(@Payload() payload: PostCreatedPayload): void {
    this.logger.log(`RMQ event received: post "${payload.slug}"`);
    this.gateway.broadcast('postCreated', payload);
    this.events.emit('notification.postCreated', payload);
  }

  /**
   * RegExp pattern (Nest 12): matches every analytics.* event arriving on
   * the Kafka topic from the worker's producer.
   */
  @EventPattern(/^analytics\./)
  analytics(@Payload() payload: PageViewPayload & { event?: string }): void {
    this.gateway.broadcast('analytics', {
      event: payload.event ?? 'page-view',
      page: payload.page,
      occurredAt: payload.occurredAt,
    });
    this.events.emit('notification.analytics', payload);
  }
}
