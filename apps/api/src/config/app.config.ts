import { registerAs } from '@nestjs/config';

/**
 * `registerAs` creates a namespaced config factory: inject it with
 * `ConfigService.get('app')` (typed via `ConfigType<typeof appConfig>`),
 * not with scattered `process.env` reads.
 */
export const appConfig = registerAs('app', () => ({
  name: 'api',
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.API_PORT ?? 3000),
  version: '0.1.0',
  isProduction: process.env.NODE_ENV === 'production',
  /**
   * Feature flags consumed by FeatureFlagGuard — flip without a deploy.
   */
  features: {
    orderCreation: true,
    betaApi: false,
  },
}));

export type AppConfig = typeof appConfig;
