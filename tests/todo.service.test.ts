import { afterEach, describe, expect, it } from 'vitest';
import {
  __resetStore,
  createTodo,
  deleteTodo,
  getTodo,
  queryTodos,
  setCompleted,
  updateTodo,
} from '../src/services/todo.service';
import { AppError } from '../src/utils/errors';

afterEach(() => __resetStore());

describe('todo.service', () => {
  it('creates a todo with sane defaults', () => {
    const t = createTodo({ title: 'a' });
    expect(typeof t.id).toBe('string');
    expect(t.completed).toBe(false);
    expect(t.createdAt).toBe(t.updatedAt);
  });

  it('throws NOT_FOUND when getting missing id', () => {
    expect(() => getTodo('does-not-exist')).toThrowError(AppError);
  });

  it('updates partial fields and refreshes updatedAt', async () => {
    const t = createTodo({ title: 'a', description: 'd' });
    await new Promise((r) => setTimeout(r, 5));
    const u = updateTodo(t.id, { completed: true });
    expect(u.completed).toBe(true);
    expect(u.title).toBe('a');
    expect(u.description).toBe('d');
    expect(u.updatedAt > t.updatedAt).toBe(true);
  });

  it('clears description when explicit null is passed', () => {
    const t = createTodo({ title: 'a', description: 'd' });
    const u = updateTodo(t.id, { description: null });
    expect(u.description).toBeUndefined();
  });

  it('rejects update / delete on missing id with AppError', () => {
    expect(() => updateTodo('nope', { title: 'x' })).toThrowError(AppError);
    expect(() => deleteTodo('nope')).toThrowError(AppError);
    expect(() => setCompleted('nope', true)).toThrowError(AppError);
  });

  it('filters by completed', () => {
    createTodo({ title: 'a' });
    const b = createTodo({ title: 'b' });
    setCompleted(b.id, true);
    const r = queryTodos({ completed: true, page: 1, pageSize: 10 });
    expect(r.list).toHaveLength(1);
    expect(r.list[0]!.id).toBe(b.id);
    expect(r.pagination.total).toBe(1);
  });

  it('filters by keyword across title and description (case-insensitive)', () => {
    createTodo({ title: 'apple pie' });
    createTodo({ title: 'banana', description: 'has APPLE inside' });
    createTodo({ title: 'cherry' });
    const r = queryTodos({ keyword: 'apple', page: 1, pageSize: 10 });
    expect(r.list).toHaveLength(2);
    expect(r.pagination.total).toBe(2);
  });

  it('paginates correctly', () => {
    for (let i = 0; i < 25; i++) createTodo({ title: `t${i}` });
    const r = queryTodos({ page: 2, pageSize: 10 });
    expect(r.list).toHaveLength(10);
    expect(r.pagination.totalPages).toBe(3);
    expect(r.pagination.total).toBe(25);
    expect(r.pagination.page).toBe(2);
  });

  it('returns empty list with totalPages=0 when nothing matches', () => {
    createTodo({ title: 'a' });
    const r = queryTodos({ keyword: 'xyz', page: 1, pageSize: 10 });
    expect(r.list).toHaveLength(0);
    expect(r.pagination.total).toBe(0);
    expect(r.pagination.totalPages).toBe(0);
  });

  it('deletes and then 404 on get', () => {
    const t = createTodo({ title: 'x' });
    deleteTodo(t.id);
    expect(() => getTodo(t.id)).toThrowError(AppError);
  });
});
