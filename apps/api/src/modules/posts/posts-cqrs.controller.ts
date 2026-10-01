import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, IsPublic, PageDto, PageOptionsDto } from '@app/common';
import type { PostEntity, PostStatus, UserEntity } from '@app/database';
import { CreatePostDto } from './dto/create-post.dto.js';
import { CreatePostCommand } from './cqrs/create-post.command.js';
import { GetPostsQuery } from './cqrs/get-posts.query.js';

/**
 * The same posts domain exposed through CQRS buses — compare with
 * PostsController (plain service calls). Commands mutate via
 * CommandBus -> handler -> events; reads go through QueryBus.
 */
@ApiTags('posts-cqrs')
@Controller({ path: 'posts-cqrs' })
export class PostsCqrsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @IsPublic()
  @ApiOperation({ summary: 'GetPostsQuery through the QueryBus' })
  @ApiOkResponse({ description: 'Paged posts (read side)' })
  findPage(
    @Query() pageOptions: PageOptionsDto,
    @Query('status') status?: string,
  ): Promise<PageDto<PostEntity>> {
    return this.queryBus.execute(
      new GetPostsQuery(pageOptions, {
        status: (['draft', 'published', 'archived'] as const).includes(
          status as PostStatus,
        )
          ? (status as PostStatus)
          : undefined,
      }),
    );
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'CreatePostCommand through the CommandBus (publishes PostCreatedEvent)',
  })
  @ApiCreatedResponse({ description: 'Created post (write side + events)' })
  create(
    @Body() dto: CreatePostDto,
    @CurrentUser() author: UserEntity,
  ): Promise<PostEntity> {
    return this.commandBus.execute(new CreatePostCommand(dto, author.id));
  }
}
