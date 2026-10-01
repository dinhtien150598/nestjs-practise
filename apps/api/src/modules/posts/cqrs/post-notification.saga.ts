import { Injectable } from '@nestjs/common';
import { Saga, type IEvent } from '@nestjs/cqrs';
import type { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { SchedulePostNotificationCommand } from './schedule-notification.command.js';
import { PostCreatedEvent } from './post-created.event.js';

/**
 * Saga = the orchestration layer: it OBSERVES the event stream and emits
 * follow-up COMMANDS. Handlers stay dumb; flows live here, testable in
 * isolation with a cold observable.
 *
 * @nestjs/cqrs discovers sagas by scanning provider instances for
 * `@Saga()`-decorated PROPERTIES — hence the class shape (not a bare
 * exported function).
 */
@Injectable()
export class PostsSagas {
  @Saga()
  postNotification = (events$: Observable<IEvent>): Observable<unknown> =>
    events$.pipe(
      filter(
        (event): event is PostCreatedEvent => event instanceof PostCreatedEvent,
      ),
      filter((event) => event.status === 'published'),
      map((event) => new SchedulePostNotificationCommand(event)),
    );
}
