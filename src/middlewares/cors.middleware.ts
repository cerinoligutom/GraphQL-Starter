import type { CorsOptions } from 'cors';
import cors from 'cors';
import { env } from '#config/environment.ts';
import type { RequestHandler } from 'express';
import SuperTokens from 'supertokens-node';

export const corsMiddleware = (): RequestHandler => {
  // Refer to the docs on what works for your use cases. https://github.com/expressjs/cors#readme
  const whitelist: Array<string | RegExp> = [];

  if (!env.isProduction) {
    whitelist.push(/localhost/);
  }

  const corsOptions: CorsOptions = {
    origin: whitelist,
    allowedHeaders: ['content-type', ...SuperTokens.getAllCORSHeaders()],
    credentials: true,
  };

  return cors(corsOptions);
};
