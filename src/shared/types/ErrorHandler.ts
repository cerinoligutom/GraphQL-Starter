import type { BaseError } from '#errors/base.error.ts';

export type ErrorHandler = (err: Error) => BaseError | null;
