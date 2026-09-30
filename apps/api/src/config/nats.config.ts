import { registerAs } from '@nestjs/config';

export const natsConfig = registerAs('nats', () => ({
  url: process.env.NATS_URL ?? 'nats://localhost:4222',
  /** Subject queue group the api hybrid server listens on. */
  queue: 'api',
}));

export type NatsConfig = typeof natsConfig;
