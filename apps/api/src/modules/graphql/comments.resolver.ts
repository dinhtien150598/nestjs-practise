import {
  Args,
  Context,
  Int,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { IsPublic, PageOptionsDto } from '@app/common';
import type { CommentEntity } from '@app/database';
import { CommentsService } from '../comments/comments.service.js';
import { CommentObject } from './blog.objects.js';
import type { DataLoaderRegistry } from './data-loader.registry.js';

@IsPublic()
@Resolver(() => CommentObject)
export class CommentsResolver {
  constructor(private readonly commentsService: CommentsService) {}

  @Query(() => [CommentObject], { name: 'comments' })
  async comments(
    @Args('postId') postId: string,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
  ) {
    const result = await this.commentsService.findPageByPost(
      postId,
      Object.assign(new PageOptionsDto(), { page, pageSize: 10 }),
    );
    return result.items;
  }

  /** Batches author loads across ALL comments in this response. */
  @ResolveField(() => Object, { name: 'author' })
  async author(
    @Parent() comment: CommentEntity,
    @Context('loaders') loaders: DataLoaderRegistry,
  ) {
    return loaders.authorLoader.load(comment.authorId);
  }
}
