import 'dotenv/config';
import { faker } from '@faker-js/faker';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Demo data seeder for the shop domain. Run with `pnpm db:seed:shop`.
 * Idempotent: wipes shop_* tables (FK-safe order), then inserts a fixed set.
 */

const CATEGORY_TREE: { name: string; children: string[] }[] = [
  { name: 'Laptops', children: ['Ultrabooks', 'Gaming'] },
  { name: 'Phones', children: ['Android', 'iOS'] },
  { name: 'Accessories', children: ['Keyboards', 'Mice'] },
];

const PRODUCTS_PER_LEAF = 3;

async function seed(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString:
        process.env.DATABASE_URL ??
        'postgresql://nest:nest@localhost:5432/nestpractise',
    }),
  });

  // FK-safe wipe (order matters: items -> orders -> products -> categories)
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  const slug = (value: string): string =>
    value
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, '-')
      .replaceAll(/^-+|-+$/g, '');

  let productCount = 0;
  for (const parentSpec of CATEGORY_TREE) {
    const parent = await prisma.category.create({
      data: { name: parentSpec.name, slug: slug(parentSpec.name) },
    });
    for (const childName of parentSpec.children) {
      const child = await prisma.category.create({
        data: {
          name: childName,
          slug: slug(`${parentSpec.name}-${childName}`),
          parentId: parent.id,
        },
      });
      for (let i = 0; i < PRODUCTS_PER_LEAF; i++) {
        const name = `${childName} ${faker.commerce.productName()}`;
        await prisma.product.create({
          data: {
            name,
            sku: `${slug(childName).slice(0, 6).toUpperCase()}-${faker.string.alphanumeric(6).toUpperCase()}`,
            priceCents: faker.number.int({ min: 99_000, max: 4_500_000 }),
            stock: faker.number.int({ min: 0, max: 120 }),
            categoryId: child.id,
          },
        });
        productCount++;
      }
    }
  }

  const products = await prisma.product.findMany({
    select: { id: true, priceCents: true },
  });
  const orderCount = 8;
  for (let i = 0; i < orderCount; i++) {
    const lineCount = faker.number.int({ min: 1, max: 3 });
    const lines = faker.helpers
      .arrayElements(products, lineCount)
      .map((product) => ({
        productId: product.id,
        quantity: faker.number.int({ min: 1, max: 3 }),
        unitPriceCents: product.priceCents,
      }));
    await prisma.order.create({
      data: {
        userId: faker.string.uuid(),
        status: faker.helpers.arrayElement([
          'PENDING',
          'PAID',
          'SHIPPED',
        ] as const),
        totalCents: lines.reduce(
          (sum, line) => sum + line.unitPriceCents * line.quantity,
          0,
        ),
        items: { create: lines },
      },
    });
  }

  const categories = await prisma.category.count();
  const orders = await prisma.order.count();
  console.log(
    `Seeded shop domain: ${categories} categories, ${productCount} products, ${orders} orders`,
  );
  await prisma.$disconnect();
}

await seed();
