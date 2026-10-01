import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, IsPublic, PageOptionsDto } from '@app/common';
import type { CommentEntity, UserEntity } from '@app/database';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { CommentsService } from './comments.service.js';

@ApiTags('comments')
@Controller({ path: 'posts/:postId/comments' })
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  @IsPublic()
  @ApiOperation({ summary: 'Paged comments of a post (404 when post missing)' })
  @ApiOkResponse({ description: 'Comments with author' })
  findPage(
    @Param('postId', ParseUUIDPipe) postId: string,
    @Query() pageOptions: PageOptionsDto,
  ) {
    return this.commentsService.findPageByPost(postId, pageOptions);
  }

  @Post()
  @ApiOperation({ summary: 'Comment on a post' })
  @ApiCreatedResponse({ description: 'Created comment' })
  create(
    @Param('postId', ParseUUIDPipe) postId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() author: UserEntity,
  ): Promise<CommentEntity> {
    return this.commentsService.create(postId, author.id, dto.body);
  }
}
