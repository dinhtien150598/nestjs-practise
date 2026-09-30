import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from './base.entity.js';

/** Leaf entity — the M-N relation is owned (and joined) by `PostEntity`. */
@Entity('blog_tags')
export class TagEntity extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 60 })
  name!: string;
}
