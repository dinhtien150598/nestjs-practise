import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserEntity } from '@app/database';
import { CommentsModule } from '../comments/comments.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { UsersModule } from '../users/users.module.js';
import { CommentsResolver } from './comments.resolver.js';
import { PostsResolver } from './posts.resolver.js';
import { PubSubModule } from './pubsub.provider.js';
import { DataLoaderRegistryProvider } from './data-loader.registry.js';

/**
 * Code-first GraphQL over the blog domain:
 * - ApolloDriver (Apollo Server 5 / graphql 17), schema generated in memory,
 * - GraphiQL IDE at /graphql (the v12 default; dev-friendly),
 * - subscriptions over graphql-ws,
 * - a per-request `loaders` registry (DataLoader) exposed through the context.
 */
@Module({
  imports: [
    PostsModule,
    CommentsModule,
    UsersModule,
    PubSubModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      // Async providers resolve in THEIR OWN injector — re-import the module
      // exporting the repository token here (a top-level `imports` entry on
      // BlogGraphqlModule is not visible to this factory).
      imports: [UsersModule],
      inject: [getRepositoryToken(UserEntity)],
      useFactory: (
        usersRepository: import('@app/database').UserRepository,
      ) => ({
        autoSchemaFile: true,
        sortSchema: true,
        subscriptions: { 'graphql-ws': true },
        // MUST forward req/res: global guards (throttler) read them from the
        // GraphQL context; dropping them breaks HTTP-aware pipeline pieces.
        context: (integrationContext: { req: unknown; res: unknown }) => ({
          req: integrationContext.req,
          res: integrationContext.res,
          loaders: new DataLoaderRegistryProvider(usersRepository).create(),
        }),
      }),
    }),
  ],
  providers: [PostsResolver, CommentsResolver, DataLoaderRegistryProvider],
})
export class BlogGraphqlModule {}
