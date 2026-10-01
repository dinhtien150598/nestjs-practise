import { NotFoundException } from '@nestjs/common';
import { PageDto, PageMetaDto, type PageOptionsDto } from '@app/common';
import {
  FindManyOptions,
  FindOneOptions,
  FindOperator,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
  DataSource,
} from 'typeorm';

/**
 * The base every blog-domain repository extends — the "reuse through
 * inheritance" pattern.
 *
 * Concrete repositories subclass it and register via
 * `{ provide: getRepositoryToken(Entity), useClass: ConcreteRepository }`
 * (see `apps/api/src/modules/users/users.module.ts`).
 *
 * TypeORM 1.x note: `invalidWhereValuesBehavior` defaults to `throw`, so a
 * `where` object containing `undefined` blows up at runtime. Every finder
 * here funnels through `stripUndefinedWhere` — the main reason this base
 * exists.
 */
export class BaseRepository<T extends ObjectLiteral> extends Repository<T> {
  constructor(entity: new () => T, dataSource: DataSource) {
    super(entity, dataSource.createEntityManager());
  }

  protected stripUndefinedWhere<W>(where: W): W {
    if (Array.isArray(where)) {
      return where.map((entry) => this.stripUndefinedWhere(entry)) as W;
    }
    if (
      where instanceof FindOperator ||
      where === null ||
      typeof where !== 'object'
    ) {
      return where;
    }
    const cleaned = Object.fromEntries(
      Object.entries(where as Record<string, unknown>)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, this.stripUndefinedWhere(value)]),
    );
    return cleaned as W;
  }

  /** Offset pagination on top of `findAndCount`. */
  async findPage(
    pageOptions: PageOptionsDto,
    options: FindManyOptions<T> = {},
  ): Promise<PageDto<T>> {
    const [items, totalItems] = await this.findAndCount({
      ...options,
      where: options.where
        ? this.stripUndefinedWhere(options.where)
        : undefined,
      skip: pageOptions.skip,
      take: pageOptions.pageSize,
    });
    return new PageDto(items, new PageMetaDto(pageOptions, totalItems));
  }

  /** `findOne` that throws a typed 404 instead of returning null. */
  async findOneStrict(
    where: FindOptionsWhere<T> | FindOptionsWhere<T>[],
    options: Omit<FindOneOptions<T>, 'where'> = {},
  ): Promise<T> {
    const entity = await this.findOne({
      ...options,
      where: this.stripUndefinedWhere(where),
    });
    if (!entity) {
      throw new NotFoundException(`${this.metadata.name} not found`, {
        errorCode: 'RESOURCE_NOT_FOUND',
      } as never);
    }
    return entity;
  }

  async existsStrict(
    where: FindOptionsWhere<T> | FindOptionsWhere<T>[],
  ): Promise<boolean> {
    return this.exists({ where: this.stripUndefinedWhere(where) });
  }

  async softDeleteById(id: string): Promise<void> {
    await this.softDelete(id);
  }
}
