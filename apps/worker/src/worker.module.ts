import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { QueuesModule } from './queues/queues.module.js';
import { SchedulesService } from './schedules/schedules.service.js';
import { TickListener } from './events/tick.listener.js';
import { AnalyticsProducer } from './analytics/analytics.producer.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Local event bus for the @OnEvent listener demos.
    EventEmitterModule.forRoot({ wildcard: true }),
    // Declarative + dynamic schedulers (cron/interval/timeout/registry).
    ScheduleModule.forRoot(),
    QueuesModule,
    ClientsModule.registerAsync([
      {
        name: 'ANALYTICS_KAFKA',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => {
          const kafka = config.get('kafka', { infer: true });
          return {
            transport: Transport.KAFKA,
            options: {
              client: {
                clientId: `${kafka?.clientId ?? 'nestjs-practise'}-worker`,
                brokers: kafka?.brokers ?? ['localhost:9092'],
              },
              // Worker only produces on this client.
              consumer: { groupId: 'worker-producer-dummy' },
              producerOnlyMode: true,
            },
          };
        },
      },
    ]),
  ],
  providers: [SchedulesService, TickListener, AnalyticsProducer],
})
export class WorkerModule {}
