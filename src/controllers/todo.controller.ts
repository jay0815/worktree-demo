import type { NextFunction, Request, Response } from 'express';
import { ok, okPaged } from '../utils/response';
import {
  parseCompletedToggle,
  parseCreateInput,
  parseListQuery,
  parseUpdateInput,
} from '../utils/validate';
import * as svc from '../services/todo.service';

export function create(req: Request, res: Response, next: NextFunction): void {
  try {
    const input = parseCreateInput(req.body);
    const todo = svc.createTodo(input);
    res.status(201);
    ok(res, todo, 'created');
  } catch (e) {
    next(e);
  }
}

export function list(req: Request, res: Response, next: NextFunction): void {
  try {
    const q = parseListQuery(req.query as Record<string, unknown>);
    const { list, pagination } = svc.queryTodos(q);
    okPaged(res, list, pagination);
  } catch (e) {
    next(e);
  }
}

export function getOne(req: Request, res: Response, next: NextFunction): void {
  try {
    const todo = svc.getTodo(req.params.id);
    ok(res, todo);
  } catch (e) {
    next(e);
  }
}

export function update(req: Request, res: Response, next: NextFunction): void {
  try {
    const input = parseUpdateInput(req.body);
    const todo = svc.updateTodo(req.params.id, input);
    ok(res, todo, 'updated');
  } catch (e) {
    next(e);
  }
}

export function patchCompleted(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const completed = parseCompletedToggle(req.body);
    const todo = svc.setCompleted(req.params.id, completed);
    ok(res, todo, 'updated');
  } catch (e) {
    next(e);
  }
}

export function remove(req: Request, res: Response, next: NextFunction): void {
  try {
    svc.deleteTodo(req.params.id);
    ok(res, null, 'deleted');
  } catch (e) {
    next(e);
  }
}
