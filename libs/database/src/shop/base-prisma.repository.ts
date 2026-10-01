import { NotFoundException } from '@nestjs/common';
import { PageDto, PageMetaDto, type PageOptionsDto } from '@app/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from './prisma.service.js';

/**
 * Minimal structural view of a Prisma model delegate — just what generic
 * paging needs. Subclasses narrow the cast once in `delegate` and expose
 * fully-typed methods on top.
 */
export interface PagedDelegate<T, W> {
  findMany(args: {
    where?: W;
    orderBy?: unknown;
    skip?: number;
    take?: number;
  }): Promise<T[]>;
  count(args: { where?: W }): Promise<number>;
  findFirst(args: { where: W }): Promise<T | null>;
}

/**
 * Prisma counterpart of the TypeORM `BaseRepository`: same surface
 * (paged find, strict single fetch, transactions) so feature services stay
 * ORM-agnostic.
 */
export abstract class BasePrismaRepository<
  T extends { id: string },
  W extends object,
> {
  protected constructor(protected readonly prisma: PrismaService) {}

  protected abstract get delegate(): PagedDelegate<T, W>;

  findManyPaged(params: {
    where?: W;
    pageOptions: PageOptionsDto;
    orderBy?: unknown;
  }): Promise<PageDto<T>> {
    const { where, pageOptions, orderBy } = params;
    return (async () => {
      const [items, totalItems] = await Promise.all([
        this.delegate.findMany({
          where,
          orderBy,
          skip: pageOptions.skip,
          take: pageOptions.pageSize,
        }),
        this.delegate.count({ where }),
      ]);
      return new PageDto(items, new PageMetaDto(pageOptions, totalItems));
    })();
  }

  async findByIdOrFail(id: string): Promise<T> {
    const found = await this.delegate.findFirst({ where: { id } as W });
    if (!found) {
      throw new NotFoundException(`Record ${id} not found`, {
        errorCode: 'RESOURCE_NOT_FOUND',
      } as never);
    }
    return found;
  }

  /** Interactive transaction — the whole callback runs in one pg tx. */
  withTransaction<R>(
    fn: (tx: Prisma.TransactionClient) => Promise<R>,
  ): Promise<R> {
    return this.prisma.$transaction(fn);
  }
}
