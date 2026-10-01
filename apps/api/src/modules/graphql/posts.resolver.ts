import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
  Subscription,
} from '@nestjs/graphql';
import { Inject } from '@nestjs/common';
import { IsPublic, PageOptionsDto, type AuthenticatedUser } from '@app/common';
import type { PostEntity, PostStatus } from '@app/database';
import { PostsService } from '../posts/posts.service.js';
import { CurrentUserGraphql } from './current-user-graphql.decorator.js';
import type { DataLoaderRegistry } from './data-loader.registry.js';
import { PUB_SUB } from './pubsub.provider.js';
import { PostCreatedEventObject, PostObject } from './blog.objects.js';

const POST_CREATED = 'postCreated';

interface PubSubLike {
  asyncIterator(trigger: string): AsyncIterable<unknown>;
  publish(trigger: string, payload: unknown): void;
}

@Resolver(() => PostObject)
export class PostsResolver {
  constructor(
    private readonly postsService: PostsService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubLike,
  ) {}

  @IsPublic()
  @Query(() => [PostObject], { name: 'posts' })
  async posts(
    @Args('status', { nullable: true, type: () => String }) status?: string,
  ) {
    const page = await this.postsService.findPage(
      Object.assign(new PageOptionsDto(), { page: 1, pageSize: 20 }),
      {
        status: (['draft', 'published', 'archived'] as const).includes(
          status as PostStatus,
        )
          ? (status as PostStatus)
          : undefined,
      },
    );
    return page.items;
  }

  @IsPublic()
  @Query(() => PostObject, { name: 'post', nullable: true })
  async post(@Args('slug') slug: string) {
    return this.postsService.findBySlug(slug);
  }

  /** N+1 killer: one batched query per unique set of authors. */
  @ResolveField(() => Object, { name: 'author', nullable: true })
  async author(
    @Parent() post: PostEntity,
    @Context('loaders') loaders: DataLoaderRegistry,
  ) {
    return loaders.authorLoader.load(post.authorId);
  }

  @Mutation(() => PostObject, { name: 'createPost' })
  async createPost(
    @Args('title') title: string,
    @Args('content') content: string,
    @CurrentUserGraphql() user: AuthenticatedUser,
  ): Promise<PostEntity> {
    const post = await this.postsService.create(
      { title, content, status: 'published' },
      user.id,
    );
    // Publish to the postCreated subscription.
    this.pubSub.publish(POST_CREATED, {
      [POST_CREATED]: { postId: post.id, title: post.title, slug: post.slug },
    } as never);
    return post;
  }

  @Subscription(() => PostCreatedEventObject, {
    name: POST_CREATED,
    resolve: (payload: Record<string, unknown>) => payload[POST_CREATED],
  })
  postCreated() {
    return this.pubSub.asyncIterator(POST_CREATED);
  }
}
