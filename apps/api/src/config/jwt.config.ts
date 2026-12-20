import { registerAs } from '@nestjs/config';
import type { StringValue } from 'ms';

/** Token lifetimes use the `ms` package's expressive string units ("15m"). */
export interface JwtConfig {
  accessSecret: string;
  accessExpires: StringValue;
  refreshSecret: string;
  refreshExpires: StringValue;
}

const DEV_ACCESS_SECRET = 'dev-access-secret-change-me';
const DEV_REFRESH_SECRET = 'dev-refresh-secret-change-me';

function resolveJwtSecret(
  envKey: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
  devFallback: string,
): string {
  const value = process.env[envKey];
  if (process.env.NODE_ENV === 'production') {
    if (!value || value === devFallback || value.length < 32) {
      throw new Error(
        `${envKey} must be set to a strong secret (>= 32 chars) in production`,
      );
    }
    return value;
  }
  return value ?? devFallback;
}

export const jwtConfig = registerAs('jwt', (): JwtConfig => ({
  accessSecret: resolveJwtSecret('JWT_ACCESS_SECRET', DEV_ACCESS_SECRET),
  accessExpires: (process.env.JWT_ACCESS_EXPIRES ??
    '15m') as JwtConfig['accessExpires'],
  refreshSecret: resolveJwtSecret('JWT_REFRESH_SECRET', DEV_REFRESH_SECRET),
  refreshExpires: (process.env.JWT_REFRESH_EXPIRES ??
    '7d') as JwtConfig['refreshExpires'],
}));
