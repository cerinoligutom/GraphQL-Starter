import type { IBaseErrorConstructorArgs } from './base.error.ts';
import { BaseError } from './base.error.ts';

type IDatabaseErrorConstructorArgs = Omit<IBaseErrorConstructorArgs, 'errorCodename'>;

export class DatabaseError extends BaseError {
  constructor(args: IDatabaseErrorConstructorArgs) {
    super({
      ...args,
      errorCodename: 'DATABASE_ERROR',
    });
  }
}
