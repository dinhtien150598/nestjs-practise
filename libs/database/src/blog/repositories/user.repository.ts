import { Injectable } from '@nestjs/common';
import { DataSource, ILike } from 'typeorm';
import { UserEntity } from '../entities/user.entity.js';
import { BaseRepository } from '../base/base.repository.js';
import type { PageOptionsDto } from '@app/common';
import { PageDto } from '@app/common';

/**
 * Inheritance demo: only the domain-specific queries live here — paging,
 * soft-delete and the where-guard come from `BaseRepository`.
 *
 * `@Injectable()` matters even for plain classes instantiated by Nest:
 * without a decorator, swc/tsc emit no `design:paramtypes` metadata and DI
 * cannot resolve the `DataSource` constructor argument.
 */
@Injectable()
export class UserRepository extends BaseRepository<UserEntity> {
  /**
   * Required: subclasses must re-declare the constructor to bind their
   * entity — the implicit `super(...args)` would pass `dataSource` as the
   * `entity` argument. `DataSource` stays a VALUE import so swc can emit
   * `design:paramtypes` for DI.
   */
  constructor(dataSource: DataSource) {
    super(UserEntity, dataSource);
  }

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.findOne({ where: { email } });
  }

  search(
    term: string,
    pageOptions: PageOptionsDto,
  ): Promise<PageDto<UserEntity>> {
    return this.findPage(pageOptions, {
      where: [
        { email: ILike(`%${term}%`) },
        { displayName: ILike(`%${term}%`) },
      ],
      order: { createdAt: 'DESC' },
    });
  }
}
