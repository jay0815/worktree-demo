# 统一接口规范与响应格式 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有 Todo REST API 改造为统一的三段式响应格式、数字错误码体系、camelCase 字段命名、分页支持、请求追踪与 `/v1` 版本前缀，同时保持旧路由 301 兼容。

**Architecture:** 采用 Express 中间件链 + 瘦路由模式。`src/app.ts` 组装完整中间件链，`src/routes/todos.ts` 只负责参数校验 + DB 调用 + 信封拼装。`src/db.ts` 在边界处完成 row→Todo 映射(camelCase + boolean)。

**Tech Stack:** Express 5, better-sqlite3, TypeScript, Jest, Supertest

---

## File Structure

新增文件:
- `src/api/envelope.ts` — `ok()` / `fail()` 工具函数
- `src/api/errors.ts` — 错误码常量注册表
- `src/api/pagination.ts` — `PageParams` + `parsePageParams()` + `pageEnvelope()`
- `src/api/middleware/requestId.ts` — `X-Request-Id` 生成/透传
- `src/api/middleware/errorHandler.ts` — 未预期异常兜底
- `src/routes/todos.ts` — 5 个 todo 端点瘦路由
- `src/app.ts` — Express app 创建与中间件组装(从 index.ts 拆分)
- `tests/` — Jest + Supertest 测试套件

修改文件:
- `src/db.ts` — 新增 `rowToTodo()`、`list()`、`count()`,修复 `completed` boolean 映射
- `src/index.ts` — 瘦身为 `import { app } + app.listen()`
- `package.json` — 引入 Jest 测试依赖与 test script

---

### Task 1: 测试基础设施

**Files:**
- Create: `jest.config.js`
- Modify: `package.json`
- Test: `tests/dummy.test.ts`

- [ ] **Step 1: 安装测试依赖**

Run: `pnpm add -D jest @types/jest supertest @types/supertest ts-jest`
Expected: 安装成功,`package.json` devDependencies 中出现 5 个新包

- [ ] **Step 2: 创建 Jest 配置**

Create `jest.config.js`:
```js
/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
};
```

- [ ] **Step 3: 更新 package.json test script**

Modify `package.json` scripts 部分:
```json
"test": "jest"
```

- [ ] **Step 4: 创建 dummy 测试验证框架**

Create `tests/dummy.test.ts`:
```ts
describe('jest setup', () => {
  it('works', () => {
    expect(true).toBe(true);
  });
});
```

- [ ] **Step 5: 运行测试**

Run: `pnpm test`
Expected: PASS (1 test)

- [ ] **Step 6: Commit**

```bash
git add jest.config.js package.json tests/dummy.test.ts pnpm-lock.yaml
pnpm test
git commit -m "chore: add jest + supertest testing infrastructure"
```

---

### Task 2: 响应信封 (envelope.ts)

**Files:**
- Create: `src/api/envelope.ts`
- Test: `tests/api/envelope.test.ts`

- [ ] **Step 1: 编写信封测试**

Create `tests/api/envelope.test.ts`:
```ts
import { ok, fail } from '../../src/api/envelope';

describe('ok', () => {
  it('returns success envelope with data', () => {
    expect(ok({ id: 1 })).toEqual({ code: 0, data: { id: 1 }, message: 'ok' });
  });
});

describe('fail', () => {
  it('returns error envelope with code and message', () => {
    expect(fail(10001, 'Todo not found')).toEqual({
      code: 10001,
      data: null,
      message: 'Todo not found',
    });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/api/envelope.test.ts`
Expected: FAIL — `Cannot find module '../../src/api/envelope'`

- [ ] **Step 3: 实现 envelope.ts**

Create `src/api/envelope.ts`:
```ts
export function ok<T>(data: T) {
  return { code: 0 as const, data, message: 'ok' as const };
}

export function fail(code: number, message: string) {
  return { code, data: null, message };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/api/envelope.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/envelope.ts tests/api/envelope.test.ts
git commit -m "feat: add unified API response envelope (ok/fail)"
```

---

### Task 3: 错误码注册表 (errors.ts)

**Files:**
- Create: `src/api/errors.ts`
- Test: `tests/api/errors.test.ts`

- [ ] **Step 1: 编写错误码测试**

Create `tests/api/errors.test.ts`:
```ts
import {
  TODO_NOT_FOUND,
  TODO_TITLE_REQUIRED,
  TODO_TITLE_TYPE,
  TODO_COMPLETED_TYPE,
  TODO_ID_INVALID,
  ROUTE_NOT_FOUND,
  SYSTEM_INTERNAL,
} from '../../src/api/errors';

describe('error codes', () => {
  it.each([
    [TODO_NOT_FOUND, 10001, 404],
    [TODO_TITLE_REQUIRED, 10011, 400],
    [TODO_TITLE_TYPE, 10012, 400],
    [TODO_COMPLETED_TYPE, 10013, 400],
    [TODO_ID_INVALID, 10014, 400],
    [ROUTE_NOT_FOUND, 90002, 404],
    [SYSTEM_INTERNAL, 90001, 500],
  ])('%p has code %d and http %d', (err, expectedCode, expectedHttp) => {
    expect(err.code).toBe(expectedCode);
    expect(err.http).toBe(expectedHttp);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/api/errors.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 errors.ts**

Create `src/api/errors.ts`:
```ts
export const TODO_NOT_FOUND = { code: 10001, http: 404 } as const;
export const TODO_TITLE_REQUIRED = { code: 10011, http: 400 } as const;
export const TODO_TITLE_TYPE = { code: 10012, http: 400 } as const;
export const TODO_COMPLETED_TYPE = { code: 10013, http: 400 } as const;
export const TODO_ID_INVALID = { code: 10014, http: 400 } as const;
export const ROUTE_NOT_FOUND = { code: 90002, http: 404 } as const;
export const SYSTEM_INTERNAL = { code: 90001, http: 500 } as const;
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/api/errors.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/errors.ts tests/api/errors.test.ts
git commit -m "feat: add error code registry with resource-segmented numbering"
```

---

### Task 4: 分页工具 (pagination.ts)

**Files:**
- Create: `src/api/pagination.ts`
- Test: `tests/api/pagination.test.ts`

- [ ] **Step 1: 编写分页测试**

Create `tests/api/pagination.test.ts`:
```ts
import { parsePageParams, pageEnvelope } from '../../src/api/pagination';

describe('parsePageParams', () => {
  it('uses defaults when query is empty', () => {
    expect(parsePageParams({})).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });

  it('parses valid params', () => {
    expect(parsePageParams({ page: '2', pageSize: '50' })).toEqual({
      page: 2,
      pageSize: 50,
      offset: 50,
    });
  });

  it('clamps page to 1 when invalid', () => {
    expect(parsePageParams({ page: '0' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
    expect(parsePageParams({ page: 'abc' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });

  it('clamps pageSize to max 100', () => {
    expect(parsePageParams({ pageSize: '200' })).toEqual({
      page: 1,
      pageSize: 100,
      offset: 0,
    });
  });

  it('clamps pageSize to default 20 when invalid', () => {
    expect(parsePageParams({ pageSize: '0' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
    expect(parsePageParams({ pageSize: 'xyz' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });
});

describe('pageEnvelope', () => {
  it('wraps items with pagination metadata', () => {
    const result = pageEnvelope(['a', 'b'], 42, { page: 3, pageSize: 10, offset: 20 });
    expect(result).toEqual({ items: ['a', 'b'], page: 3, pageSize: 10, total: 42 });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/api/pagination.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 pagination.ts**

Create `src/api/pagination.ts`:
```ts
export interface PageParams {
  page: number;
  pageSize: number;
  offset: number;
}

export function parsePageParams(query: unknown): PageParams {
  const q = (query ?? {}) as Record<string, unknown>;
  const rawPage = Number(q.page);
  const rawSize = Number(q.pageSize);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const sizeRaw = Number.isFinite(rawSize) && rawSize >= 1 ? Math.floor(rawSize) : 20;
  const pageSize = Math.min(sizeRaw, 100);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageEnvelope<T>(items: T[], total: number, p: PageParams) {
  return { items, page: p.page, pageSize: p.pageSize, total };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/api/pagination.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/pagination.ts tests/api/pagination.test.ts
git commit -m "feat: add pagination utils with silent-clamp behavior"
```

---

### Task 5: 请求追踪中间件 (requestId.ts)

**Files:**
- Create: `src/api/middleware/requestId.ts`
- Test: `tests/api/middleware/requestId.test.ts`

- [ ] **Step 1: 编写 requestId 测试**

Create `tests/api/middleware/requestId.test.ts`:
```ts
import express from 'express';
import request from 'supertest';
import { requestIdMiddleware } from '../../../src/api/middleware/requestId';

const app = express();
app.use(requestIdMiddleware);
app.get('/test', (_req, res) => {
  res.json({ ok: true });
});

describe('requestId middleware', () => {
  it('generates X-Request-Id when not provided', async () => {
    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
    const id = res.headers['x-request-id'];
    expect(id).toBeDefined();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('passes through client-provided X-Request-Id', async () => {
    const res = await request(app).get('/test').set('X-Request-Id', 'client-id-123');
    expect(res.headers['x-request-id']).toBe('client-id-123');
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/api/middleware/requestId.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 requestId.ts**

Create `src/api/middleware/requestId.ts`:
```ts
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const id = req.header('X-Request-Id') ?? randomUUID();
  res.setHeader('X-Request-Id', id);
  (req as any).requestId = id;
  next();
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/api/middleware/requestId.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/middleware/requestId.ts tests/api/middleware/requestId.test.ts
git commit -m "feat: add requestId middleware with generation and passthrough"
```

---

### Task 6: 异常兜底中间件 (errorHandler.ts)

**Files:**
- Create: `src/api/middleware/errorHandler.ts`
- Test: `tests/api/middleware/errorHandler.test.ts`

- [ ] **Step 1: 编写 errorHandler 测试**

Create `tests/api/middleware/errorHandler.test.ts`:
```ts
import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../../src/api/middleware/errorHandler';

const app = express();
app.get('/boom', () => {
  throw new Error('kaboom');
});
app.use(errorHandler);

describe('errorHandler middleware', () => {
  it('returns 500 with system error code', async () => {
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 90001, data: null, message: 'Internal server error' });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/api/middleware/errorHandler.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 errorHandler.ts**

Create `src/api/middleware/errorHandler.ts`:
```ts
import { Request, Response } from 'express';
import { SYSTEM_INTERNAL } from '../errors';
import { fail } from '../envelope';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: any) {
  const requestId = (res as any).getHeader?.('X-Request-Id') ?? 'unknown';
  console.error(`[${requestId}] unhandled:`, err);
  res.status(SYSTEM_INTERNAL.http).json(fail(SYSTEM_INTERNAL.code, 'Internal server error'));
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/api/middleware/errorHandler.test.ts`
Expected: PASS (1 test)

- [ ] **Step 5: Commit**

```bash
git add src/api/middleware/errorHandler.ts tests/api/middleware/errorHandler.test.ts
git commit -m "feat: add errorHandler middleware for uncaught exceptions"
```

---

### Task 7: db.ts 改造 (row→Todo 映射 + 分页)

**Files:**
- Modify: `src/db.ts`
- Test: `tests/db.test.ts`

- [ ] **Step 1: 编写 db 测试**

Create `tests/db.test.ts`:
```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/db.test.ts`
Expected: FAIL — `rowToTodo` not exported

- [ ] **Step 3: 修改 db.ts**

Replace `src/db.ts` with:
```ts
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

export function rowToTodo(row: any): Todo {
  return {
    id: row.id,
    title: row.title,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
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
    const row = db.prepare('SELECT COUNT(*) as count FROM todos').get() as { count: number };
    return row.count;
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/db.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/db.ts tests/db.test.ts
git commit -m "feat: add rowToTodo mapping, list/count pagination; fix completed boolean"
```

---

### Task 8: 应用组装 (app.ts)

**Files:**
- Create: `src/app.ts`
- Test: `tests/app.test.ts`

- [ ] **Step 1: 编写 app 组装测试**

Create `tests/app.test.ts`:
```ts
import request from 'supertest';
import { app } from '../src/app';

describe('app middleware chain', () => {
  it('redirects old /todos to /v1/todos', async () => {
    const res = await request(app).get('/todos').redirects(0);
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/v1/todos');
  });

  it('redirects old /todos/42 to /v1/todos/42', async () => {
    const res = await request(app).get('/todos/42').redirects(0);
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/v1/todos/42');
  });

  it('returns 404 for unknown routes with envelope', async () => {
    const res = await request(app).get('/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 90002, data: null, message: 'Route not found' });
  });

  it('includes X-Request-Id on 404', async () => {
    const res = await request(app).get('/unknown');
    expect(res.headers['x-request-id']).toBeDefined();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/app.test.ts`
Expected: FAIL — `src/app.ts` not found

- [ ] **Step 3: 创建 app.ts**

Create `src/app.ts`:
```ts
import express from 'express';
import { requestIdMiddleware } from './api/middleware/requestId';
import { todoRouter } from './routes/todos';
import { errorHandler } from './api/middleware/errorHandler';
import { fail } from './api/envelope';
import { ROUTE_NOT_FOUND } from './api/errors';

export const app = express();

app.use(requestIdMiddleware);
app.use(express.json());
app.use('/v1/todos', todoRouter);
app.use('/todos', (req, res) => {
  const path = req.url === '/' ? '' : req.url;
  res.redirect(301, `/v1/todos${path}`);
});
app.use((_req, res) =>
  res.status(ROUTE_NOT_FOUND.http).json(fail(ROUTE_NOT_FOUND.code, 'Route not found')));
app.use(errorHandler);
```

**Note:** `app.ts` 引用了 `todoRouter`（尚未实现）。为了当前 task 的 commit 干净，先创建一个空的 stub：

Create `src/routes/todos.ts`:
```ts
import { Router } from 'express';
export const todoRouter = Router();
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/app.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/app.ts tests/app.test.ts src/routes/todos.ts
git commit -m "feat: add app.ts with middleware chain and old route redirect"
```

---

### Task 9: Todo 路由 (routes/todos.ts)

**Files:**
- Modify: `src/routes/todos.ts`（从 stub 替换为完整实现）
- Test: `tests/routes/todos.test.ts`

- [ ] **Step 1: 编写 todo 路由集成测试**

Create `tests/routes/todos.test.ts`:
```ts
import request from 'supertest';
import { app } from '../../src/app';
import Database from 'better-sqlite3';

beforeAll(() => {
  const db = new Database('todos.db');
  db.exec('DELETE FROM todos');
  db.close();
});

describe('GET /v1/todos', () => {
  it('returns paginated list with envelope', async () => {
    const res = await request(app).get('/v1/todos');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 0, message: 'ok' });
    expect(res.body.data).toHaveProperty('items');
    expect(res.body.data).toHaveProperty('page', 1);
    expect(res.body.data).toHaveProperty('pageSize', 20);
    expect(res.body.data).toHaveProperty('total');
  });
});

describe('GET /v1/todos/:id', () => {
  it('returns todo with envelope', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'test get' });
    const id = createRes.body.data.id;
    const res = await request(app).get(`/v1/todos/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 0, data: { id, title: 'test get' }, message: 'ok' });
    expect(res.body.data.completed).toBe(false);
    expect(res.body.data).toHaveProperty('createdAt');
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).get('/v1/todos/99999');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 10001, data: null, message: 'Todo not found' });
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).get('/v1/todos/abc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});

describe('POST /v1/todos', () => {
  it('creates todo with 201 and envelope', async () => {
    const res = await request(app).post('/v1/todos').send({ title: 'new todo' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ code: 0, message: 'ok' });
    expect(res.body.data).toMatchObject({ title: 'new todo', completed: false });
  });

  it('returns 400 when title is missing', async () => {
    const res = await request(app).post('/v1/todos').send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 10011, data: null, message: 'title is required' });
  });

  it('returns 400 when title is not string', async () => {
    const res = await request(app).post('/v1/todos').send({ title: 123 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10012);
  });
});

describe('PUT /v1/todos/:id', () => {
  it('updates todo with envelope', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'update me' });
    const id = createRes.body.data.id;
    const res = await request(app).put(`/v1/todos/${id}`).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.data.completed).toBe(true);
  });

  it('returns 400 when completed type is wrong', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'type test' });
    const id = createRes.body.data.id;
    const res = await request(app).put(`/v1/todos/${id}`).send({ completed: 'yes' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10013);
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).put('/v1/todos/99999').send({ title: 'ghost' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe(10001);
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).put('/v1/todos/abc').send({ title: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});

describe('DELETE /v1/todos/:id', () => {
  it('returns 204 on success', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'delete me' });
    const id = createRes.body.data.id;
    const res = await request(app).delete(`/v1/todos/${id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).delete('/v1/todos/99999');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe(10001);
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).delete('/v1/todos/abc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test tests/routes/todos.test.ts`
Expected: FAIL — `todoRouter` is empty stub, all assertions fail

- [ ] **Step 3: 实现完整路由**

Replace `src/routes/todos.ts`:
```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test tests/routes/todos.test.ts`
Expected: PASS (15 tests)

- [ ] **Step 5: Commit**

```bash
git add src/routes/todos.ts tests/routes/todos.test.ts
git commit -m "feat: implement /v1/todos CRUD with unified response envelope"
```

---

### Task 10: 入口瘦身 (index.ts) + 端到端验证

**Files:**
- Modify: `src/index.ts`
- Delete: `tests/dummy.test.ts`

- [ ] **Step 1: 修改 index.ts 为入口启动文件**

Replace `src/index.ts`:
```ts
import { app } from './app';

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

- [ ] **Step 2: 删除 dummy 测试**

Run: `rm tests/dummy.test.ts`

- [ ] **Step 3: 运行全部测试**

Run: `pnpm test`
Expected: PASS (29+ tests)

- [ ] **Step 4: 端到端 curl 验证**

先清理数据库:
```bash
rm -f todos.db
```

启动服务:
```bash
pnpm build
node dist/index.js &
SERVER_PID=$!
sleep 2
```

验证端点:
```bash
# 1. 创建
curl -s -X POST http://localhost:3000/v1/todos \
  -H 'Content-Type: application/json' \
  -d '{"title":"e2e test"}' | jq '{code, data: {title, completed}}'
# Expected: { "code": 0, "data": { "title": "e2e test", "completed": false } }

# 2. 列表
curl -s 'http://localhost:3000/v1/todos?page=1&pageSize=5' | jq '{code, total: .data.total, pageSize: .data.pageSize}'
# Expected: { "code": 0, "total": 1, "pageSize": 5 }

# 3. 详情
curl -s http://localhost:3000/v1/todos/1 | jq '{code, completed: .data.completed, hasCreatedAt: (.data.createdAt != null)}'
# Expected: { "code": 0, "completed": false, "hasCreatedAt": true }

# 4. 更新
curl -s -X PUT http://localhost:3000/v1/todos/1 \
  -H 'Content-Type: application/json' \
  -d '{"completed":true}' | jq '{code, completed: .data.completed}'
# Expected: { "code": 0, "completed": true }

# 5. 删除
curl -s -X DELETE http://localhost:3000/v1/todos/1 -w '\nHTTP %{http_code}\n'
# Expected: empty body + HTTP 204

# 6. 旧路由重定向
curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -L http://localhost:3000/todos
# Expected: 301 + /v1/todos

# 7. 404
curl -s http://localhost:3000/v1/unknown | jq '{code}'
# Expected: { "code": 90002 }

# 8. 请求头
curl -s -I http://localhost:3000/v1/todos | grep -i x-request-id
# Expected: x-request-id: <uuid>
```

停止服务:
```bash
kill $SERVER_PID
```

- [ ] **Step 5: Commit**

```bash
git add src/index.ts
git rm tests/dummy.test.ts
git commit -m "refactor: slim index.ts to entry point, delegate to app.ts"
```

---

## Self-Review

### 1. Spec Coverage Check

| Spec 要求 | 对应 Task |
|---|---|
| 三段式 envelope `{code, data, message}` | Task 2 (envelope.ts) |
| HTTP 状态码反映语义 | Task 9 (routes 中显式 `.status()`) |
| 错误码 资源×1000+子号 | Task 3 (errors.ts) |
| JSON camelCase | Task 7 (db.ts `rowToTodo`) |
| `completed` 输出 boolean | Task 7 (db.ts `Boolean(row.completed)`) |
| 分页 可选+沉默修正 | Task 4 (pagination.ts) |
| 请求追踪 X-Request-Id | Task 5 (requestId.ts) |
| API 版本 /v1 + 旧路由 301 | Task 8 (app.ts) |
| 404 未知路由 → 90002 | Task 8 (app.ts) |
| errorHandler 兜底 500 | Task 6 (errorHandler.ts) |
| DELETE 204 无 body | Task 9 (routes/todos.ts `.status(204).send()`) |
| 缩进不超过 2 层 | 全部实现代码均满足 |

### 2. Placeholder Scan

- ✅ 无 TBD / TODO / "implement later"
- ✅ 无 "add appropriate error handling" 模糊描述
- ✅ 无 "write tests for the above" 无具体代码
- ✅ 无 "similar to Task N" 引用
- ✅ 每个修改步骤都有完整代码

### 3. Type Consistency

- ✅ `PageParams` 在 pagination.ts 定义,db.ts 导入 — 一致
- ✅ `ok`/`fail` 签名在 Task 2 定义,后续所有 task 使用同一接口 — 一致
- ✅ 错误码常量引用方式统一 (`ERR.http` / `ERR.code`) — 一致
- ✅ `rowToTodo` 导出并在测试与 db 内部使用 — 一致
- ✅ `isValidId` 辅助函数在 routes/todos.ts 内部使用,替代多处重复 `Number.isFinite` — 一致
