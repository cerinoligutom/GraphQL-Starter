import { expect, test } from 'vitest';
import { createUser } from '../helpers/create-user.ts';
import { startApp } from '../helpers/start-app.ts';

const { graphql, login } = await startApp();

test('returns the users with their full name', async () => {
  const user = await createUser({ firstName: ' Juan ', middleName: 'Santos' });

  const response = await graphql('query ($limit: Int) { users(limit: $limit) { id fullName createdAt } }', {
    variables: { limit: 100 },
    headers: await login(user),
  });

  // Only looks for the user of this test, because other tests in this file could add users too.
  const expectedUser = { id: user.id, fullName: 'Juan Santos dela Cruz', createdAt: user.createdAt.toISOString() };
  expect(response).toEqual({ data: { users: expect.arrayContaining([expectedUser]) } });
});

test('returns the Date, DateTime and Time scalars in their ISO formats', async () => {
  const response = await graphql('{ _date(input: "2026-01-02") _datetime(input: "2026-01-02T03:04:05Z") _time(input: "03:04:05Z") }');

  expect(response).toEqual({ data: { _date: '2026-01-02', _datetime: '2026-01-02T03:04:05.000Z', _time: '03:04:05.000Z' } });
});
