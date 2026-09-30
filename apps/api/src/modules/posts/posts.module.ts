import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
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
  imports: [TypeOrmModule.forFeature([PostEntity]), CqrsModule],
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
