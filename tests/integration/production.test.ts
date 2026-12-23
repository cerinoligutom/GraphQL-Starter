import { expect, test, vi } from 'vitest';
import { startApp } from './helpers/start-app.ts';

// Runs before the imports above, which is when the app reads its environment variables.
vi.hoisted(() => {
  process.env.NODE_ENV = 'production';
});

const { request, graphql } = await startApp();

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

test('GraphQL introspection is disabled', async () => {
  const response = await graphql('{ __schema { queryType { name } } }');

  expect(response).toMatchObject({ errors: [{ extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }] });
});
