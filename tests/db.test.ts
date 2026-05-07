import { rowToTodo } from '../src/db';

describe('rowToTodo', () => {
  it('converts snake_case to camelCase and 0/1 to boolean', () => {
    const row = {
      id: 1,
      title: 'test',
      completed: 0,
      created_at: '2026-05-01T00:00:00.000Z',
    };
    expect(rowToTodo(row as any)).toEqual({
      id: 1,
      title: 'test',
      completed: false,
      createdAt: '2026-05-01T00:00:00.000Z',
    });
  });

  it('converts completed 1 to true', () => {
    const row = {
      id: 2,
      title: 'done',
      completed: 1,
      created_at: '2026-05-02T00:00:00.000Z',
    };
    expect(rowToTodo(row as any).completed).toBe(true);
  });
});
