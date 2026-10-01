import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { EventBus, QueryBus } from '@nestjs/cqrs';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CreatePostCommand, CreatePostHandler } from './create-post.command.js';
import type { CreatePostDto } from '../dto/create-post.dto.js';
import type { PostEntity } from '@app/database';

/**
 * Unit spec for the CQRS write side — PostsService is faked, the real
 * assertions are on side effects: EventBus.publish + event-emitter bridge.
 */
describe('CreatePostHandler', () => {
  let handler: CreatePostHandler;
  let postsService: { create: ReturnType<typeof vi.fn> };
  let eventBus: { publish: ReturnType<typeof vi.fn> };
  let eventEmitter: { emit: ReturnType<typeof vi.fn> };

  const dto: CreatePostDto = {
    title: 'CQRS post',
    content: 'Written through the command bus.',
    status: 'published',
  };

  // Contracts schemas require real UUIDs — fake ids fail validation by design.
  const POST_ID = randomUUID();
  const AUTHOR_ID = randomUUID();

  const post = {
    id: POST_ID,
    authorId: AUTHOR_ID,
    title: 'CQRS post',
    slug: 'cqrs-post',
    status: 'published',
  } as unknown as PostEntity;

  beforeEach(() => {
    postsService = { create: vi.fn().mockResolvedValue(post) };
    eventBus = { publish: vi.fn() };
    eventEmitter = { emit: vi.fn() };
    void QueryBus;
    handler = new CreatePostHandler(
      postsService as never,
      eventBus as unknown as EventBus,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  it('creates the post via the service', async () => {
    const result = await handler.execute(new CreatePostCommand(dto, AUTHOR_ID));
    expect(postsService.create).toHaveBeenCalledWith(dto, AUTHOR_ID);
    expect(result).toBe(post);
  });

  it('publishes PostCreatedEvent and bridges to event-emitter with a valid contract payload', async () => {
    await handler.execute(new CreatePostCommand(dto, AUTHOR_ID));

    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const event = eventBus.publish.mock.calls[0]![0] as {
      toPayload(): unknown;
    };
    // toPayload() runs the @app/contracts zod schema — a contract break fails here.
    expect(event.toPayload()).toMatchObject({
      postId: POST_ID,
      authorId: AUTHOR_ID,
      slug: 'cqrs-post',
    });

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'post.created',
      expect.objectContaining({ slug: 'cqrs-post' }),
    );
  });
});
