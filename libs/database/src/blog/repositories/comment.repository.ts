import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CommentEntity } from '../entities/comment.entity.js';
import { BaseRepository } from '../base/base.repository.js';

@Injectable()
export class CommentRepository extends BaseRepository<CommentEntity> {
  constructor(dataSource: DataSource) {
    super(CommentEntity, dataSource);
  }

  /** Soft-deleted comments are filtered automatically (DeleteDateColumn). */
  findRecentByPost(postId: string, limit = 10): Promise<CommentEntity[]> {
    return this.find({
      where: { post: { id: postId } },
      relations: { author: true },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
