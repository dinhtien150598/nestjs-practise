import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { CommentEntity } from './entities/comment.entity.js';
import { PostEntity } from './entities/post.entity.js';
import { RefreshTokenEntity } from './entities/refresh-token.entity.js';
import { TagEntity } from './entities/tag.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { SnakeNamingStrategy } from '../naming/snake-naming.strategy.js';

/**
 * Standalone DataSource for the TypeORM CLI (migrations):
 *
 *   pnpm db:migrate:blog          -> migration:run
 *   pnpm db:migrate:blog:revert   -> migration:revert
 *   pnpm db:migrate:blog:generate -> migration:generate
 *
 * ESM note: `import.meta.dirname` replaces `__dirname`.
 */
export default new DataSource({
  type: 'postgres',
  url:
    process.env.DATABASE_URL ??
    'postgresql://nest:nest@localhost:5432/nestpractise',
  entities: [
    UserEntity,
    PostEntity,
    CommentEntity,
    TagEntity,
    RefreshTokenEntity,
  ],
  // CLI runs this file through ts-node over TS sources — glob `.ts`.
  // (A production image that migrates from `dist/` would glob `*.js` instead.)
  migrations: [join(import.meta.dirname, 'migrations/*.ts')],
  namingStrategy: new SnakeNamingStrategy(),
  migrationsRun: false,
  logging: ['error', 'warn'],
});
