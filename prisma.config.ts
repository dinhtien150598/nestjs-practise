import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma 7 moved CLI configuration (datasource url, migrations path, seed
 * command) out of schema.prisma into this file.
 *
 * Prisma 7 does NOT auto-load .env — the `dotenv/config` import above does.
 *
 * Why not Prisma's own `env('DATABASE_URL')`: it throws at config load, and
 * this file is evaluated for EVERY CLI command — including `generate`, which
 * never touches the database. A fresh checkout without .env (CI) must still
 * generate the client, so fall back to the same local default the app's env
 * schema uses; `migrate` against a real DB still comes from the env var.
 */
const LOCAL_POSTGRES = 'postgresql://nest:nest@localhost:5432/nestpractise';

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
    url: buildDatasourceUrl(process.env.DATABASE_URL ?? LOCAL_POSTGRES),
  },
});

function buildDatasourceUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.includes('?')) return rawUrl;
  return `${rawUrl}?schema=shop`;
}
