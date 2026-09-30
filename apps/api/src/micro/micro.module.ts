import { Module } from '@nestjs/common';
import { PostsModule } from '../modules/posts/posts.module.js';
import { MicroController } from './micro.controller.js';

/**
 * Exposes the posts domain over the microservice SERVER transports
 * (TCP + NATS + gRPC — connected in `main.ts`). The RMQ producer client
 * lives in PostsModule, next to the handler that uses it.
 */
@Module({
  imports: [PostsModule],
  controllers: [MicroController],
})
export class MicroModule {}
