import { existsSync } from 'node:fs';
import { z } from 'zod';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const isProduction = process.env.NODE_ENV?.toLowerCase() === 'production';

/**
 * The default values are only for local development so you can run the app without setting anything up.
 * On production, the app won't start unless the environment variable is explicitly set.
 */
export const requiredInProduction = (developmentDefault: string) => {
  const schema = z.string().nonempty();

  return isProduction ? schema : schema.default(developmentDefault);
};

// The defaults point to the ports published by the services in `docker-compose.yml` so the app can run directly on the host.
// When the app itself runs in a container, `docker-compose.yml` overrides these with the service names.
const EnvironmentConfigSchema = z.object({
  NODE_ENV: z.string().toLowerCase().default('development'),
  PORT: z.coerce.number().default(8080),
  POSTGRES_CONNECTION_URL: requiredInProduction('postgresql://postgres:password@localhost:5432/db'),
  REDIS_CONNECTION_URL: requiredInProduction('redis://localhost:6379'),
});
type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema> & { isProduction: boolean };

export const env: EnvironmentConfig = {
  ...EnvironmentConfigSchema.parse(process.env),
  isProduction,
};
