# 统一接口规范与响应格式设计文档

## 1. 概述

本项目是一个基于 Express + better-sqlite3 的 Todo REST API。当前接口在响应格式、字段类型(`completed` 实际返回 `0/1`)、字段命名(`created_at` vs `createdAt`)、错误表达等方面存在不一致。本文档定义统一的接口规范与响应格式,为后续所有端点提供一致契约。

## 2. 核心决策总表

| 决策项 | 结论 |
|---|---|
| 响应格式 | 三段式 envelope `{ code, data, message }` |
| HTTP 状态码 | 反映语义(200/201/204/400/404/500) |
| 错误码 | 数字分层:资源模块×1000 + 子号 |
| JSON 字段命名 | camelCase |
| 分页 | 可选参数,沉默修正到合法值 |
| 请求追踪 | `X-Request-Id` header,服务端兜底/透传 |
| API 版本 | URL `/v1` 前缀,旧 `/todos` 301 重定向 |
| 排序 | 本期固定 `createdAt DESC`,接口层面不开放,预留未来扩展 |

## 3. 响应信封

### 3.1 类型定义

```typescript
type ApiResponse<T> =
  | { code: 0; data: T; message: 'ok' }
  | { code: number; data: null; message: string };
```

### 3.2 成功响应

所有成功响应统一使用 `code: 0`,`message: 'ok'`:

| 操作 | HTTP 状态 | 信封形态 |
|---|---|---|
| GET(列表/详情) | 200 | `{ code: 0, data: ..., message: 'ok' }` |
| POST(创建) | 201 | `{ code: 0, data: ..., message: 'ok' }` |
| PUT(更新) | 200 | `{ code: 0, data: ..., message: 'ok' }` |
| DELETE(删除) | 204 | 无 body,HTTP 状态码已传达成功 |

### 3.3 错误响应

```json
{
  "code": 10001,
  "data": null,
  "message": "Todo not found"
}
```

HTTP 状态码与业务错误码独立但关联:HTTP 表达传输语义,`code` 表达业务子类。

## 4. 错误码体系

### 4.1 段位规划

| 段位 | 资源/用途 |
|---|---|
| `0` | 成功唯一码 |
| `10000–10999` | todo 模块 |
| `20000–20999` | user 模块(预留) |
| `30000–89999` | 后续业务资源(预留) |
| `90000–90999` | 系统级 / 兜底 |
| `99000–99999` | 跨模块通用(预留) |

### 4.2 子号编排(同段内)

- `_001`: 资源不存在 / 主体不存在
- `_011–_099`: 参数 / 数据校验类错误
- `_101–_199`: 业务规则违反(状态机 / 重复 / 冲突)

子号允许不连续。规则:只增不删,不复用。

### 4.3 本期使用的错误码

| 常量 | code | HTTP | 场景 |
|---|---|---|---|
| `TODO_NOT_FOUND` | 10001 | 404 | 指定 ID 的 todo 不存在 |
| `TODO_TITLE_REQUIRED` | 10011 | 400 | 创建时缺少 title |
| `TODO_TITLE_TYPE` | 10012 | 400 | title 类型不是 string |
| `TODO_COMPLETED_TYPE` | 10013 | 400 | completed 类型不是 boolean |
| `TODO_ID_INVALID` | 10014 | 400 | URL 参数 id 无法解析为有效数字 |
| `ROUTE_NOT_FOUND` | 90002 | 404 | 请求路径不存在于任何路由 |
| `SYSTEM_INTERNAL` | 90001 | 500 | 未预期内部异常(兜底) |

### 4.4 使用约束

- 路由/服务层禁止手写裸数字错误码,必须从 `src/api/errors.ts` 引用常量
- message 为面向开发者的英文短语,不做 i18n;客户端根据 `code` 自行映射展示文案

## 5. 分页设计

### 5.1 Query 参数

| 参数 | 类型 | 默认 | 边界 | 越界行为 |
|---|---|---|---|---|
| `page` | 正整数 | `1` | `≥ 1` | 非数字或 `< 1` → 夹回 `1` |
| `pageSize` | 正整数 | `20` | `1–100` | 非数字 → 夹回 `20`;`> 100` → 夹回 `100` |

采用**沉默修正**:query 参数越界时自动调整到合法值,不返回 400。

### 5.2 列表响应结构

```json
{
  "code": 0,
  "data": {
    "items": [...],
    "page": 1,
    "pageSize": 20,
    "total": 137
  },
  "message": "ok"
}
```

`total` 由独立 `SELECT COUNT(*)` 提供,不在内存中计算。

### 5.3 排序

本期固定 `createdAt DESC`,接口不开放 `?sort=` 参数,但数据结构(`PageParams`)和 `list()` 签名预留排序字段位置。

## 6. 请求追踪

- 每个请求生成或透传 `X-Request-Id`
- 客户端可在请求头传入 `X-Request-Id`,服务端透传;未传入则服务端生成(`crypto.randomUUID()`)
- 通过 `res.setHeader('X-Request-Id', id)` 返回
- 仅通过 header 传递,**不入响应体**
- 未预期异常日志中携带该 ID 便于排查

## 7. API 版本与路由

- 新接口前缀: `/v1/todos`
- 旧接口 `/todos/*` 保留,返回 `301 Moved Permanently` 重定向到 `/v1/todos/*`
- 未来不兼容变动通过 `/v2/...` 等前缀隔离

## 8. 字段命名

- JSON 输入输出一律使用 camelCase
- `created_at` → `createdAt`
- `completed` 修复为输出 `true/false`(当前 bug:DB 存 `0/1`,接口输出原值)
- 映射逻辑放在 `src/db.ts` 的 `rowToTodo()` 函数中,一次完成,路由层不再处理

## 9. 中间件链

Express 中间件注册顺序(从上到下即由外到内):

```
① requestIdMiddleware   # 放在最前,body 解析出错也能带 ID
② express.json()        # body 解析
③ /v1/todos router      # 业务路由
④ /todos 重定向         # 旧路径兼容
⑤ 404 未匹配路由         # ROUTE_NOT_FOUND (90002)
⑥ errorHandler          # 未预期异常兜底 (必须放最后)
```

## 10. 文件结构

```
src/
├── index.ts                    # 入口,组装中间件链,只剩启动逻辑
├── db.ts                       # SQLite 层 + row→Todo 映射(camelCase + boolean)
├── api/
│   ├── envelope.ts             # ApiResponse<T> + ok() / fail() 工具函数
│   ├── errors.ts               # 错误码注册表(as const)
│   ├── pagination.ts           # PageParams + parsePageParams() + pageEnvelope()
│   └── middleware/
│       ├── requestId.ts        # X-Request-Id 生成/透传
│       └── errorHandler.ts     # 未预期异常兜底
└── routes/
    └── todos.ts                # 5 个 todo 端点,参数解析 + DB 调用 + 信封组装
```

设计约束:
- 路由处理函数**不直接返回 raw 数据**,统一过 `ok(data)` / `fail(code, message)`
- 校验失败/找不到 → 直接 `return res.status(...).json(fail(...))`,不抛异常
- 不可预期错误 → 抛出后由 `errorHandler` 中间件兜底成 `90001`
- 任何文件缩进不超过 2 层

## 11. 端点响应示例

### GET /v1/todos

成功 200:
```json
{
  "code": 0,
  "data": {
    "items": [
      { "id": 12, "title": "buy milk", "completed": false, "createdAt": "2026-05-07T03:14:15.000Z" }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 137
  },
  "message": "ok"
}
```

### GET /v1/todos/:id

成功 200:
```json
{ "code": 0, "data": { "id": 12, "title": "buy milk", "completed": false, "createdAt": "..." }, "message": "ok" }
```

错误 404:
```json
{ "code": 10001, "data": null, "message": "Todo not found" }
```

### POST /v1/todos

成功 201:
```json
{ "code": 0, "data": { "id": 13, "title": "buy oat milk", "completed": false, "createdAt": "..." }, "message": "ok" }
```

错误 400:
```json
{ "code": 10011, "data": null, "message": "title is required" }
```

### PUT /v1/todos/:id

成功 200:
```json
{ "code": 0, "data": { "id": 12, "title": "buy oat milk", "completed": true, "createdAt": "..." }, "message": "ok" }
```

错误 400:
```json
{ "code": 10013, "data": null, "message": "completed must be a boolean" }
```

### DELETE /v1/todos/:id

成功 204: 无 body

错误 404:
```json
{ "code": 10001, "data": null, "message": "Todo not found" }
```

## 12. 兼容迁移

- 旧 `/todos/*` 路由通过 301 永久重定向指向 `/v1/todos/*`
- 不破坏现有 API 契约(HTTP 语义未变,只是 body 格式升级)
- 客户端迁移路径:先跟随 301,后改写请求 URL 到新前缀

## 13. 验收标准

- [ ] 所有成功响应含 `{code: 0, data: ..., message: 'ok'}`
- [ ] 所有业务错误响应含 `{code: >0, data: null, message: '...'}`,HTTP 状态码匹配语义
- [ ] `completed` 输出为 `true/false`(非 `0/1`)
- [ ] `createdAt` 为 camelCase(非 `created_at`)
- [ ] 分页缺省 `page=1, pageSize=20`,上限夹回 `100`
- [ ] 旧路由 `/todos/*` 返回 `301` 重定向到 `/v1/todos/*`
- [ ] 未知路径返回 `404` + `code: 90002`
- [ ] 响应头含 `X-Request-Id`
- [ ] `index.ts` 缩进不超过 2 层;route 层缩进不超过 2 层
- [ ] 错误码不使用裸数字字面量,全部引用 `errors.ts` 常量

## 14. 修改清单

| # | 文件 | 动作 | 说明 |
|---|---|---|---|
| 1 | `src/api/envelope.ts` | 新增 | ApiResponse 类型 + ok/fail |
| 2 | `src/api/errors.ts` | 新增 | 错误码注册表 |
| 3 | `src/api/pagination.ts` | 新增 | 分页参数解析 + 列表信封 |
| 4 | `src/api/middleware/requestId.ts` | 新增 | 请求追踪中间件 |
| 5 | `src/api/middleware/errorHandler.ts` | 新增 | 异常兜底中间件 |
| 6 | `src/routes/todos.ts` | 新增 | 5 个端点的瘦路由 |
| 7 | `src/db.ts` | 修改 | 新增 `rowToTodo` 映射、`list/count` 分页支持 |
| 8 | `src/index.ts` | 修改 | 瘦身为中间件组装 + 启动 |
