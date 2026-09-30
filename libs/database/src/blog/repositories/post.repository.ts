import { Injectable } from '@nestjs/common';
import { DataSource, ILike, In } from 'typeorm';
import { PostEntity, PostStatus } from '../entities/post.entity.js';
import { TagEntity } from '../entities/tag.entity.js';
import { BaseRepository } from '../base/base.repository.js';
import type { PageOptionsDto } from '@app/common';
import { PageDto } from '@app/common';

@Injectable()
export class PostRepository extends BaseRepository<PostEntity> {
  constructor(dataSource: DataSource) {
    super(PostEntity, dataSource);
  }

  /** TypeORM 1.x: relations always use object syntax (`{ author: true }`). */
  findBySlug(slug: string): Promise<PostEntity | null> {
    return this.findOne({
      where: { slug },
      relations: { author: true, tags: true },
    });
  }

  findPageFiltered(
    pageOptions: PageOptionsDto,
    filters: { authorId?: string; status?: PostStatus; tagIds?: string[] },
  ): Promise<PageDto<PostEntity>> {
    return this.findPage(
      pageOptions,
      {
        where: {
          authorId: filters.authorId,
          status: filters.status,
          tags: { id: filters.tagIds ? In(filters.tagIds) : undefined },
        },
        relations: { author: true, tags: true },
        order: { createdAt: 'DESC' },
      },
    );
  }

  searchByTitle(term: string, pageOptions: PageOptionsDto): Promise<PageDto<PostEntity>> {
    return this.findPage(pageOptions, {
      where: { title: ILike(`%${term}%`) },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });
  }

  /** Transaction demo: swap a post's tag set atomically. */
  async replaceTags(postId: string, tagNames: string[]): Promise<PostEntity> {
    return this.manager.transaction(async (entityManager) => {
      const post = await entityManager.findOneOrFail(PostEntity, {
        where: { id: postId },
        relations: { tags: true },
      });
      const tags: TagEntity[] = [];
      for (const name of tagNames) {
        let tag = await entityManager.findOne(TagEntity, { where: { name } });
        if (!tag) {
          tag = entityManager.create(TagEntity, { name });
          await entityManager.save(tag);
        }
        tags.push(tag);
      }
      post.tags = tags;
      await entityManager.save(post);
      return post;
    });
  }
}
