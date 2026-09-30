import { registerAs } from '@nestjs/config';

export const kafkaConfig = registerAs('kafka', () => ({
  brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
  clientId: 'nestjs-practise',
  /** Topic worker -> notification-service analytics demo. */
  analyticsTopic: 'analytics-events',
}));

export type KafkaConfig = typeof kafkaConfig;
