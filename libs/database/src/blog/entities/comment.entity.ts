import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';
import { BaseEntity } from './base.entity.js';
import { PostEntity } from './post.entity.js';
import { UserEntity } from './user.entity.js';

@Entity('blog_comments')
export class CommentEntity extends BaseEntity {
  @Column({ type: 'text' })
  body!: string;

  /** Owning sides only — no inverse callbacks into Post/User (no cycles). */
  @ManyToOne(() => PostEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post!: PostEntity;

  @RelationId((comment: CommentEntity) => comment.post)
  postId!: string;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author!: UserEntity;

  @RelationId((comment: CommentEntity) => comment.author)
  authorId!: string;
}
