import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import {
  CommentEntity,
  CommentRepository,
  PostEntity,
  PostRepository,
} from '@app/database';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CommentEntity, PostEntity])],
  controllers: [CommentsController],
  providers: [
    CommentsService,
    { provide: getRepositoryToken(CommentEntity), useClass: CommentRepository },
    { provide: getRepositoryToken(PostEntity), useClass: PostRepository },
  ],
  exports: [CommentsService],
})
export class CommentsModule {}
