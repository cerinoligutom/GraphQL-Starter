import { defineConfig } from 'prisma/config';
import { env } from '#config/environment.ts';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.ts',
  },
  datasource: {
    url: env.POSTGRES_CONNECTION_URL,
  },
});
