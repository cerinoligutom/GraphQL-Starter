import { pubSubEngine } from '#graphql/pubsub.ts';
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
