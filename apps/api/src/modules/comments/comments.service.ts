import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PageDto, type PageOptionsDto } from '@app/common';
import {
  CommentEntity,
  CommentRepository,
  PostEntity,
  PostRepository,
} from '@app/database';

@Injectable()
export class CommentsService {
  constructor(
    @Inject(getRepositoryToken(CommentEntity))
    private readonly commentsRepository: CommentRepository,
    @Inject(getRepositoryToken(PostEntity))
    private readonly postsRepository: PostRepository,
  ) {}

  async findPageByPost(
    postId: string,
    pageOptions: PageOptionsDto,
  ): Promise<PageDto<CommentEntity>> {
    await this.ensurePostExists(postId);
    return this.commentsRepository.findPage(pageOptions, {
      // TypeORM 1.x: `@RelationId` props are virtual — filter through the
      // relation itself (object syntax).
      where: { post: { id: postId } },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(
    postId: string,
    authorId: string,
    body: string,
  ): Promise<CommentEntity> {
    await this.ensurePostExists(postId);
    const comment = this.commentsRepository.create({
      body,
      post: { id: postId } as CommentEntity['post'],
      author: { id: authorId } as CommentEntity['author'],
    });
    return this.commentsRepository.save(comment);
  }

  private async ensurePostExists(postId: string): Promise<void> {
    const exists = await this.postsRepository.existsStrict({ id: postId });
    if (!exists) throw new NotFoundException(`Post ${postId} not found`);
  }
}
