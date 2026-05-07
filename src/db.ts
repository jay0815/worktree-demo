import Database from 'better-sqlite3';
import { PageParams } from './api/pagination';

const db = new Database('todos.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string;
}

interface TodoRow {
  id: number;
  title: string;
  completed: number;
  created_at: string;
}

export function rowToTodo(row: unknown): Todo {
  const r = row as TodoRow;
  return {
    id: r.id,
    title: r.title,
    completed: Boolean(r.completed),
    createdAt: r.created_at,
  };
}

export const todoDB = {
  getAll(): Todo[] {
    return db.prepare('SELECT * FROM todos ORDER BY created_at DESC').all().map(rowToTodo);
  },

  getById(id: number): Todo | undefined {
    const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
    return row ? rowToTodo(row) : undefined;
  },

  list(page: PageParams): Todo[] {
    return db
      .prepare('SELECT * FROM todos ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all(page.pageSize, page.offset)
      .map(rowToTodo);
  },

  count(): number {
    const row = db.prepare('SELECT COUNT(*) as count FROM todos').get();
    return (row as { count: number }).count;
  },

  create(title: string): Todo {
    const stmt = db.prepare('INSERT INTO todos (title) VALUES (?)');
    const result = stmt.run(title);
    return this.getById(Number(result.lastInsertRowid))!;
  },

  update(id: number, title: string, completed: boolean): Todo | null {
    const stmt = db.prepare('UPDATE todos SET title = ?, completed = ? WHERE id = ?');
    const result = stmt.run(title, completed ? 1 : 0, id);
    if (result.changes === 0) return null;
    return this.getById(id)!;
  },

  delete(id: number): boolean {
    const stmt = db.prepare('DELETE FROM todos WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  },
};
