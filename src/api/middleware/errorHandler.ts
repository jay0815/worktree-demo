import { Request, Response, NextFunction } from 'express';
import { SYSTEM_INTERNAL } from '../errors';
import { fail } from '../envelope';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const raw = res.getHeader('X-Request-Id');
  const requestId = typeof raw === 'string' ? raw : 'unknown';
  console.error(`[${requestId}] unhandled:`, err);
  res.status(SYSTEM_INTERNAL.http).json(fail(SYSTEM_INTERNAL.code, 'Internal server error'));
}
