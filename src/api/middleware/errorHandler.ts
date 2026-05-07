import { Request, Response } from 'express';
import { SYSTEM_INTERNAL } from '../errors';
import { fail } from '../envelope';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: any) {
  const requestId = (res as any).getHeader?.('X-Request-Id') ?? 'unknown';
  console.error(`[${requestId}] unhandled:`, err);
  res.status(SYSTEM_INTERNAL.http).json(fail(SYSTEM_INTERNAL.code, 'Internal server error'));
}
