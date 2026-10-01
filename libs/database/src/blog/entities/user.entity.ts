import { Exclude } from 'class-transformer';
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from './base.entity.js';

export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
}

/**
 * Entity graph direction (bundler-safe for ESM): entities only import the
 * entities they point TO. `UserEntity` is the root — inverse-side
 * `OneToMany`/`ManyToMany` collections live on the owning entities instead,
 * which avoids the User↔Post↔Comment↔Tag import cycle that breaks TDZ under
 * rspack/webpack ESM output. See docs/04-typeorm.md.
 */
@Entity('blog_users')
export class UserEntity extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email!: string;

  /** Hashed with argon2 — see apps/api/src/modules/auth. */
  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 120 })
  displayName!: string;

  @Column({
    type: 'varchar',
    length: 20,
    array: true,
    default: () => "'{user}'",
  })
  roles!: UserRole[];
}
