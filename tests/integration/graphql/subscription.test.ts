import { UnauthenticatedError } from '#errors';
import { pubSubEngine } from '#graphql/pubsub.ts';
import { dummyPubSub } from '#modules/_/graphql/pubsub';
import { GraphQLError } from 'graphql';
import { createClient } from 'graphql-ws';
import { afterAll, expect, test, vi } from 'vitest';
import { startApp } from '../helpers/start-app.ts';

const { webSocketUrl } = await startApp();

const client = createClient({ url: webSocketUrl, retryAttempts: 0 });
afterAll(() => client.dispose());

/** Returns the first event. */
const subscribe = async (query: string) => {
  const { value } = await client.iterate({ query }).next();
  return value;
};

test('receives published events', async () => {
  const event = await subscribe('subscription { _dummy { dummy } }');

  expect(event).toEqual({ data: { _dummy: { dummy: expect.stringMatching(/^Dummy Subscription Resolver Tick # \d+$/) } } });
});

test('keeps running when an event cannot be published', async () => {
  const publish = vi.spyOn(pubSubEngine, 'publish').mockRejectedValueOnce(new Error('Connection is closed.'));

  void subscribe('subscription { _dummy { dummy } }');

  // An error that isn't handled would crash the app. Here, Vitest reports it and the run fails.
  await vi.waitFor(() => expect(publish).toHaveBeenCalled(), 5000);
});

test('rejects queries and mutations', async () => {
  const response = { errors: [{ message: 'Only subscriptions are supported over WebSocket.', extensions: { code: 'BAD_REQUEST' } }] };

  expect(await subscribe('{ _dummy }')).toEqual(response);
  expect(await subscribe('mutation { _dummy }')).toEqual(response);
});

const internalError = { message: 'An unhandled error has occurred', extensions: { code: 'INTERNAL_SERVER_ERROR' } };

test.for([
  { name: 'our own errors', error: new UnauthenticatedError(), expected: { extensions: { code: 'UNAUTHENTICATED' } } },
  { name: 'unknown errors', error: new Error('secret'), expected: internalError },
  { name: 'GraphQL errors without a code', error: new GraphQLError('secret'), expected: internalError },
  {
    name: 'GraphQL errors with a code',
    error: new GraphQLError('Not allowed', { extensions: { code: 'FORBIDDEN' } }),
    expected: { message: 'Not allowed', extensions: { code: 'FORBIDDEN' } },
  },
])('formats $name', async ({ error, expected }) => {
  vi.spyOn(dummyPubSub, 'asyncIterableIterator').mockImplementationOnce(() => {
    throw error;
  });
  expect(await subscribe('subscription { _dummy { dummy } }')).toMatchObject({ errors: [expected] });

  // While waiting for events. In this case, the error also ends the subscription.
  vi.spyOn(pubSubEngine, 'subscribe').mockRejectedValueOnce(error);
  await expect(subscribe('subscription { _dummy { dummy } }')).rejects.toMatchObject([expected]);
});

test('explains what is wrong with a request', async () => {
  await expect(subscribe('subscription { nope }')).rejects.toMatchObject([
    { message: 'Cannot query field "nope" on type "Subscription".', extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } },
  ]);

  expect(await subscribe('subscription ($skip: Boolean!) { _dummy { dummy @skip(if: $skip) } }')).toMatchObject({
    errors: [{ message: expect.stringContaining('Variable "$skip"'), extensions: { code: 'BAD_USER_INPUT' } }],
  });
});
