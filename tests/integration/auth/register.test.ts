import { db } from '#db';
import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { request, login } = await startApp();

test('creates a user that can log in', async () => {
  const input = { email: 'juan@app.com', password: 'my-password', firstName: 'Juan', lastName: 'dela Cruz' };

  const response = await request('/api/v1/auth/register', { method: 'POST', body: input });
  expect(response.status).toBe(200);

  const user = await db.selectFrom('users').selectAll().where('email', '=', input.email).executeTakeFirstOrThrow();
  expect(user).toMatchObject({ firstName: 'Juan', middleName: null, lastName: 'dela Cruz' });
  expect(user.hashedPassword).not.toContain(input.password);

  expect(await login(input)).toEqual({ cookie: expect.stringContaining('sAccessToken=') });
});

test('rejects an email that is already taken', async () => {
  const { email } = await createUser();

  const response = await request('/api/v1/auth/register', {
    method: 'POST',
    body: { email, password: 'my-password', firstName: 'Juan', lastName: 'dela Cruz' },
  });

  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({ code: 'BAD_INPUT', data: { email: ['Email already taken'] } });
});

test('lists the fields that are invalid', async () => {
  const response = await request('/api/v1/auth/register', { method: 'POST', body: { email: 'not-an-email' } });

  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({
    code: 'BAD_INPUT',
    data: {
      email: ['Invalid email address'],
      password: [expect.any(String)],
      firstName: [expect.any(String)],
      lastName: [expect.any(String)],
    },
  });
});
