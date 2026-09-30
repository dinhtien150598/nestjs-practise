import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

/**
 * Prisma 7 moved CLI configuration (datasource url, migrations path, seed
 * command) out of schema.prisma into this file.
 *
 * Prisma 7 does NOT auto-load .env — the `dotenv/config` import above does.
 */
export default defineConfig({
  schema: 'libs/database/prisma/schema.prisma',
  migrations: {
    path: 'libs/database/prisma/migrations',
    seed: 'tsx --tsconfig libs/database/tsconfig.json libs/database/src/shop/shop.seed.ts',
  },
  datasource: {
    // `?schema=shop` is Prisma's own URL parameter: the migrate engine manages
    // (and records `_prisma_migrations` in) the `shop` schema only, so TypeORM's
    // public blog_* tables never trigger drift/resets. The runtime client
    // qualifies tables with the schema explicitly, so the adapter ignores it.
    url: buildDatasourceUrl(env('DATABASE_URL')),
  },
});

function buildDatasourceUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.includes('?')) return rawUrl;
  return `${rawUrl}?schema=shop`;
}
