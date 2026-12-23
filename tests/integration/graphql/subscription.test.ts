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

test('formats errors that are thrown by a resolver', async () => {
  vi.spyOn(dummyPubSub, 'asyncIterableIterator').mockImplementationOnce(() => {
    throw new UnauthenticatedError();
  });

  expect(await subscribe('subscription { _dummy { dummy } }')).toMatchObject({
    errors: [{ message: 'Unauthenticated. Please try logging in again.', extensions: { code: 'UNAUTHENTICATED' } }],
  });
});

// Over HTTP, Apollo treats these as internal errors too.
test('hides errors that have no code', async () => {
  vi.spyOn(dummyPubSub, 'asyncIterableIterator').mockImplementationOnce(() => {
    throw new GraphQLError('relation "users" does not exist');
  });

  expect(await subscribe('subscription { _dummy { dummy } }')).toMatchObject({
    errors: [{ message: 'An unhandled error has occurred', extensions: { code: 'INTERNAL_SERVER_ERROR' } }],
  });
});

test('formats errors that happen while waiting for events', async () => {
  vi.spyOn(pubSubEngine, 'subscribe').mockRejectedValueOnce(new Error('connect ECONNREFUSED 10.0.0.1:6379'));

  await expect(subscribe('subscription { _dummy { dummy } }')).rejects.toMatchObject([
    { message: 'An unhandled error has occurred', extensions: { code: 'INTERNAL_SERVER_ERROR' } },
  ]);
});
