import { Global, Module } from '@nestjs/common';
import { PubSub } from 'graphql-subscriptions';

export const PUB_SUB = Symbol('PUB_SUB');

/**
 * In-process PubSub for GraphQL subscriptions. Fine for a single instance —
 * swap for `GraphQLRedisPubSub` (from graphql-redis-subscriptions) when
 * running multiple replicas.
 */
@Global()
@Module({
  providers: [{ provide: PUB_SUB, useValue: new PubSub() }],
  exports: [PUB_SUB],
})
export class PubSubModule {}
