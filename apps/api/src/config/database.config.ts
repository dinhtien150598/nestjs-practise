import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  url:
    process.env.DATABASE_URL ??
    'postgresql://nest:nest@localhost:5432/nestpractise',
  /** Never `true` in production — migrations are the only schema source. */
  synchronize: false,
  logging:
    process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  maxPoolSize: 10,
}));

export type DatabaseConfig = typeof databaseConfig;
