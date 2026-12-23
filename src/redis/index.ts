import { Redis } from 'ioredis';
import { env } from '#config/environment.ts';

const redisClients: Redis[] = [];
export function disconnectRedisClients() {
  redisClients.forEach((client) => client.disconnect());
}

// Call the `exec()` method to get a Promise-based return
export function createRedisClient(): Redis {
  const redisClient = new Redis(env.REDIS_CONNECTION_URL);

  redisClients.push(redisClient);

  return redisClient;
}

export const redisClient = createRedisClient();
