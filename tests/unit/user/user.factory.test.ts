import { userFactory } from '#modules/user/factories/user.factory.ts';
import { expect, test } from 'vitest';

const user = {
  id: '3a8f0c1e-7d5b-4c7e-9b0a-2f6d1e4c8b7a',
  email: 'juan@app.com',
  firstName: 'Juan',
  middleName: null,
  lastName: 'dela Cruz',
  hashedPassword: 'secret-hash',
  createdAt: new Date('2026-01-02T03:04:05.000Z'),
  updatedAt: new Date('2026-02-03T04:05:06.000Z'),
};

test('the REST responses have ISO dates and no password', () => {
  expect(userFactory.toFullResponse(user)).toStrictEqual({
    id: user.id,
    email: 'juan@app.com',
    firstName: 'Juan',
    middleName: null,
    lastName: 'dela Cruz',
    createdAt: '2026-01-02T03:04:05.000Z',
    updatedAt: '2026-02-03T04:05:06.000Z',
  });
  expect(userFactory.toSimpleResponse(user)).toStrictEqual({ id: user.id });
});

test('the GraphQL type has no password', () => {
  expect(userFactory.createGQLUser(user)).not.toHaveProperty('hashedPassword');
});
