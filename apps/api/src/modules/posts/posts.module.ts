import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { BullModule } from '@nestjs/bullmq';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { PostEntity, PostRepository } from '@app/database';
import { PostsController } from './posts.controller.js';
import { PostsCqrsController } from './posts-cqrs.controller.js';
import { PostsService } from './posts.service.js';
import { CreatePostHandler } from './cqrs/create-post.command.js';
import { GetPostsHandler } from './cqrs/get-posts.query.js';
import { PostCreatedEventHandler } from './cqrs/post-created.handler.js';
import { SchedulePostNotificationHandler } from './cqrs/schedule-notification.command.js';
import { PostsSagas } from './cqrs/post-notification.saga.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PostEntity]),
    CqrsModule,
    // Email jobs produced by the saga handler, consumed by the worker app.
    BullModule.registerQueue({ name: 'email' }),
    // The saga's notification handler fans events out over RMQ — the client
    // lives HERE (same injector as the handler that injects it).
    ClientsModule.registerAsync([
      {
        name: 'NOTIFICATIONS_RMQ',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => {
          const rabbitmq = config.get('rabbitmq', { infer: true });
          return {
            transport: Transport.RMQ,
            options: {
              urls: [rabbitmq?.url ?? 'amqp://nest:nest@localhost:5672'],
              queue: rabbitmq?.notificationsQueue ?? 'notifications',
              queueOptions: { durable: true },
              // Pairs with the server's `wildcards: true` (topic exchange +
              // per-pattern bindings). Keep the default noAck on clients —
              // manual ack on reply queues trips PRECONDITION_FAILED.
              wildcards: true,
            },
          };
        },
      },
    ]),
  ],
  controllers: [PostsController, PostsCqrsController],
  providers: [
    PostsService,
    { provide: getRepositoryToken(PostEntity), useClass: PostRepository },
    // CQRS write/read side + event side effects + saga orchestration
    CreatePostHandler,
    GetPostsHandler,
    PostCreatedEventHandler,
    SchedulePostNotificationHandler,
    PostsSagas,
  ],
  exports: [PostsService],
})
export class PostsModule {}
