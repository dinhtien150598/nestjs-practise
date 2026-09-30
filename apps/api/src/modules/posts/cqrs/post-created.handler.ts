import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { PostCreatedEvent } from './post-created.event.js';

/**
 * In-process side effects for post creation (audit trail, cache busting…).
 * Cross-service delivery goes through the saga -> command -> transport.
 */
@Injectable()
@EventsHandler(PostCreatedEvent)
export class PostCreatedEventHandler implements IEventHandler<PostCreatedEvent> {
  private readonly logger = new Logger(PostCreatedEventHandler.name);

  handle(event: PostCreatedEvent): void {
    this.logger.log(`event handled: post "${event.slug}" by ${event.authorId}`);
  }
}
