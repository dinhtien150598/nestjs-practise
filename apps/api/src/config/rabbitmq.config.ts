import { registerAs } from '@nestjs/config';

export const rabbitmqConfig = registerAs('rabbitmq', () => ({
  url: process.env.RABBITMQ_URL ?? 'amqp://nest:nest@localhost:5672',
  /** Queue the notification-service consumes (durable, declared by it). */
  notificationsQueue: 'notifications',
  /** Fanout-ish queue for events we only emit (no reply expected). */
  eventsQueue: 'events',
}));

export type RabbitmqConfig = typeof rabbitmqConfig;
