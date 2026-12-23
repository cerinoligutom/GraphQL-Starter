import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { graphql, login } = await startApp();

test('formats errors that are thrown by a resolver', async () => {
  const response = await graphql('{ users { id } }');

  expect(response).toEqual({
    data: null,
    errors: [
      {
        message: 'Unauthenticated. Please try logging in again.',
        locations: [{ line: 1, column: 3 }],
        path: ['users'],
        extensions: {
          code: 'UNAUTHENTICATED',
          data: { $errorId: expect.any(String) },
          stacktrace: expect.stringContaining('ErrorID: '),
        },
      },
    ],
  });
});

test('includes the invalid fields in a BAD_INPUT error', async () => {
  const response = await graphql('{ users(limit: 101) { id } }', { headers: await login(await createUser()) });

  expect(response).toMatchObject({ errors: [{ extensions: { code: 'BAD_INPUT', data: { limit: [expect.any(String)] } } }] });
});

// These don't go through our own error handler. See `formatError` in `src/graphql/index.ts`.
test.for([
  { name: 'a syntax error', query: '{ users {', code: 'GRAPHQL_PARSE_FAILED' },
  { name: 'an unknown field', query: '{ nope }', code: 'GRAPHQL_VALIDATION_FAILED' },
  // Rejected by the depth limit because `fields` is used inside of itself.
  {
    name: 'a query that is too deep',
    query: '{ __schema { types { fields { type { fields { name } } } } } }',
    code: 'GRAPHQL_VALIDATION_FAILED',
  },
  {
    name: 'an invalid variable',
    query: 'query ($limit: Int) { users(limit: $limit) { id } }',
    variables: { limit: 'abc' },
    code: 'BAD_USER_INPUT',
  },
])('keeps the error code for $name', async ({ query, variables, code }) => {
  const response = await graphql(query, { variables });

  expect(response).toMatchObject({ errors: [{ extensions: { code } }] });
});
