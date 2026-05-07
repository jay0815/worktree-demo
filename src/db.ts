import Database from 'better-sqlite3';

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
  created_at: string;
}

export const todoDB = {
  getAll(): Todo[] {
    return db.prepare('SELECT * FROM todos ORDER BY created_at DESC').all() as Todo[];
  },

  getById(id: number): Todo | undefined {
    return db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as Todo | undefined;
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
