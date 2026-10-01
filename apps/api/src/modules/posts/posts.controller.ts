import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, IsPublic, PageDto, PageOptionsDto } from '@app/common';
import type { PostEntity, PostStatus, UserEntity } from '@app/database';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostsService } from './posts.service.js';

@ApiTags('posts')
@Controller({ path: 'posts' })
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @IsPublic()
  @ApiOperation({
    summary: 'Paged posts (filter: status, authorId; search by title)',
  })
  @ApiOkResponse({ description: 'Posts with author + tags' })
  findPage(
    @Query() pageOptions: PageOptionsDto,
    @Query('status') status?: string,
  ): Promise<PageDto<PostEntity>> {
    return this.postsService.findPage(pageOptions, {
      status: (['draft', 'published', 'archived'] as const).includes(
        status as PostStatus,
      )
        ? (status as PostStatus)
        : undefined,
    });
  }

  @Get(':slug')
  @IsPublic()
  @ApiOperation({ summary: 'Post by slug with author + tags' })
  @ApiOkResponse({ description: 'Post detail' })
  async findBySlug(@Param('slug') slug: string): Promise<PostEntity> {
    const post = await this.postsService.findBySlug(slug);
    if (!post) throw new NotFoundException(`Post "${slug}" not found`);
    return post;
  }

  @Post()
  @ApiOperation({ summary: 'Create post (cascade-creates tags)' })
  @ApiCreatedResponse({ description: 'Created post' })
  create(
    @Body() dto: CreatePostDto,
    @CurrentUser() author: UserEntity,
  ): Promise<PostEntity> {
    return this.postsService.create(dto, author.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update post (transaction when tags change)' })
  @ApiOkResponse({ description: 'Updated post' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostDto,
  ): Promise<PostEntity> {
    return this.postsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete post' })
  @ApiNoContentResponse()
  softDelete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.postsService.softDelete(id);
  }
}
