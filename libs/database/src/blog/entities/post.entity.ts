import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  RelationId,
} from 'typeorm';
import { BaseEntity } from './base.entity.js';
import { TagEntity } from './tag.entity.js';
import { UserEntity } from './user.entity.js';

export enum PostStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

@Entity('blog_posts')
export class PostEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  slug!: string;

  @Column({ type: 'text' })
  content!: string;

  /** Native pg enum, created by migrations (not `synchronize`). */
  @Column({ type: 'enum', enum: PostStatus, default: PostStatus.DRAFT })
  status!: PostStatus;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;

  /**
   * TypeORM 1.x: relations configure the FK via `@JoinColumn`; the plain id
   * is exposed through `@RelationId` (TypeORM 1.x dropped the FK-`@Column`
   * duplication patterns of older versions).
   */
  @ManyToOne(() => UserEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'author_id' })
  author!: UserEntity;

  @RelationId((post: PostEntity) => post.author)
  authorId!: string;

  /** M-N owning side with cascade — tags passed on create persist along. */
  @ManyToMany(() => TagEntity, { cascade: true })
  @JoinTable({ name: 'blog_posts_tags' })
  tags!: TagEntity[];
}
