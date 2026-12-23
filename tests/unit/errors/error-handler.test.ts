import { env } from '#config/environment.ts';
import { DatabaseError, NotFoundError, handleError } from '#errors';
import pg from 'pg';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

// This is what `pg` throws if e.g. an email is already taken
const createPostgresError = () => Object.assign(new pg.DatabaseError('duplicate key value', 0, 'error'), { code: '23505', table: 'users' });

beforeEach(() => {
  // Server errors are logged. This keeps them out of the test output and lets the tests check what was logged.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  env.isProduction = false;
});

test('returns our own errors as they are', () => {
  const error = new NotFoundError();

  expect(handleError(error)).toBe(error);
  expect(console.error).not.toHaveBeenCalled();
});

test('converts database errors', () => {
  const error = handleError(createPostgresError());

  expect(error).toBeInstanceOf(DatabaseError);
  expect(error).toMatchObject({ message: 'duplicate key value', payload: { code: '23505', table: 'users' } });
});

test('converts client errors from Express', () => {
  // This is what Express throws if e.g. the body isn't valid JSON
  const error = handleError(Object.assign(new Error('Unexpected token'), { statusCode: 400, expose: true }));

  expect(error).toMatchObject({ errorCodename: 'BAD_REQUEST', httpStatusCode: 400, message: 'Unexpected token' });
});

test('converts unknown errors and logs them', () => {
  const error = handleError(new Error('Something broke'));

  expect(error).toMatchObject({ errorCodename: 'INTERNAL_SERVER_ERROR', message: 'An unhandled error has occurred' });
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Something broke'));
});

test('hides the details in production', () => {
  env.isProduction = true;

  const error = handleError(createPostgresError());

  expect(error.message).toBe('Oops! Something went wrong in the database.');
  expect(error.payload).toEqual({ $errorId: error.errorId });
  expect(error.stack).toBeUndefined();
});
