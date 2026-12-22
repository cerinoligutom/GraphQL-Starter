import { BaseError } from './base.error.ts';

export class BadInputError extends BaseError {
  constructor(payload: Record<string, string[] | undefined>) {
    super({
      errorCodename: 'BAD_INPUT',
      httpStatusCode: 422,
      message: 'The server cannot process your input.',
      payload,
    });
  }
}
