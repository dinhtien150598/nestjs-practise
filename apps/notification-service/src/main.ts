import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { NotificationServiceModule } from './notification-service.module.js';

/**
 * Hybrid app #2: HTTP (websocket upgrade + SSE) + a RabbitMQ microservice
 * server. The RMQ consumer group acks after handler completion
 * (at-least-once delivery).
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(
    NotificationServiceModule,
    {
      bufferLogs: true,
    },
  );
  app.enableShutdownHooks();

  const configService = app.get(ConfigService);
  const port = Number(configService.get('NOTIFICATION_HTTP_PORT', 3001));
  const rabbitmqUrl =
    configService.get<string>('RABBITMQ_URL') ??
    'amqp://nest:nest@localhost:5672';

  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitmqUrl],
        queue: 'notifications',
        queueOptions: { durable: true },
        noAck: false,
        prefetchCount: 10,
        // v12: without `wildcards` the server binds NO pattern routing keys —
        // every published message would land unrouted. Topic exchange +
        // per-pattern bindings come from this flag.
        wildcards: true,
      },
    },
    { inheritAppConfig: true },
  );

  // Kafka consumer group for analytics events (RegExp pattern matching).
  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.KAFKA,
      options: {
        client: {
          clientId: 'notification-consumer',
          brokers: (
            configService.get<string>('KAFKA_BROKERS') ?? 'localhost:9092'
          ).split(','),
        },
        consumer: { groupId: 'notification-consumers' },
        subscribeFromBeginning: false,
      },
    },
    { inheritAppConfig: true },
  );

  await app.listen(port);
  await app.startAllMicroservices();
  new Logger('Bootstrap').log(
    `notification-service up: HTTP/WS/SSE :${port} + RMQ notifications + Kafka analytics`,
  );
}

await bootstrap();
