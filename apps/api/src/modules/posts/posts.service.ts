import { Inject, Injectable } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { PageOptionsDto } from '@app/common';
import { PageDto } from '@app/common';
import { PostEntity, PostRepository, PostStatus } from '@app/database';
import { slugify } from '../shared/slugify.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';

@Injectable()
export class PostsService {
  constructor(
    @Inject(getRepositoryToken(PostEntity))
    private readonly postsRepository: PostRepository,
  ) {}

  findPage(
    pageOptions: PageOptionsDto,
    filters: { authorId?: string; status?: PostStatus } = {},
  ): Promise<PageDto<PostEntity>> {
    return this.postsRepository.findPageFiltered(pageOptions, filters);
  }

  findBySlug(slug: string): Promise<PostEntity | null> {
    return this.postsRepository.findBySlug(slug);
  }

  async create(dto: CreatePostDto, authorId: string): Promise<PostEntity> {
    const post = this.postsRepository.create({
      title: dto.title,
      slug: dto.slug ?? slugify(dto.title),
      content: dto.content,
      status: (dto.status as PostStatus | undefined) ?? PostStatus.DRAFT,
      publishedAt: dto.status === 'published' ? new Date() : null,
      author: { id: authorId } as PostEntity['author'],
      tags:
        dto.tagNames?.map((name) => ({ name }) as PostEntity['tags'][number]) ??
        [],
    });
    return this.postsRepository.save(post);
  }

  async update(id: string, dto: UpdatePostDto): Promise<PostEntity> {
    const post = await this.postsRepository.findOneStrict(
      { id },
      { relations: { tags: true } },
    );
    if (dto.title !== undefined) post.title = dto.title;
    if (dto.slug !== undefined) post.slug = dto.slug;
    if (dto.content !== undefined) post.content = dto.content;
    if (dto.status !== undefined) {
      post.status = dto.status as PostStatus;
      post.publishedAt =
        dto.status === 'published' ? (post.publishedAt ?? new Date()) : null;
    }
    if (dto.tagNames !== undefined) {
      await this.postsRepository.replaceTags(post.id, dto.tagNames);
      return this.postsRepository.findOneStrict(
        { id: post.id },
        { relations: { author: true, tags: true } },
      );
    }
    return this.postsRepository.save(post);
  }

  async softDelete(id: string): Promise<void> {
    await this.postsRepository.softDeleteById(id);
  }
}
