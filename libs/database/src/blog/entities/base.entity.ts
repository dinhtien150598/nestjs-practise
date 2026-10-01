import {
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Every blog-domain entity extends this: uuid PK + audit timestamps +
 * soft-delete column.
 *
 * `deletedAt` non-null marks a row soft-deleted — all TypeORM finders filter
 * it out automatically once the entity declares `@DeleteDateColumn`.
 * Column types are explicit everywhere because seeds run through tsx/esbuild,
 * which cannot emit the `design:type` metadata TypeORM would otherwise infer.
 */
export abstract class BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
