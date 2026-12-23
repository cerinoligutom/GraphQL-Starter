import type { Express } from 'express';
import type { BaseContext } from '@apollo/server';
import { ApolloServer } from '@apollo/server';
import { ApolloServerErrorCode, unwrapResolverError } from '@apollo/server/errors';
import { expressMiddleware } from '@as-integrations/express5';
import { depthLimit } from '@graphile/depth-limit';
import type { GraphQLFormattedError } from 'graphql';
import { GraphQLError, specifiedRules, validate } from 'graphql';
import { initializeSchema } from './schema.ts';
import { env } from '#config/environment.ts';
import { initLoaders } from './init-loaders.ts';
import { handleError } from '#errors';
import type { Server } from 'node:http';
import type { IContext } from '#shared/interfaces';
import type { SessionInformation } from 'supertokens-node/recipe/session/index.js';
import Session from 'supertokens-node/recipe/session/index.js';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/use/ws';
import {
  ApolloServerPluginLandingPageLocalDefault,
  ApolloServerPluginLandingPageProductionDefault,
} from '@apollo/server/plugin/landingPage/default';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';

export interface IGraphQLContext extends IContext, BaseContext {
  loaders: ReturnType<typeof initLoaders>;
}

export interface IGraphQLSubscriptionContext extends Pick<IContext, 'userId'> {
  readonly userId: string | null;
}

interface IGraphQLSubscriptionConnectionParams {
  /**
   * If you want to determine who is making the request and do AuthN/AuthZ checks based on that user,
   * make sure the frontend client passes the `sessionHandle` variable which they can retrieve by
   * reading the Access Token Payload from the frontend client using the `supertokens-website` SDK.
   * */
  sessionHandle?: string;
}

// By default, this also limits nested lists and fields that reference themselves. e.g. friends of friends of friends.
// https://github.com/graphile/depth-limit#options
const validationRules = [depthLimit({ maxDepth: 10 })];

/**
 * Turns an error into what the client receives, both over HTTP and WebSocket.
 */
const formatError = (formattedError: GraphQLFormattedError, error: unknown): GraphQLFormattedError => {
  // Errors raised by GraphQL itself because of a bad request (e.g. syntax, validation, invalid variables)
  // already have the proper error code so there's no need to normalize them.
  if (
    unwrapResolverError(error) instanceof GraphQLError &&
    formattedError.extensions?.code !== ApolloServerErrorCode.INTERNAL_SERVER_ERROR
  ) {
    return formattedError;
  }

  const err = handleError(error as Error);

  return {
    ...formattedError,
    message: err.message,
    extensions: {
      ...formattedError.extensions,
      code: err.errorCodename,
      data: err.payload,
      stacktrace: err.stack,
    },
  };
};

/**
 * Over HTTP, Apollo gives errors without a code one of its own before it calls `formatError`. This does the same for WebSocket.
 */
const formatWebSocketError = (error: GraphQLError, defaultCode: ApolloServerErrorCode): GraphQLFormattedError =>
  formatError({ ...error.toJSON(), extensions: { code: defaultCode, ...error.extensions } }, error.cause ?? error);

export const initApolloGraphqlServer = async (app: Express, httpServer: Server): Promise<ApolloServer<IGraphQLContext>> => {
  const GRAPHQL_PATH = '/graphql';
  const schema = await initializeSchema();

  ///////////////////////////////////////
  // Setup GraphQL Subscription Server //
  ///////////////////////////////////////

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: GRAPHQL_PATH,
  });
  const serverCleanup = useServer(
    {
      schema,
      context: async (ctx): Promise<IGraphQLSubscriptionContext> => {
        // As for why we're taking `connectionParams` as an example is because it's what you can pass from Apollo CLient
        // https://www.apollographql.com/docs/apollo-server/data/subscriptions/#example-authentication-with-apollo-client
        const connectionParams = (ctx.connectionParams ?? {}) as IGraphQLSubscriptionConnectionParams;

        let userId: string | null = null;
        if (connectionParams.sessionHandle) {
          const sessionHandle = connectionParams.sessionHandle as string;

          const sessionInformation: SessionInformation | undefined = await Session.getSessionInformation(sessionHandle).catch(
            () => undefined,
          );

          userId = sessionInformation?.userId ?? null;
        }

        return {
          userId,
        };
      },

      // These do what Apollo does for requests over HTTP.
      validate: (schemaToUse, document) => validate(schemaToUse, document, [...specifiedRules, ...validationRules]),
      onNext: (ctx, id, payload, args, result) => ({
        ...result,
        errors: result.errors?.map((error) =>
          // Errors from resolvers have a path. The others are about the request, e.g. an invalid variable.
          formatWebSocketError(error, error.path ? ApolloServerErrorCode.INTERNAL_SERVER_ERROR : ApolloServerErrorCode.BAD_USER_INPUT),
        ),
      }),
      onError: (ctx, id, payload, errors) =>
        errors.map((error) =>
          // Errors with a cause happened while waiting for events. The others are about the request, e.g. an unknown field.
          formatWebSocketError(
            error,
            error.cause ? ApolloServerErrorCode.INTERNAL_SERVER_ERROR : ApolloServerErrorCode.GRAPHQL_VALIDATION_FAILED,
          ),
        ),

      // Only used for queries and mutations. They need the context of an HTTP request, e.g. to set cookies when logging in.
      execute: () => ({
        errors: [
          new GraphQLError('Only subscriptions are supported over WebSocket.', { extensions: { code: ApolloServerErrorCode.BAD_REQUEST } }),
        ],
      }),

      onConnect: async (ctx) => {
        if (!env.isProduction) console.info('Client connected');

        /**
         * FIXME: Think about how you want to handle your authentication with WebSockets.
         * You could check `sessionHandle` from `connectionParams` here and return false if it's invalid.
         *
         * Here are some recipes you can use as reference:
         * - https://the-guild.dev/graphql/ws/recipes#server-usage-with-ws-and-custom-auth-handling
         * - https://the-guild.dev/graphql/ws/recipes#ws-server-and-client-auth-usage-with-token-expiration-validation-and-refresh
         */
      },
      onDisconnect: () => {
        if (!env.isProduction) console.info('Client disconnected');
      },
    },
    wsServer,
  );

  /////////////////////////
  // Setup Apollo Server //
  /////////////////////////

  const apolloServer = new ApolloServer<IGraphQLContext>({
    schema,
    introspection: !env.isProduction,
    formatError,
    validationRules,
    plugins: [
      // Proper shutdown for the HTTP Server.
      ApolloServerPluginDrainHttpServer({ httpServer }),
      // Proper shutdown for the WebSocket Server.
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
      // GraphQL endpoint landing page.
      env.isProduction
        ? ApolloServerPluginLandingPageProductionDefault({ includeCookies: true })
        : ApolloServerPluginLandingPageLocalDefault({ includeCookies: true }),
    ],

    // We're handling these ourselves in `src/app.ts` because there are other connections to clean up.
    stopOnTerminationSignals: false,
  });
  await apolloServer.start();

  app.use(
    GRAPHQL_PATH,
    expressMiddleware(apolloServer, {
      context: async ({ req }) => {
        const context: IContext = {
          ...req.context,
        };

        const graphqlContext: IGraphQLContext = {
          ...context,
          loaders: initLoaders({ ...context }),
        };

        return graphqlContext;
      },
    }),
  );

  return apolloServer;
};
