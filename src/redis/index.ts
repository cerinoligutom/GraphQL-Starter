import type { RedisOptions } from 'ioredis';
import { Redis } from 'ioredis';
import { env } from '#config/environment.ts';

const redisClients: Redis[] = [];
export function disconnectRedisClients() {
  redisClients.forEach((client) => client.disconnect());
}

// Call the `exec()` method to get a Promise-based return
export function createRedisClient(options: RedisOptions = {}): Redis {
  const redisClient = new Redis(env.REDIS_CONNECTION_URL, options);

  redisClients.push(redisClient);

  return redisClient;
}

export const redisClient = createRedisClient();
