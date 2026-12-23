import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { request, login } = await startApp();

test('requires a session', async () => {
  const response = await request('/api/v1/users');

  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    code: 'UNAUTHENTICATED',
    message: 'Unauthenticated. Please try logging in again.',
    data: { $errorId: expect.any(String) },
    stacktrace: expect.stringContaining('ErrorID: '),
  });

  const singleUserResponse = await request(`/api/v1/users/${randomUUID()}`);
  expect(singleUserResponse.status).toBe(401);
});

test('returns a page of users, oldest first', async () => {
  const secondUser = await createUser({ createdAt: new Date('2000-01-02') });
  await createUser({ createdAt: new Date('2000-01-03') });
  await createUser({ createdAt: new Date('2000-01-01') });

  const response = await request('/api/v1/users?offset=1&limit=1', { headers: await login(await createUser()) });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: [expect.objectContaining({ id: secondUser.id })] });
});

test('returns a user', async () => {
  const user = await createUser({ middleName: 'Santos' });

  const response = await request(`/api/v1/users/${user.id}`, { headers: await login(user) });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    id: user.id,
    email: user.email,
    firstName: 'Juan',
    middleName: 'Santos',
    lastName: 'dela Cruz',
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  });
});

test('responds with 404 if the user does not exist', async () => {
  const id = randomUUID();

  const response = await request(`/api/v1/users/${id}`, { headers: await login(await createUser()) });

  expect(response.status).toBe(404);
  expect(await response.json()).toMatchObject({ code: 'NOT_FOUND', message: `User (${id}) not found.` });
});
