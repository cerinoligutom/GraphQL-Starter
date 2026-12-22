import { z } from 'zod';
import { requiredInProduction } from './environment.ts';

const SupertokensConfig = z.object({
  SUPERTOKENS_CONNECTION_URL: requiredInProduction('http://localhost:3567'),
  SUPERTOKENS_API_KEY: requiredInProduction('graphql-starter-supertokens-api-key'),

  SUPERTOKENS_APP_NAME: requiredInProduction('GraphQL Starter'),
  SUPERTOKENS_API_DOMAIN: requiredInProduction('http://localhost'),
  SUPERTOKENS_WEBSITE_DOMAIN: requiredInProduction('http://localhost'),
});

const config = SupertokensConfig.parse(process.env);

export const superTokensConfig = {
  connectionUrl: config.SUPERTOKENS_CONNECTION_URL,
  apiKey: config.SUPERTOKENS_API_KEY,

  appInfo: {
    appName: config.SUPERTOKENS_APP_NAME,
    apiDomain: config.SUPERTOKENS_API_DOMAIN,
    websiteDomain: config.SUPERTOKENS_WEBSITE_DOMAIN,
  },
} as const;
