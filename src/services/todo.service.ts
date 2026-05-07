import { randomUUID } from 'node:crypto';
import { AppError, ErrorCode } from '../utils/errors';
import type {
  CreateTodoInput,
  ListQuery,
  Pagination,
  Todo,
  UpdateTodoInput,
} from '../types/todo';

// 内存存储:Map 保证 id O(1) 查找
const store = new Map<string, Todo>();

function nowIso(): string {
  return new Date().toISOString();
}

// 出口处一律返回拷贝,避免调用方拿到内部引用而意外 mutate 存储
function clone(t: Todo): Todo {
  return { ...t };
}

// 内部:取真实引用,便于直接 mutate;外部不应使用
function _get(id: string): Todo {
  const t = store.get(id);
  if (!t) throw new AppError(ErrorCode.NOT_FOUND, `todo ${id} not found`);
  return t;
}

export function createTodo(input: CreateTodoInput): Todo {
  const ts = nowIso();
  const todo: Todo = {
    id: randomUUID(),
    title: input.title,
    description: input.description,
    completed: false,
    createdAt: ts,
    updatedAt: ts,
  };
  store.set(todo.id, todo);
  return clone(todo);
}

export function getTodo(id: string): Todo {
  return clone(_get(id));
}

export function queryTodos(query: ListQuery): {
  list: Todo[];
  pagination: Pagination;
} {
  // 1) 取快照,按 createdAt 倒序(新的在前),提升 list 接口默认手感
  const all = Array.from(store.values()).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0
  );

  // 2) 过滤:completed + keyword(title / description 不区分大小写包含)
  const kw = query.keyword?.toLowerCase();
  const filtered = all.filter((t) => {
    if (query.completed !== undefined && t.completed !== query.completed) {
      return false;
    }
    if (kw) {
      const inTitle = t.title.toLowerCase().includes(kw);
      const inDesc = (t.description ?? '').toLowerCase().includes(kw);
      if (!inTitle && !inDesc) return false;
    }
    return true;
  });

  // 3) 分页
  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);
  const start = (query.page - 1) * query.pageSize;
  const list = filtered.slice(start, start + query.pageSize).map(clone);

  return {
    list,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages,
    },
  };
}

export function updateTodo(id: string, input: UpdateTodoInput): Todo {
  const t = _get(id);
  if (input.title !== undefined) t.title = input.title;
  if ('description' in input) {
    t.description = input.description ?? undefined;
  }
  if (input.completed !== undefined) t.completed = input.completed;
  t.updatedAt = nowIso();
  return clone(t);
}

export function setCompleted(id: string, completed: boolean): Todo {
  const t = _get(id);
  t.completed = completed;
  t.updatedAt = nowIso();
  return clone(t);
}

export function deleteTodo(id: string): void {
  if (!store.has(id)) {
    throw new AppError(ErrorCode.NOT_FOUND, `todo ${id} not found`);
  }
  store.delete(id);
}

// 测试辅助:仅用于单测重置内存
export function __resetStore(): void {
  store.clear();
}
