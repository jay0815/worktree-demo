import express from 'express';
import { todoDB } from './db';

const app = express();
app.use(express.json());

// GET /todos - 列表
app.get('/todos', (_req, res) => {
  res.json(todoDB.getAll());
});

// GET /todos/:id - 单条
app.get('/todos/:id', (req, res) => {
  const todo = todoDB.getById(Number(req.params.id));
  if (!todo) {
    res.status(404).json({ error: 'Todo not found' });
    return;
  }
  res.json(todo);
});

// POST /todos - 创建
app.post('/todos', (req, res) => {
  const { title } = req.body;
  if (!title || typeof title !== 'string') {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const todo = todoDB.create(title);
  res.status(201).json(todo);
});

// PUT /todos/:id - 更新
app.put('/todos/:id', (req, res) => {
  const id = Number(req.params.id);
  const { title, completed } = req.body;

  if (title !== undefined && typeof title !== 'string') {
    res.status(400).json({ error: 'title must be a string' });
    return;
  }
  if (completed !== undefined && typeof completed !== 'boolean') {
    res.status(400).json({ error: 'completed must be a boolean' });
    return;
  }

  const existing = todoDB.getById(id);
  if (!existing) {
    res.status(404).json({ error: 'Todo not found' });
    return;
  }

  const updated = todoDB.update(
    id,
    title ?? existing.title,
    completed ?? existing.completed
  );
  res.json(updated);
});

// DELETE /todos/:id - 删除
app.delete('/todos/:id', (req, res) => {
  const success = todoDB.delete(Number(req.params.id));
  if (!success) {
    res.status(404).json({ error: 'Todo not found' });
    return;
  }
  res.status(204).send();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
