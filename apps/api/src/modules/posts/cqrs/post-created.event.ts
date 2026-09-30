import { postCreatedPayloadSchema } from '@app/contracts';

type PostCreatedPayload = ReturnType<typeof postCreatedPayloadSchema.parse>;

/**
 * CQRS domain event. `toPayload()` validates against the shared zod schema
 * from @app/contracts — the same contract the notification-service parses,
 * so a producer-side contract break fails HERE first.
 */
export class PostCreatedEvent {
  constructor(
    public readonly postId: string,
    public readonly authorId: string,
    public readonly title: string,
    public readonly slug: string,
    public readonly status: string,
  ) {}

  toPayload(): PostCreatedPayload {
    return postCreatedPayloadSchema.parse({
      postId: this.postId,
      authorId: this.authorId,
      title: this.title,
      slug: this.slug,
    });
  }
}
