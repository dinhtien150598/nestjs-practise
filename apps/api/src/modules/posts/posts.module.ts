import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { PostEntity, PostRepository } from '@app/database';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([PostEntity])],
  controllers: [PostsController],
  providers: [
    PostsService,
    { provide: getRepositoryToken(PostEntity), useClass: PostRepository },
  ],
  exports: [PostsService],
})
export class PostsModule {}
