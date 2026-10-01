import { Module } from '@nestjs/common';
import { OrderRepository, ProductRepository } from '@app/database';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

/**
 * Prisma-backed feature module. `PrismaModule` (global) already provides
 * `PrismaService`; repositories here extend `BasePrismaRepository`.
 */
@Module({
  controllers: [ProductsController, OrdersController],
  providers: [
    ProductsService,
    OrdersService,
    ProductRepository,
    OrderRepository,
  ],
})
export class ShopModule {}
