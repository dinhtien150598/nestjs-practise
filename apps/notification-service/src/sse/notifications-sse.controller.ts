import { Controller, Get, Sse, MessageEvent } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { interval, map, merge, Observable } from 'rxjs';

/**
 * Server-Sent Events — the one-way, auto-reconnecting sibling of the
 * websocket gateway. Browsers consume it with `new EventSource('/sse')`.
 * Feed: heartbeats every 15s + post/analytics events mirrored from the
 * in-process event bus (which the RMQ/Kafka handlers emit into).
 */
@ApiTags('sse')
@Controller()
export class NotificationsSseController {
  constructor(private readonly events: EventEmitter2) {}

  @Sse('sse')
  @ApiOperation({
    summary: 'Event stream (heartbeats + postCreated + analytics)',
  })
  stream(): Observable<MessageEvent> {
    const heartbeats = interval(15_000).pipe(
      map((): MessageEvent => ({
        data: { type: 'heartbeat', at: new Date().toISOString() },
      })),
    );

    const bus = new Observable<MessageEvent>((subscriber) => {
      const onPost = (payload: unknown): void => {
        subscriber.next({ data: { type: 'postCreated', payload } });
      };
      const onAnalytics = (payload: unknown): void => {
        subscriber.next({ data: { type: 'analytics', payload } });
      };
      this.events.on('notification.postCreated', onPost);
      this.events.on('notification.analytics', onAnalytics);
      return () => {
        this.events.off('notification.postCreated', onPost);
        this.events.off('notification.analytics', onAnalytics);
      };
    });

    return merge(heartbeats, bus);
  }

  /** Health surface for the RMQ api's NOTIFICATION_HEALTH probe. */
  @Get()
  root(): { status: string } {
    return { status: 'notification-service up' };
  }
}
