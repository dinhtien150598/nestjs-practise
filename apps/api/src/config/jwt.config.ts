import { registerAs } from '@nestjs/config';

export const jwtConfig = registerAs('jwt', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
  accessExpires: process.env.JWT_ACCESS_EXPIRES ?? '15m',
  refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
  refreshExpires: process.env.JWT_REFRESH_EXPIRES ?? '7d',
}));

export type JwtConfig = typeof jwtConfig;
