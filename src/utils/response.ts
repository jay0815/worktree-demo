import type { Response } from 'express';
import type { Pagination } from '../types/todo';

export function ok<T>(res: Response, data: T, message = 'success'): Response {
  return res.json({ success: true, data, message });
}

export function okPaged<T>(
  res: Response,
  list: T[],
  pagination: Pagination,
  message = 'success'
): Response {
  return res.json({
    success: true,
    data: { list, pagination },
    message,
  });
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string
): Response {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
}
