import { Injectable, NotFoundException } from '@nestjs/common';
import type { PageOptionsDto } from '@app/common';
import { PageDto } from '@app/common';
import type { Order } from '@app/database';
import { OrderRepository, ProductRepository } from '@app/database';
import type { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async create(dto: CreateOrderDto): Promise<Order> {
    try {
      return await this.orderRepository.createWithItems({
        userId: dto.userId,
        items: dto.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });
    } catch (error) {
      // The repository tx throws plain errors for unknown products — map the
      // first missing one to a typed 404.
      const match =
        error instanceof Error
          ? error.message.match(/Product (\S+) not found/)
          : null;
      if (match) throw new NotFoundException(`Product ${match[1]} not found`);
      throw error;
    }
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findWithItems(id);
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  findPage(pageOptions: PageOptionsDto): Promise<PageDto<Order>> {
    return this.orderRepository.findManyPaged({
      pageOptions,
      orderBy: { createdAt: 'desc' },
    });
  }
}
