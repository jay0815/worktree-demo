# TODO List CRUD 后端服务

最小但规整的 TODO List 后端,基于 **TypeScript + Express**,数据保存在进程内存中。

## 0. 目录结构

```
.
├── package.json
├── tsconfig.json
├── README.md
├── src/
│   ├── server.ts                       # 启动入口
│   ├── app.ts                          # Express 装配 + 路由 + 错误中间件
│   ├── routes/todo.routes.ts           # 路由绑定
│   ├── controllers/todo.controller.ts  # req/res 解析,调 service
│   ├── services/todo.service.ts        # 业务逻辑 + 内存存储
│   ├── types/todo.ts                   # 类型定义
│   ├── middlewares/error.middleware.ts # 统一错误处理
│   └── utils/
│       ├── response.ts                 # 统一成功 / 分页 / 失败响应
│       ├── errors.ts                   # AppError + 错误码
│       └── validate.ts                 # 参数校验
└── tests/
    └── todo.service.test.ts            # service 层单测(vitest)
```

## 1. 环境要求

- Node.js >= 18(用到 `crypto.randomUUID`)
- 推荐 pnpm,但 npm 也能用(`packageManager` 字段是软声明)

## 2. 启动

```bash
# 安装(任选其一)
npm install
# 或
pnpm install

# 开发模式(tsx watch,改文件自动重启)
npm run dev
# 或
pnpm dev
```

服务默认监听 **`http://localhost:3000`**,可通过 `PORT` 环境变量覆盖:

```bash
PORT=4000 npm run dev
```

健康检查:

```bash
curl -s http://localhost:3000/health
# {"success":true,"data":{"status":"ok"},"message":"success"}
```

## 3. 构建

```bash
npm run build         # tsc → dist/
npm start             # node dist/server.js
npm run typecheck     # 仅类型检查不出产物
```

## 4. 测试

```bash
npm test              # vitest run,跑 service 层单测
```

## 5. 数据结构

```ts
type Todo = {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: string;   // ISO 8601
  updatedAt: string;   // ISO 8601
};
```

## 6. 接口清单

| 方法 | 路径 | 作用 | 关键校验 |
|---|---|---|---|
| `POST` | `/api/todos` | 创建 TODO | `title` 必填且非空字符串;`description` 可选字符串 |
| `GET` | `/api/todos` | 列表查询(分页) | `completed=true\|false`、`keyword`、`page>=1`、`1<=pageSize<=100` |
| `GET` | `/api/todos/:id` | 获取详情 | `id` 不存在 → 404 |
| `PUT` | `/api/todos/:id` | 部分更新 | 三个字段都可选,必须至少传一个;`title` 非空、`completed` 必须 boolean |
| `PATCH` | `/api/todos/:id/completed` | 标记完成 / 未完成 | `completed` 必填且为 boolean |
| `DELETE` | `/api/todos/:id` | 删除 | 硬删除;`id` 不存在 → 404 |

### 6.1 PUT 的 `description` 语义

| 请求体 | 行为 |
|---|---|
| `{}` 或不带 `description` 字段 | 不动 |
| `"description": "x"` | 覆盖为 `"x"` |
| `"description": ""` | 覆盖为 `""` |
| `"description": null` | 清空(变回 `undefined`) |

## 7. 响应格式

### 7.1 成功

```json
{ "success": true, "data": { /* ... */ }, "message": "success" }
```

### 7.2 分页

```json
{
  "success": true,
  "data": {
    "list": [],
    "pagination": { "page": 1, "pageSize": 10, "total": 0, "totalPages": 0 }
  },
  "message": "success"
}
```

### 7.3 失败

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "title is required and must be a non-empty string" } }
```

错误码与 HTTP 状态:

| code | HTTP | 说明 |
|---|---|---|
| `VALIDATION_ERROR` | 400 | 参数校验失败 / JSON 格式错误 |
| `NOT_FOUND` | 404 | 资源 / 路由不存在 |
| `INTERNAL_ERROR` | 500 | 未预期的服务端错误 |

## 8. curl 验证示例

下面 8 组示例覆盖所有正常路径 + 一组 404 + 一组校验失败。先启动服务再运行。

> 提示:示例中的 `:id` 用上一条创建接口返回的 `data.id` 替换。可以用 `jq` 直接抓:
>
> ```bash
> ID=$(curl -s -X POST http://localhost:3000/api/todos \
>   -H 'content-type: application/json' \
>   -d '{"title":"学习 Prompt Evals","description":"测试 L1 和 L4 提示词效果"}' \
>   | jq -r .data.id)
> echo "$ID"
> ```

### 8.1 创建 TODO

```bash
curl -s -X POST http://localhost:3000/api/todos \
  -H 'content-type: application/json' \
  -d '{"title":"学习 Prompt Evals","description":"测试 L1 和 L4 提示词效果"}'
```

### 8.2 查询列表(支持分页和筛选)

```bash
curl -s 'http://localhost:3000/api/todos?page=1&pageSize=10'
curl -s 'http://localhost:3000/api/todos?completed=false&keyword=prompt'
```

### 8.3 查询详情

```bash
curl -s http://localhost:3000/api/todos/$ID
```

### 8.4 更新 TODO(部分字段)

```bash
curl -s -X PUT http://localhost:3000/api/todos/$ID \
  -H 'content-type: application/json' \
  -d '{"title":"更新后的标题","description":"更新后的描述","completed":true}'
```

### 8.5 标记完成 / 未完成

```bash
curl -s -X PATCH http://localhost:3000/api/todos/$ID/completed \
  -H 'content-type: application/json' \
  -d '{"completed":true}'

curl -s -X PATCH http://localhost:3000/api/todos/$ID/completed \
  -H 'content-type: application/json' \
  -d '{"completed":false}'
```

### 8.6 删除

```bash
curl -s -X DELETE http://localhost:3000/api/todos/$ID
```

### 8.7 不存在 id 的 404

```bash
curl -s -i http://localhost:3000/api/todos/00000000-0000-0000-0000-000000000000
# HTTP/1.1 404 Not Found
# {"success":false,"error":{"code":"NOT_FOUND","message":"todo 00000000-... not found"}}
```

### 8.8 title 为空的校验失败

```bash
curl -s -i -X POST http://localhost:3000/api/todos \
  -H 'content-type: application/json' \
  -d '{"title":""}'
# HTTP/1.1 400 Bad Request
# {"success":false,"error":{"code":"VALIDATION_ERROR","message":"title is required and must be a non-empty string"}}
```

## 9. 已知限制 / 风险

- **数据保存在进程内存中**,服务重启 / 多实例部署都会丢失数据。
- **没有鉴权**,任何人都能读写,仅用于本地与 Eval 验证。
- **没有数据库 / ORM / 持久化**,题目明确禁止。
- **没有并发持久化保障**:Node 单线程顺序执行 JS,单进程内 CRUD 不会冲突,但若改造为多进程或加持久化需要重新设计并发策略。
- **没有前端页面 / Docker / CI**,题目明确禁止过度设计。
- **没有日志中间件**:仅在错误中间件里把未分类异常打到 stderr,生产环境建议替换为结构化日志。

如果需要扩展(持久化、鉴权、批量接口、CSV 导出等),建议按以下顺序加:

1. 把 `src/services/todo.service.ts` 内的 `Map` 替换为存储抽象(便于换数据库)。
2. 在 `app.ts` 顶部追加请求日志中间件(`morgan` / 自研)。
3. 在路由层加鉴权中间件,业务层不必感知。
