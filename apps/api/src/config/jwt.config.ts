import { registerAs } from '@nestjs/config';
import type { StringValue } from 'ms';

/** Token lifetimes use the `ms` package's expressive string units ("15m"). */
export interface JwtConfig {
  accessSecret: string;
  accessExpires: StringValue;
  refreshSecret: string;
  refreshExpires: StringValue;
}

export const jwtConfig = registerAs('jwt', (): JwtConfig => ({
  accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
  accessExpires: (process.env.JWT_ACCESS_EXPIRES ??
    '15m') as JwtConfig['accessExpires'],
  refreshSecret:
    process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
  refreshExpires: (process.env.JWT_REFRESH_EXPIRES ??
    '7d') as JwtConfig['refreshExpires'],
}));
