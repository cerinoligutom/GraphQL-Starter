import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { request } = await startApp();

test('returns the user and starts a session', async () => {
  const user = await createUser({ firstName: 'Maria' });

  const response = await request('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'st-auth-mode': 'cookie' },
    body: { email: user.email, password: user.password },
  });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    user: {
      id: user.id,
      email: user.email,
      firstName: 'Maria',
      middleName: null,
      lastName: 'dela Cruz',
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
  });
  expect(response.headers.getSetCookie()).toEqual([
    expect.stringMatching(/^sAccessToken=.+HttpOnly/),
    expect.stringMatching(/^sRefreshToken=.+HttpOnly/),
  ]);
});

test('rejects a wrong password', async () => {
  const { email } = await createUser();

  const response = await request('/api/v1/auth/login', { method: 'POST', body: { email, password: 'wrong' } });

  expect(response.status).toBe(401);
  expect(await response.json()).toMatchObject({ code: 'UNAUTHENTICATED', message: 'Invalid username/email or password' });
  expect(response.headers.getSetCookie()).toEqual([]);
});

test('rejects a body that is not valid JSON', async () => {
  const response = await request('/api/v1/auth/login', { method: 'POST', body: '{ email' });

  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ code: 'BAD_REQUEST' });
});
