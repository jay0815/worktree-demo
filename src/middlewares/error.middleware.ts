import type { ErrorRequestHandler, Request, Response } from 'express';
import { AppError, ErrorCode } from '../utils/errors';
import { fail } from '../utils/response';

export const notFound = (_req: Request, res: Response): void => {
  fail(res, 404, ErrorCode.NOT_FOUND, 'route not found');
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // express.json() 抛出的 SyntaxError 走这里
  if (err instanceof SyntaxError && 'body' in err) {
    fail(res, 400, ErrorCode.VALIDATION_ERROR, 'invalid JSON body');
    return;
  }
  if (err instanceof AppError) {
    fail(res, err.status, err.code, err.message);
    return;
  }
  console.error('[unhandled]', err);
  fail(res, 500, ErrorCode.INTERNAL_ERROR, 'internal server error');
};
