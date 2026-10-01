import { z } from 'zod';

/**
 * Environment validation with zod 4 — which implements Standard Schema, the
 * first-class validation interface Nest 12 added (`validationSchema` accepts
 * Joi, class-validator, zod, valibot, arktype alike).
 *
 * The app fails fast at bootstrap when a required variable is missing or
 * malformed — the error below lists every offending variable at once.
 *
 * `z.coerce` turns the string-only world of env vars into typed numbers.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NOTIFICATION_HTTP_PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(3001),
  GATEWAY_PORT: z.coerce.number().int().min(1).max(65535).default(3002),
  TCP_PORT: z.coerce.number().int().min(1).max(65535).default(4001),
  GRPC_PORT: z.coerce.number().int().min(1).max(65535).default(4002),
  GRPC_HOST: z.string().default('localhost'),

  DATABASE_URL: z
    .string()
    .default('postgresql://nest:nest@localhost:5432/nestpractise'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  RABBITMQ_URL: z.string().default('amqp://nest:nest@localhost:5672'),
  NATS_URL: z.string().default('nats://localhost:4222'),
  KAFKA_BROKERS: z.string().default('localhost:9092'),

  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-change-me'),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-refresh-secret-change-me'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),

  MAIL_HOST: z.string().default('localhost'),
  MAIL_PORT: z.coerce.number().int().min(1).max(65535).default(1025),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),
  THROTTLE_TTL: z.coerce.number().int().min(1000).default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(60),

  // ---- @nestjs/observe (optional agent credentials) -------------------
  // Both keys together enable the agent (see observe/observe.setup.ts);
  // absent entirely = instrumentation off, clean boot.
  OBSERVE_APP_KEY: z.string().min(1).optional(),
  OBSERVE_APP_SECRET: z.string().min(1).optional(),
  OBSERVE_SERVICE_ID: z.string().min(1).optional(),
  OBSERVE_ENDPOINT: z.url().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const details = result.error.issues
      .map(
        (issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`,
      )
      .join('\n');
    throw new Error(`Environment validation failed:\n${details}`);
  }
  return result.data;
}
