# PRJ-02B 项目新建、编辑、删除接口开发规格

## 1 目标与范围

本任务在 PRJ-02A 已建好的 `apps/api/src/modules/projects` 模块上**追加**三个写接口：

1. `POST /projects`：新建项目（含 PM 与成员写入、交付物初始化、项目编号生成）。
2. `PATCH /projects/:id`：编辑项目（含 PM 转交、交付物 DoD 勾选）。
3. `DELETE /projects/:id`：软删项目。

**不在本任务内**：项目状态流转接口、成员单独增删接口、任务创建/编辑接口。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 `PERM_FORBIDDEN` 403。
- 控制器方法级再加 `@RequirePerm('project.create')` / `@RequirePerm('project.delete')`；PATCH 沿用控制器级 `project.view`，service 内用 `can_manage` 判定。
- 审计用 `AuditService.write`，时间用 `Clock`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422。
- 不得改动 PRJ-02A 已有接口行为与已有测试 `projects-read.spec.ts`。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 POST、PATCH、DELETE 三个路由；POST 方法级 `@RequirePerm('project.create')`，DELETE 方法级 `@RequirePerm('project.delete')` |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `create`、`update`、`remove` 三个方法；注入 `AuditService`、`PermissionService`、`Clock` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加创建、更新、软删、成员写入、编号生成、任务状态检查等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectCreateSchema`、`ProjectUpdateSchema` 及类型 |
| `docs/api/paths/projects.yaml` | 修改 | 追加 POST、PATCH、DELETE 三个路径契约 |
| `apps/api/test/projects-write.spec.ts` | 新建 | 集成测试 |

**明确不准动的文件**：
- `apps/api/migrations/` 下所有文件
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/projects-read.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（PRJ-02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（若已导入 AuditModule 则不动；若未导入则需追加，见第 3.13 节）

## 3 现有代码原文摘录

### 3.1 项目表结构（迁移 0021，原文）

出处：`apps/api/migrations/0021_project.sql`

```sql
create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
```

### 3.2 task 表结构（迁移 0005，原文）

出处：`apps/api/migrations/0005_plan_task.sql`

```sql
create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.3 app_user 表结构（迁移 0002，原文）

出处：`apps/api/migrations/0002_identity.sql`

```sql
create table app_user (
  id bigint generated always as identity primary key,
  username text not null unique,
  display_name text not null,
  email text,
  phone text,
  password_hash text not null,
  status text not null default 'active' check (status in ('active', 'disabled')),
  primary_role_id bigint references role(id) on delete restrict,
  kpi_role_id bigint references kpi_role(id) on delete restrict,
  org_unit_id bigint references org_unit(id) on delete restrict,
  wecom_userid text,
  token_version integer not null default 0,
  failed_login_count integer not null default 0,
  locked_until timestamptz,
  must_change_password boolean not null default false,
  assess_adjust jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.4 PermissionService.getCurrentUserContext 签名（原文）

出处：`apps/api/src/modules/rbac/permission.service.ts`

```typescript
async getCurrentUserContext(
  userId: number,
): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
  const effective = await this.getEffectivePermissions(userId);
  return {
    userId,
    permissions: effective.permissions,
    scopes: effective.scopes,
  };
}
```

### 3.5 DbService 签名（原文）

出处：`apps/api/src/db/db.service.ts`

```typescript
@Injectable()
export class DbService implements OnModuleDestroy {
  async query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<import('pg').QueryResult<T>>;

  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
}
```

### 3.6 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
```

### 3.7 AppError（原文）

出处：`apps/api/src/common/errors/app-error.ts`

```typescript
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}
```

### 3.8 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |

### 3.9 控制器写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.controller.ts`

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
// ...

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('work-types')
@RequirePerm('config.admin')
export class WorkTypesController {
  constructor(private readonly workTypesService: WorkTypesService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(WorkTypeListQuerySchema))
    query: WorkTypeListQuery,
  ) {
    return this.workTypesService.list(query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
  ) {
    return this.workTypesService.getById(id);
  }
}
```

### 3.10 DTO 写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.dto.ts`

```typescript
import { z } from 'zod';

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.11 模块定义写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.module.ts`

```typescript
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { WorkTypesController } from './work-types.controller';
import { WorkTypesRepository } from './work-types.repository';
import { WorkTypesService } from './work-types.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [WorkTypesController],
  providers: [
    WorkTypesService,
    WorkTypesRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class WorkTypesModule {}
```

### 3.12 AuditService.write 签名（原文）

出处：`apps/api/src/modules/audit/audit.service.ts`

```typescript
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}

async write(entry: AuditEntry, q?: Queryable): Promise<void>;
```

### 3.13 Clock（原文）

出处：`apps/api/src/common/clock/clock.ts`

```typescript
export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  now(): Date {
    return this.nowFn();
  }
}

export const clock = new Clock();
```

### 3.14 测试写法参考（原文）

出处：`apps/api/test/support-handler-only.spec.ts`

```typescript
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}
```

### 3.15 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.16 PRJ-02A 的详情返回结构（口径）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

```json
{
  "id": 1,
  "code": "PRJ-001",
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "status": "active",
  "pm_id": 10,
  "pm_name": "张三",
  "member_count": 5,
  "task_total": 10,
  "task_accepted": 3,
  "progress": 71,
  "plan_start": "2025-01-01",
  "plan_end": "2025-03-31",
  "can_manage": true,
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "paused_at": null,
  "created_at": "2025-01-01T00:00:00.000Z",
  "show_points": true,
  "members": [
    {
      "user_id": 10,
      "display_name": "张三",
      "member_role": "member",
      "is_pm": true,
      "open_task_count": 2
    }
  ]
}
```

## 4 接口定义

### 4.1 POST /projects

- **路径**：`/api/projects`（控制器写 `@Post()`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')` + 方法级 `@RequirePerm('project.create')`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | 1-100 字符，去首尾空格后校验 |
| `code` | string | 否 | 匹配 `/^[A-Za-z0-9_-]{2,32}$/`；不传自动生成 |
| `description` | string | 否 | ≤2000 字符 |
| `difficulty` | string | 否 | `S`/`M`/`L`/`XL`，默认 `M` |
| `priority` | string | 否 | `P0`/`P1`/`P2`/`P3`，默认 `P2` |
| `pm_id` | number | 是 | 正整数 |
| `member_ids` | number[] | 否 | 正整数数组，去重 |
| `deliverables` | string[] | 否 | 每行去首尾空格、去空行 |

- **请求示例**：

```json
{
  "name": "研发工作台",
  "code": "PRJ-001",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "pm_id": 10,
  "member_ids": [11, 12],
  "deliverables": ["需求文档", "接口文档"]
}
```

- **响应 201**：同 `GET /projects/:id` 详情结构（见 3.16）。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | Zod 校验失败（name 空/超长、code 格式不对、pm_id 非正整数等） |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | pm_id 或 member_ids 中有人不是 active 用户或有效权限不含 `project.view` 或 `'*'` |
| `CONFLICT_DUPLICATE` | 409 | 项目编号已存在 | 传入的 code 已存在（含软删项目） |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.create` 权限 |

### 4.2 PATCH /projects/:id

- **路径**：`/api/projects/:id`（控制器写 `@Patch(':id')`）
- **方法**：PATCH
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内用 `can_manage` 判定
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**（所有字段可选，至少一个）：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 否 | 1-100 字符，去首尾空格后校验 |
| `description` | string | 否 | ≤2000 字符 |
| `difficulty` | string | 否 | `S`/`M`/`L`/`XL` |
| `priority` | string | 否 | `P0`/`P1`/`P2`/`P3` |
| `deliverables` | array | 否 | `[{text: string, done: boolean}]` |
| `pm_id` | number | 否 | 正整数，变化时触发 PM 转交 |

- **请求示例**：

```json
{
  "name": "研发工作台二期",
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "pm_id": 12
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | Zod 校验失败或 body 为空对象 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | 新 PM 不是 active 用户或有效权限不含 `project.view` 或 `'*'` |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户 `can_manage === false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 | 项目 status 为 `completed` 或 `cancelled` |

### 4.3 DELETE /projects/:id

- **路径**：`/api/projects/:id`（控制器写 `@Delete(':id')`）
- **方法**：DELETE
- **权限装饰器**：控制器级 `@RequirePerm('project.view')` + 方法级 `@RequirePerm('project.delete')`；service 内用 `can_manage` 判定
- **路径参数**：`id`，正整数
- **响应 204**：无 body。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.delete` 权限，或 `can_manage === false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目还有未取消的任务，不能删除 | 本项目存在 `status <> 'cancelled'` 的任务 |

## 5 权限矩阵

| 角色 | 权限配置 | POST /projects | PATCH /projects/:id | DELETE /projects/:id |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 403（无 project.create） | 200（can_manage=true） | 403（无 project.delete） |
| 工程师 eB（member） | project.view | 403（无 project.create） | 403（can_manage=false） | 403（无 project.delete） |
| 工程师 eD（非成员） | project.view | 403（无 project.create） | 404（不可见） | 403（无 project.delete） |
| 组长 | project.view | 403（无 project.create） | 403（can_manage=false） | 403（无 project.delete） |
| 经理 | project.view + project.create + project.edit + project.delete | 201 | 200（can_manage=true） | 204（can_manage=true） |
| BOSS | `*` | 201 | 200（can_manage=true） | 204（can_manage=true） |

**说明**：
- POST 和 DELETE 的方法级 `@RequirePerm` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- PATCH 没有方法级权限装饰器，进入 service 后先 `getAccess` 判 `visible`（否则 404），再判 `can_manage`（否则 403）。
- DELETE 即使有 `project.delete` 权限，service 内仍要判 `can_manage`；非管理者（如只有 project.delete 但没有 project.edit 且不是 PM）返回 403。

## 6 业务规则与边界情况

### 6.1 项目编号生成

- 不传 `code` 时自动生成：`'PRJ-' + 3 位序号`。
- 序号 = 现有 code 形如 `PRJ-数字` 的最大序号 + 1，**含软删项目**。
- 唯一冲突重试 3 次；3 次都冲突则抛 `CONFLICT_DUPLICATE`「项目编号已存在」。

**算例 1**：现有 code 为 `PRJ-001`、`PRJ-002`、`PRJ-003`（其中 `PRJ-002` 已软删）→ 新 code = `PRJ-004`。

**算例 2**：现有 code 为 `PRJ-001`、`PRJ-099` → 新 code = `PRJ-100`。

**算例 3**：现有 code 为 `PRJ-001`、`PRJ-002`，但 `PRJ-003` 已被并发事务占用 → 第一次生成 `PRJ-003` 冲突，重试生成 `PRJ-004`。

### 6.2 成员校验

- `pm_id` 与 `member_ids`（去重后）全部写入 `project_member`，`member_role='member'`。
- 每个人必须是 `status='active'` 的用户，且有效权限含 `project.view` 或 `'*'`（用 `PermissionService.getCurrentUserContext` 逐个查）。
- 不满足 → `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
- 整个创建在一个事务里，任何一步失败全部回滚。

**算例**：`pm_id=10`（eA，有 project.view），`member_ids=[11, 12, 11]`（eB 有 project.view，sales 无 project 权限）→ 去重后 `[11, 12]`，sales 校验失败 → 400，项目未创建，`project` 表和 `project_member` 表都没有新记录。

### 6.3 deliverables 处理

- 创建时：每行去首尾空格、去空行，存 `[{text, done:false}]`。
- 编辑时：直接替换为传入的 `[{text, done}]` 数组。

**算例**：`deliverables: ['  a ', '', 'b']` → 存 `[{"text":"a","done":false},{"text":"b","done":false}]`。

### 6.4 PM 转交

- `pm_id` 变化时触发：
  - 新 PM 必须 active 且有 `project.view`（否则 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」）。
  - 新 PM 不是成员 → 自动插入 `project_member`（`member_role='member'`）。
  - 新 PM 原来是 observer → 改为 `member`。
  - 旧 PM 保留为 `member`（若旧 PM 不在 project_member 表中，则插入一条 `member_role='member'`）。
- 审计：`project.update` 之外另写一条 `project.pm_transfer`，`before` 记录旧 PM id，`after` 记录新 PM id。

**算例**：项目 PM=eA，成员 [eB]。PATCH `pm_id=eC`（eC 非成员）→ eC 成为成员且 `is_pm=true`，eA 仍是成员、`is_pm=false`，之后 eA PATCH → 403。

### 6.5 项目状态限制

- PATCH 时项目 status 为 `completed` 或 `cancelled` → `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
- DELETE 时本项目存在 `status <> 'cancelled'` 的任务 → `RULE_TASK_STATE_INVALID`「项目还有未取消的任务，不能删除」。

### 6.6 软删

- DELETE 设置 `deleted_at = clock.now()`，返回 204。
- 软删后 `GET /projects/:id` 返回 404「项目不存在」。

### 6.7 空 body

- PATCH body 为空对象 `{}` → `VALIDATION_FAILED` 400。

### 6.8 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型位置（PG 报 inconsistent types deduced）。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-write.spec.ts`

`describe('projects write')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 PRJ-02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `permission` 行：`project.view`、`project.create`、`project.edit`、`project.delete`（若不存在）
- 插入 `period` 行（task 外键需要）

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `工程师 POST /projects 返回 403` | eA 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 2 | `sales POST /projects 返回 403` | sales 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 3 | `manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员` | manager 登录，POST `{name:'项目A', pm_id:eA, member_ids:[eB]}` | `res.statusCode === 201`，`res.json().code === 'PRJ-001'`，members 含 eA（`is_pm:true`）和 eB（`is_pm:false`） |
| 4 | `再建一个不传 code 的项目自动生成 PRJ-002` | manager 登录，POST `{name:'项目B', pm_id:eA}` | `res.statusCode === 201`，`res.json().code === 'PRJ-002'` |
| 5 | `传重复 code 返回 409` | manager 登录，POST `{name:'项目C', code:'PRJ-001', pm_id:eA}` | `res.statusCode === 409`，`res.json().code === 'CONFLICT_DUPLICATE'` |
| 6 | `member_ids 含 sales 返回 400 且项目未创建` | manager 登录，POST `{name:'项目D', pm_id:eA, member_ids:[sales]}`；记录创建前项目数 | `res.statusCode === 400`，`res.json().code === 'VALIDATION_FAILED'`；SQL 查项目数不变 |
| 7 | `deliverables 去空格去空行` | manager 登录，POST `{name:'项目E', pm_id:eA, deliverables:['  a ', '', 'b']}` | `res.statusCode === 201`，`res.json().deliverables` 为 `[{text:'a',done:false},{text:'b',done:false}]` |
| 8 | `eA(PM) PATCH 改名返回 200` | eA 登录，PATCH 项目A `{name:'项目A改'}` | `res.statusCode === 200`，`res.json().name === '项目A改'` |
| 9 | `eB(成员) PATCH 返回 403` | eB 登录，PATCH 项目A `{name:'x'}` | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 10 | `eD(非成员) PATCH 返回 404` | eD 登录，PATCH 项目A `{name:'x'}` | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 11 | `PATCH 空 body 返回 400` | eA 登录，PATCH 项目A `{}` | `res.statusCode === 400`，`res.json().code === 'VALIDATION_FAILED'` |
| 12 | `PATCH deliverables 勾选 done=true 生效` | eA 登录，PATCH 项目A `{deliverables:[{text:'a',done:true}]}` | `res.statusCode === 200`，`res.json().deliverables[0].done === true` |
| 13 | `PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403` | eA 登录，PATCH 项目A `{pm_id:eC}` | `res.statusCode === 200`，members 含 eC（`is_pm:true`）、eA（`is_pm:false`）；之后 eA PATCH → 403 |
| 14 | `项目 completed 后 PATCH 返回 422` | SQL 直接改项目A status 为 completed；eC 登录 PATCH `{name:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 15 | `有 active 任务的项目 DELETE 返回 422` | SQL 插入项目B 的 active 任务；manager 登录 DELETE 项目B | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 16 | `空项目 manager DELETE 返回 204，之后 GET 返回 404` | manager 登录 DELETE 项目C（无任务） | `res.statusCode === 204`；之后 GET 项目C → 404 |
| 17 | `eA 是 PM 但没有 project.delete 权限 DELETE 返回 403` | eA 登录 DELETE 项目A | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得修改、不得删除已有用例。
11. **`apps/api/src/modules/projects/project-access.ts`**：不修改。
12. **PRJ-02A 已有接口行为**：`GET /projects`、`GET /projects/:id` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加三个路由：`POST /projects`（方法级 `@RequirePerm('project.create')`）、`PATCH /projects/:id`、`DELETE /projects/:id`（方法级 `@RequirePerm('project.delete')`）。
2. `projects.service.ts` 追加 `create`、`update`、`remove` 三个方法；`update` 和 `remove` 先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）。
3. `projects.dto.ts` 追加 `ProjectCreateSchema`、`ProjectUpdateSchema`；`ProjectUpdateSchema` 用 `.refine()` 保证至少一个字段。
4. 创建项目在一个事务内完成：插入 project、插入 project_member（PM + 去重后的 member_ids）、写审计 `project.create`。
5. 项目编号自动生成逻辑正确：`'PRJ-' + 3 位序号`，含软删项目，冲突重试 3 次。
6. 成员校验：pm_id 和 member_ids 中每个人必须是 active 用户且有效权限含 `project.view` 或 `'*'`，否则 400 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
7. deliverables 创建时去空格去空行存 `[{text, done:false}]`；编辑时直接替换。
8. PM 转交：新 PM 校验通过后成为成员且 `is_pm=true`，旧 PM 保留为成员；审计写 `project.update` 和 `project.pm_transfer`。
9. PATCH 项目 status 为 completed/cancelled → 422 `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
10. DELETE 项目存在非 cancelled 任务 → 422 `RULE_TASK_STATE_INVALID`「项目还有未取消的任务，不能删除」；否则软删并 204。
11. 审计：`project.create`、`project.update`、`project.pm_transfer`、`project.delete` 四条 action 都写入。
12. `docs/api/paths/projects.yaml` 追加 POST、PATCH、DELETE 三个路径契约。
13. `apps/api/test/projects-write.spec.ts` 存在，第 7 节列出的 17 个用例全部通过。
14. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID` 五个，没有发明新错误码。
15. 没有修改第 8 节列出的任何不准动的文件。
16. 已有测试 `projects-read.spec.ts` 全部通过，PRJ-02A 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 16：项目 C 在用例 5 中因 409 未创建，改为在用例内新建一个空项目 F（manager POST，无任务），再 DELETE 项目 F → 204，之后 GET → 404。
2. 用例 17：eA 在用例 13 之后已不是项目 A 的 PM，改为对项目 E（用例 7 创建，PM=eA）执行 DELETE → 403（方法级 @RequirePerm('project.delete') 拦截）。
3. （更正）测试库只跑迁移、不跑 seeds，permission 表里没有 project.* 权限码。测试必须照 projects-read.spec.ts 第 128 行的写法，先 `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING` 插入用到的每个权限码（含 '*'、project.view/create/edit/delete），再 grant；否则 role_permission 插不进去，所有写接口都会 403。PATCH 路由不加 project.edit（PM 是工程师时没有 project.edit，靠 service 内 can_manage 判定），审核意见若与此矛盾以规格为准。
4. 各用例对同一项目的依赖顺序要写清，或每个用例自建所需项目，避免顺序耦合。
