import { createClient } from 'graphql-ws';
import { expect, onTestFinished, test, vi } from 'vitest';
import { startApp } from '../helpers/start-app.ts';

const { webSocketUrl } = await startApp();

test('receives published events', async () => {
  // This example subscription starts a timer that never stops. On a slow machine, it could publish an event after the app
  // has disconnected from Redis, which fails the test run. Going back to the real timers gets rid of it.
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'], shouldAdvanceTime: true });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  const client = createClient({ url: webSocketUrl });
  onTestFinished(() => client.dispose());

  const subscription = client.iterate({ query: 'subscription { _dummy { dummy } }' });
  const { value } = await subscription.next();

  expect(value).toEqual({ data: { _dummy: { dummy: expect.stringMatching(/^Dummy Subscription Resolver Tick # \d+$/) } } });
});
