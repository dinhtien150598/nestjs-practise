import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommentEntity } from './entities/comment.entity.js';
import { PostEntity } from './entities/post.entity.js';
import { RefreshTokenEntity } from './entities/refresh-token.entity.js';
import { TagEntity } from './entities/tag.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { AuditSubscriber } from './subscribers/audit.subscriber.js';
import { SnakeNamingStrategy } from '../naming/snake-naming.strategy.js';

/**
 * Registers the shared TypeORM connection for the blog domain. Apps import
 * this once; feature modules add `TypeOrmModule.forFeature([...])` per
 * entity they touch.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const database = config.get('database', { infer: true });
        return {
          type: 'postgres' as const,
          url: database?.url,
          entities: [
            UserEntity,
            PostEntity,
            CommentEntity,
            TagEntity,
            RefreshTokenEntity,
          ],
          subscribers: [AuditSubscriber],
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: false, // migrations are the single source of truth
          logging: ['error', 'warn'] as const,
          max: database?.maxPoolSize ?? 10,
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class BlogTypeOrmModule {}
