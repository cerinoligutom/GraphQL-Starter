import { db } from '#db';
import { sql } from 'kysely';
import { expect, onTestFinished, test, vi } from 'vitest';
import { createUser } from './helpers/create-user.ts';
import { startApp } from './helpers/start-app.ts';

// Runs before the imports above, which is when the app reads its environment variables.
vi.hoisted(() => {
  process.env.NODE_ENV = 'production';
});

const { request, graphql, login } = await startApp();

test('the superadmin shortcut is not available', async () => {
  const response = await request('/api/v1/auth/login/superadmin');

  expect(response.status).toBe(404);
});

test('errors do not include a stack trace', async () => {
  const response = await request('/api/v1/users');

  expect(await response.json()).toEqual({
    code: 'UNAUTHENTICATED',
    message: 'Unauthenticated. Please try logging in again.',
    data: { $errorId: expect.any(String) },
  });

  expect(await graphql('{ users { id } }')).toEqual({
    data: null,
    errors: [expect.objectContaining({ extensions: { code: 'UNAUTHENTICATED', data: { $errorId: expect.any(String) } } })],
  });
});

test('database errors do not include any details', async () => {
  const headers = await login(await createUser());

  await sql`ALTER TABLE users RENAME TO users_backup`.execute(db);
  onTestFinished(async () => {
    await sql`ALTER TABLE users_backup RENAME TO users`.execute(db);
  });

  const expected = { code: 'DATABASE_ERROR', data: { $errorId: expect.any(String) } };

  const response = await request('/api/v1/users', { headers });
  expect(await response.json()).toEqual({ message: 'Oops! Something went wrong in the database.', ...expected });

  expect(await graphql('{ users { id } }', { headers })).toEqual({
    data: null,
    errors: [expect.objectContaining({ message: 'Oops! Something went wrong in the database.', extensions: expected })],
  });
});

test('GraphQL introspection is disabled', async () => {
  const response = await graphql('{ __schema { queryType { name } } }');

  expect(response).toMatchObject({ errors: [{ extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }] });
});

// During development it is one. See `cors.test.ts`.
test('localhost is not an allowed origin', async () => {
  const response = await request('/api/v1/users', {
    method: 'OPTIONS',
    headers: { origin: 'http://localhost:3000', 'access-control-request-method': 'GET' },
  });

  expect(response.headers.has('access-control-allow-origin')).toBe(false);
});
