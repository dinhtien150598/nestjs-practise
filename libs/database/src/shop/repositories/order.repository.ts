import { Injectable } from '@nestjs/common';
import type { Order, Prisma } from '../../generated/prisma/client.js';
import {
  BasePrismaRepository,
  type PagedDelegate,
} from '../base-prisma.repository.js';
import { PrismaService } from '../prisma.service.js';

export interface CreateOrderInput {
  userId: string;
  items: { productId: string; quantity: number }[];
}

@Injectable()
export class OrderRepository extends BasePrismaRepository<
  Order,
  Prisma.OrderWhereInput
> {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  protected get delegate(): PagedDelegate<Order, Prisma.OrderWhereInput> {
    return this.prisma.order as unknown as PagedDelegate<
      Order,
      Prisma.OrderWhereInput
    >;
  }

  /**
   * Transaction demo: prices are snapshotted from the live product rows so
   * concurrent price edits can't produce a torn order — everything happens
   * in one interactive transaction.
   */
  async createWithItems(input: CreateOrderInput): Promise<Order> {
    return this.withTransaction(async (tx) => {
      const productIds = [
        ...new Set(input.items.map((item) => item.productId)),
      ];
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      const byId = new Map(products.map((product) => [product.id, product]));

      const itemsData = input.items.map((item) => {
        const product = byId.get(item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }
        return {
          productId: product.id,
          quantity: item.quantity,
          unitPriceCents: product.priceCents,
        };
      });
      const totalCents = itemsData.reduce(
        (sum, item) => sum + item.unitPriceCents * item.quantity,
        0,
      );

      return tx.order.create({
        data: {
          userId: input.userId,
          status: 'PENDING',
          totalCents,
          items: { create: itemsData },
        },
        include: { items: true },
      });
    });
  }

  findWithItems(id: string): Promise<Order | null> {
    return this.prisma.order.findFirst({
      where: { id },
      include: { items: { include: { product: true } } },
    });
  }
}
