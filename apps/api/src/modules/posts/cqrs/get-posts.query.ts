import { Injectable } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import type { PageDto, PageOptionsDto } from '@app/common';
import type { PostEntity, PostStatus } from '@app/database';
import { PostsService } from '../posts.service.js';

/** Read-side input — queries never mutate. */
export class GetPostsQuery {
  constructor(
    public readonly pageOptions: PageOptionsDto,
    public readonly filters: { status?: PostStatus } = {},
  ) {}
}

@Injectable()
@QueryHandler(GetPostsQuery)
export class GetPostsHandler implements IQueryHandler<
  GetPostsQuery,
  PageDto<PostEntity>
> {
  constructor(private readonly postsService: PostsService) {}

  execute(query: GetPostsQuery): Promise<PageDto<PostEntity>> {
    return this.postsService.findPage(query.pageOptions, query.filters);
  }
}
