import { expect, test } from 'vitest';
import { startApp } from './helpers/start-app.ts';

const { request } = await startApp();

const preflight = (origin: string) =>
  request('/api/v1/users', { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'GET' } });

test('allows requests with cookies from localhost', async () => {
  const response = await preflight('http://localhost:3000');

  expect(response.status).toBe(204);
  expect(Object.fromEntries(response.headers)).toMatchObject({
    'access-control-allow-origin': 'http://localhost:3000',
    'access-control-allow-credentials': 'true',
    // Used by the frontend SDK of SuperTokens
    'access-control-allow-headers': expect.stringContaining('st-auth-mode'),
  });
});

test('does not allow other origins', async () => {
  const response = await preflight('https://example.com');

  expect(response.headers.has('access-control-allow-origin')).toBe(false);
});
