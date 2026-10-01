import { Injectable, Logger } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { PostEntity } from '@app/database';
import type { CreatePostDto } from '../dto/create-post.dto.js';
import { PostsService } from '../posts.service.js';
import { PostCreatedEvent } from './post-created.event.js';

/** Write-side input: everything the handler needs, nothing more. */
export class CreatePostCommand {
  constructor(
    public readonly dto: CreatePostDto,
    public readonly authorId: string,
  ) {}
}

@Injectable()
@CommandHandler(CreatePostCommand)
export class CreatePostHandler implements ICommandHandler<
  CreatePostCommand,
  PostEntity
> {
  private readonly logger = new Logger(CreatePostHandler.name);

  constructor(
    private readonly postsService: PostsService,
    private readonly eventBus: EventBus,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(command: CreatePostCommand): Promise<PostEntity> {
    const post = await this.postsService.create(command.dto, command.authorId);
    const event = new PostCreatedEvent(
      post.id,
      post.authorId,
      post.title,
      post.slug,
      post.status,
    );

    // CQRS EventBus -> every @EventsHandler(PostCreatedEvent) + sagas.
    this.eventBus.publish(event);
    // Local in-process broadcast (event-emitter) for listeners outside CQRS.
    this.eventEmitter.emit('post.created', event.toPayload());
    this.logger.log(`post created: ${post.slug}`);

    return post;
  }
}
