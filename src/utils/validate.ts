import { AppError, ErrorCode } from './errors';
import type {
  CreateTodoInput,
  ListQuery,
  UpdateTodoInput,
} from '../types/todo';

const MAX_PAGE_SIZE = 100;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function bad(message: string): never {
  throw new AppError(ErrorCode.VALIDATION_ERROR, message);
}

export function parseCreateInput(body: unknown): CreateTodoInput {
  if (!isPlainObject(body)) bad('request body must be a JSON object');
  const { title, description } = body as Record<string, unknown>;
  if (typeof title !== 'string' || title.trim() === '') {
    bad('title is required and must be a non-empty string');
  }
  if (description !== undefined && typeof description !== 'string') {
    bad('description must be a string when provided');
  }
  return {
    title: (title as string).trim(),
    description: description as string | undefined,
  };
}

export function parseUpdateInput(body: unknown): UpdateTodoInput {
  if (!isPlainObject(body)) bad('request body must be a JSON object');
  const out: UpdateTodoInput = {};

  if ('title' in body) {
    const t = body.title;
    if (typeof t !== 'string' || t.trim() === '') {
      bad('title must be a non-empty string when provided');
    }
    out.title = (t as string).trim();
  }

  if ('description' in body) {
    const d = body.description;
    if (d !== null && typeof d !== 'string') {
      bad('description must be a string or null when provided');
    }
    out.description = d as string | null;
  }

  if ('completed' in body) {
    const c = body.completed;
    if (typeof c !== 'boolean') {
      bad('completed must be a boolean when provided');
    }
    out.completed = c as boolean;
  }

  if (Object.keys(out).length === 0) {
    bad('at least one updatable field is required');
  }
  return out;
}

export function parseCompletedToggle(body: unknown): boolean {
  if (!isPlainObject(body) || !('completed' in body)) {
    bad('completed is required');
  }
  const c = (body as Record<string, unknown>).completed;
  if (typeof c !== 'boolean') bad('completed must be a boolean');
  return c as boolean;
}

export function parseListQuery(query: Record<string, unknown>): ListQuery {
  let completed: boolean | undefined;
  if (query.completed !== undefined) {
    if (query.completed === 'true') completed = true;
    else if (query.completed === 'false') completed = false;
    else bad('completed must be "true" or "false"');
  }

  let keyword: string | undefined;
  if (query.keyword !== undefined) {
    if (typeof query.keyword !== 'string') {
      bad('keyword must be a string');
    }
    const k = (query.keyword as string).trim();
    if (k.length > 0) keyword = k;
  }

  const page = parsePositiveInt(query.page, 'page', 1);
  const pageSize = parsePositiveInt(query.pageSize, 'pageSize', 10);
  if (pageSize > MAX_PAGE_SIZE) {
    bad(`pageSize must be <= ${MAX_PAGE_SIZE}`);
  }
  return { completed, keyword, page, pageSize };
}

function parsePositiveInt(
  v: unknown,
  name: string,
  fallback: number
): number {
  if (v === undefined) return fallback;
  if (typeof v !== 'string') bad(`${name} must be a string query`);
  const n = Number(v as string);
  if (!Number.isInteger(n) || n < 1) {
    bad(`${name} must be a positive integer`);
  }
  return n;
}
