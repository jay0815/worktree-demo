import { Router } from 'express';
import { todoDB } from '../db';
import { ok, fail } from '../api/envelope';
import { parsePageParams, pageEnvelope } from '../api/pagination';
import {
  TODO_NOT_FOUND,
  TODO_TITLE_REQUIRED,
  TODO_TITLE_TYPE,
  TODO_COMPLETED_TYPE,
  TODO_ID_INVALID,
} from '../api/errors';

export const todoRouter = Router();

function isValidId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isFinite(id) || id < 1 || !Number.isInteger(id)) return null;
  return id;
}

// GET /v1/todos - 列表
todoRouter.get('/', (req, res) => {
  const page = parsePageParams(req.query);
  const items = todoDB.list(page);
  const total = todoDB.count();
  res.status(200).json(ok(pageEnvelope(items, total, page)));
});

// GET /v1/todos/:id - 单条
todoRouter.get('/:id', (req, res) => {
  const id = isValidId(req.params.id);
  if (id === null) {
    res.status(TODO_ID_INVALID.http).json(fail(TODO_ID_INVALID.code, 'Invalid todo id'));
    return;
  }
  const todo = todoDB.getById(id);
  if (!todo) {
    res.status(TODO_NOT_FOUND.http).json(fail(TODO_NOT_FOUND.code, 'Todo not found'));
    return;
  }
  res.status(200).json(ok(todo));
});

// POST /v1/todos - 创建
todoRouter.post('/', (req, res) => {
  const { title } = req.body;
  if (title === undefined || title === null) {
    res.status(TODO_TITLE_REQUIRED.http).json(fail(TODO_TITLE_REQUIRED.code, 'title is required'));
    return;
  }
  if (typeof title !== 'string') {
    res.status(TODO_TITLE_TYPE.http).json(fail(TODO_TITLE_TYPE.code, 'title must be a string'));
    return;
  }
  const todo = todoDB.create(title);
  res.status(201).json(ok(todo));
});

// PUT /v1/todos/:id - 更新
todoRouter.put('/:id', (req, res) => {
  const id = isValidId(req.params.id);
  if (id === null) {
    res.status(TODO_ID_INVALID.http).json(fail(TODO_ID_INVALID.code, 'Invalid todo id'));
    return;
  }
  const { title, completed } = req.body;
  if (title !== undefined && typeof title !== 'string') {
    res.status(TODO_TITLE_TYPE.http).json(fail(TODO_TITLE_TYPE.code, 'title must be a string'));
    return;
  }
  if (completed !== undefined && typeof completed !== 'boolean') {
    res.status(TODO_COMPLETED_TYPE.http).json(fail(TODO_COMPLETED_TYPE.code, 'completed must be a boolean'));
    return;
  }
  const existing = todoDB.getById(id);
  if (!existing) {
    res.status(TODO_NOT_FOUND.http).json(fail(TODO_NOT_FOUND.code, 'Todo not found'));
    return;
  }
  const updated = todoDB.update(id, title ?? existing.title, completed ?? existing.completed);
  res.status(200).json(ok(updated));
});

// DELETE /v1/todos/:id - 删除
todoRouter.delete('/:id', (req, res) => {
  const id = isValidId(req.params.id);
  if (id === null) {
    res.status(TODO_ID_INVALID.http).json(fail(TODO_ID_INVALID.code, 'Invalid todo id'));
    return;
  }
  const success = todoDB.delete(id);
  if (!success) {
    res.status(TODO_NOT_FOUND.http).json(fail(TODO_NOT_FOUND.code, 'Todo not found'));
    return;
  }
  res.status(204).send();
});
