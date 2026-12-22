import { InternalServerError } from '../internal-server.error.ts';
import { BaseError } from '../base.error.ts';
import type { ErrorHandler } from '#shared/types';
import { DatabaseError } from '../database.error.ts';
import { env } from '#config/environment.ts';
import { unwrapResolverError } from '@apollo/server/errors';
import { httpErrorHandler } from './http.error-handler.ts';
import { pgErrorHandler } from './pg.error-handler.ts';

/**
 * Handles the error and normalizes it to the application's `BaseError`.
 *
 * This function should only be called on the edges of your interface layer.
 * When it's about to respond to your client for errors.
 *
 * @param unknownError Any instance of the Error class.
 */
export function handleError(unknownError: Error): BaseError {
  // Extract the original error from GraphQL Resolver errors.
  let error = unwrapResolverError(unknownError) as Error;

  // If it still isn't a known Error, meaning it doesn't inherit BaseError,
  // try our custom error handlers which normalizes 3rd party errors into
  // our custom errors.
  if (!(error instanceof BaseError)) {
    // Only pass custom error handlers here to keep this file clean
    // and maintain single responsibility. Do not handle unknown
    // errors on your custom error handlers. Instead, return "null"
    // so that it gets normalized into our custom InternalServerError
    // class after this step.
    const errorHandlers: ErrorHandler[] = [pgErrorHandler, httpErrorHandler];

    for (const errorHandler of errorHandlers) {
      const normalizedError = errorHandler(error);

      if (normalizedError) {
        error = normalizedError;
        break;
      }
    }
  }

  // If the unknown error doesn't normalize into our BaseError
  if (!(error instanceof BaseError)) {
    // Then it's a truly unknown and unhandled error so we normalize it
    // into our custom InternalServerError.
    error = new InternalServerError('An unhandled error has occurred', error);
  }

  // At this point, we're confident it'll be a BaseError so we'll assert it.
  const baseError = error as BaseError;

  // Log server errors before anything gets obscured below. The stack starts with the error ID which is also
  // sent to the client as `$errorId` so you can trace the error a client is reporting back to this log.
  if (baseError.httpStatusCode >= 500) {
    console.error(baseError.stack);
  }

  // During production, you might want to do something with the error object.
  if (env.isProduction) {
    // Such as obscuring Database Errors on production
    if (baseError instanceof DatabaseError) {
      baseError.message = 'Oops! Something went wrong in the database.';
      baseError.payload = { $errorId: baseError.errorId };
    }

    // Not returning the stacktrace
    baseError.stack = undefined;
  }

  return baseError;
}
