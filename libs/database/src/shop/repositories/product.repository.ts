import { Injectable } from '@nestjs/common';
import type { PageOptionsDto } from '@app/common';
import type { Prisma, Product } from '../../generated/prisma/client.js';
import {
  BasePrismaRepository,
  type PagedDelegate,
} from '../base-prisma.repository.js';
import { PrismaService } from '../prisma.service.js';

@Injectable()
export class ProductRepository extends BasePrismaRepository<
  Product,
  Prisma.ProductWhereInput
> {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  protected get delegate(): PagedDelegate<Product, Prisma.ProductWhereInput> {
    return this.prisma.product as unknown as PagedDelegate<
      Product,
      Prisma.ProductWhereInput
    >;
  }

  findBySku(sku: string): Promise<Product | null> {
    return this.prisma.product.findFirst({
      where: { sku, deletedAt: null },
      include: { category: true },
    });
  }

  findManyPagedFiltered(
    pageOptions: PageOptionsDto,
    filters: { categoryId?: string; search?: string },
  ): Promise<import('@app/common').PageDto<Product>> {
    return this.findManyPaged({
      pageOptions,
      orderBy: { createdAt: 'desc' },
      where: {
        deletedAt: null,
        categoryId: filters.categoryId,
        ...(filters.search
          ? {
              OR: [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { sku: { contains: filters.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      } satisfies Prisma.ProductWhereInput,
    });
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
