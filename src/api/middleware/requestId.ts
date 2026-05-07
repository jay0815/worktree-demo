import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare module 'express' {
  interface Request {
    requestId?: string;
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const id = req.header('X-Request-Id') ?? randomUUID();
  res.setHeader('X-Request-Id', id);
  req.requestId = id;
  next();
}
