import type { ErrorHandler } from '#shared/types';
import { BaseError } from '../base.error.ts';

/**
 * Handles client errors thrown by Express and its body parsers. e.g. malformed JSON or the request body being too large.
 *
 * These are created with https://github.com/jshttp/http-errors where `expose` tells whether the message is safe
 * to be sent to the client.
 */
export const httpErrorHandler: ErrorHandler = (err) => {
  if ('expose' in err && err.expose === true && 'statusCode' in err && typeof err.statusCode === 'number') {
    return new BaseError({
      errorCodename: 'BAD_REQUEST',
      httpStatusCode: err.statusCode,
      message: err.message,
      originalError: err,
    });
  }

  return null;
};
