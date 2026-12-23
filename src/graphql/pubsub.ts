import type { PubSubEngine } from 'graphql-subscriptions';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import { createRedisClient } from '#redis';

// If you prefer a different PubSub implementation see:
// https://www.apollographql.com/docs/apollo-server/data/subscriptions/#pubsub-implementations
export const pubSubEngine: PubSubEngine = new RedisPubSub({
  publisher: createRedisClient(),
  subscriber: createRedisClient({
    // Waits for as long as Redis is unreachable. By default, it gives up after a while, which crashes the app if a client
    // unsubscribes in the meantime because `RedisPubSub` doesn't handle the error.
    maxRetriesPerRequest: null,
  }),
});
