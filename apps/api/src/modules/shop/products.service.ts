import { Injectable, NotFoundException } from '@nestjs/common';
import type { PageOptionsDto } from '@app/common';
import { PageDto } from '@app/common';
import type { Product } from '@app/database';
import { PrismaService, ProductRepository } from '@app/database';

@Injectable()
export class ProductsService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly prisma: PrismaService,
  ) {}

  findPage(
    pageOptions: PageOptionsDto,
    filters: { categoryId?: string; search?: string },
  ): Promise<PageDto<Product>> {
    return this.productRepository.findManyPagedFiltered(pageOptions, filters);
  }

  findBySku(sku: string): Promise<Product> {
    return this.resolveOr404(
      this.productRepository.findBySku(sku),
      `sku=${sku}`,
    );
  }

  findOne(id: string): Promise<Product> {
    return this.productRepository.findByIdOrFail(id);
  }

  create(dto: {
    name: string;
    sku: string;
    priceCents: number;
    stock?: number;
    categoryId: string;
  }): Promise<Product> {
    return this.prisma.product.create({
      data: {
        name: dto.name,
        sku: dto.sku,
        priceCents: dto.priceCents,
        stock: dto.stock ?? 0,
        categoryId: dto.categoryId,
      },
      include: { category: true },
    });
  }

  async softDelete(id: string): Promise<void> {
    await this.productRepository.findByIdOrFail(id);
    await this.productRepository.softDelete(id);
  }

  private async resolveOr404(
    promise: Promise<Product | null>,
    key: string,
  ): Promise<Product> {
    const product = await promise;
    if (!product) throw new NotFoundException(`Product ${key} not found`);
    return product;
  }
}
