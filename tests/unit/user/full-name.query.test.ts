import { fullNameResolver } from '#modules/user/graphql/resolvers/full-name.query.ts';
import { expect, test } from 'vitest';

test.for([
  { name: 'all names', user: { firstName: 'Juan', middleName: 'Santos', lastName: 'dela Cruz' }, fullName: 'Juan Santos dela Cruz' },
  { name: 'no middle name', user: { firstName: 'Juan', middleName: null, lastName: 'dela Cruz' }, fullName: 'Juan dela Cruz' },
  { name: 'extra spaces', user: { firstName: ' Juan ', middleName: ' ', lastName: 'dela Cruz' }, fullName: 'Juan dela Cruz' },
])('returns the full name of a user with $name', async ({ user, fullName }) => {
  // The generated type also allows a resolver object and has three more parameters, which this resolver doesn't use.
  const resolve = fullNameResolver as (parent: typeof user) => Promise<string>;

  expect(await resolve(user)).toBe(fullName);
});
