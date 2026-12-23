import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { request, login } = await startApp();

test('a session can be refreshed', async () => {
  const user = await createUser();

  const response = await request('/api/v1/auth/session/refresh', { method: 'POST', headers: await login(user) });

  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toEqual([
    expect.stringMatching(/^sAccessToken=.+HttpOnly/),
    expect.stringMatching(/^sRefreshToken=.+HttpOnly/),
  ]);
});

test('logging out ends the session', async () => {
  const headers = await login(await createUser());

  const response = await request('/api/v1/auth/logout', { method: 'POST', headers });
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toEqual([expect.stringMatching(/^sAccessToken=;/), expect.stringMatching(/^sRefreshToken=;/)]);

  const refreshResponse = await request('/api/v1/auth/session/refresh', { method: 'POST', headers });
  expect(refreshResponse.status).toBe(401);
  expect(await refreshResponse.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
});
