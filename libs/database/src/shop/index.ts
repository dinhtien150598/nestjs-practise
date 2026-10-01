export * from './prisma.module.js';
export * from './prisma.service.js';
export * from './base-prisma.repository.js';
export * from './repositories/product.repository.js';
export * from './repositories/order.repository.js';

// Re-export generated model types so feature modules import from `@app/database`.
export type {
  Category,
  Product,
  Order,
  OrderItem,
} from '../generated/prisma/client.js';
export { Prisma } from '../generated/prisma/client.js';
