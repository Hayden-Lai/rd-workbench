# PRJ-03A 项目完成、重开与状态日志接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 3 个接口：

1. `POST /projects/:id/complete`：完成项目（仅 `active` 状态可完成）。
2. `POST /projects/:id/reopen`：重开已完成项目（仅 `completed` 状态可重开）。
3. `GET /projects/:id/status-logs`：查看项目状态变更日志。

**不在本任务内**：项目暂停/恢复/取消接口、前端页面、任务创建/编辑接口。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」。
- `complete` 和 `reopen` 要求 `can_manage`，否则 403 `PERM_FORBIDDEN`。
- `status-logs` 只要求 `visible` 即可，不要求 `can_manage`。
- 状态转换统一写一条 `project_status_log(project_id, from_status, to_status, reason, actor_id)` 并审计 `'project.status_change'`，与状态更新在同一事务。
- 审计用 `AuditService.write`；时间用 `Clock`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422、`RULE_REASON_REQUIRED` 422。
- 原因字段统一：`reason` 去首尾空格后 2–500 字，缺失或过短 → `RULE_REASON_REQUIRED`。
- 不得改动 PRJ-02A/02B/02C 已有接口行为与已有测试。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 3 个路由：`POST /projects/:id/complete`、`POST /projects/:id/reopen`、`GET /projects/:id/status-logs` |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 3 个方法：`complete`、`reopen`、`listStatusLogs`；注入 `AuditService`、`Clock`（若 02B 已注入则复用） |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加状态转换、状态日志写入、状态日志查询、任务状态统计、交付物检查等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectCompleteBodySchema`、`ProjectReopenBodySchema` 及类型 |
| `docs/api/paths/projects.yaml` | 修改 | 追加 3 个路径的 OpenAPI 契约 |
| `apps/api/test/projects-status-a.spec.ts` | 新建 | 集成测试，`describe('projects status a')` |

**明确不准动的文件**：
- `apps/api/migrations/` 下所有文件（迁移 0021 已存在，本任务不新建迁移）
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/projects-read.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-write.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-members.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（02A/02B 已建，本任务不修改）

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

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);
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
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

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
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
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

### 4.1 POST /projects/:id/complete

- **路径**：`/api/projects/:id/complete`（控制器写 `@Post(':id/complete')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 否 | 去首尾空格后 2–500 字；不传默认「项目完成」 |

- **请求示例**：

```json
{
  "reason": "所有任务已验收，交付物已确认"
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.16），`status` 为 `completed`。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「只有进行中的项目可以完成」。
  3. 未取消任务数 = 0 → 422 `RULE_TASK_STATE_INVALID`「项目没有任务，不能完成，只能取消」。
  4. 存在未取消且 `status NOT IN ('accepted','closed')` 的任务 → 422 `RULE_TASK_STATE_INVALID`「还有 N 个任务未验收」（N 为未验收任务数）。
  5. `deliverables` 中任一 `done=false` → 422 `RULE_TASK_STATE_INVALID`「交付 DoD 还有 N 项未勾选」（N 为未勾选项数）；`deliverables` 为空数组视为通过。
  6. 全部通过 → 在事务内：更新 `project.status='completed'`、`updated_at=now`；插入 `project_status_log(from_status='active', to_status='completed', reason, actor_id)`；写审计 `project.status_change`。返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数，或 `reason` 去首尾空格后长度不在 2–500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以完成 | 项目 status 不是 active |
| `RULE_TASK_STATE_INVALID` | 422 | 项目没有任务，不能完成，只能取消 | 未取消任务数为 0 |
| `RULE_TASK_STATE_INVALID` | 422 | 还有 N 个任务未验收 | 存在未取消且 status not in ('accepted','closed') 的任务 |
| `RULE_TASK_STATE_INVALID` | 422 | 交付 DoD 还有 N 项未勾选 | deliverables 中任一 done=false |

### 4.2 POST /projects/:id/reopen

- **路径**：`/api/projects/:id/reopen`（控制器写 `@Post(':id/reopen')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **请求示例**：

```json
{
  "reason": "有任务被申诉推翻，需要重新处理"
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.16），`status` 为 `active`。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 缺失或去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `completed` → 422 `RULE_TASK_STATE_INVALID`「只有已完成的项目可以重开」。
  4. 全部通过 → 在事务内：更新 `project.status='active'`、`updated_at=now`；插入 `project_status_log(from_status='completed', to_status='active', reason, actor_id)`；写审计 `project.status_change`。返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | `reason` 缺失或去首尾空格后长度 <2 或 >500 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已完成的项目可以重开 | 项目 status 不是 completed |

### 4.3 GET /projects/:id/status-logs

- **路径**：`/api/projects/:id/status-logs`（控制器写 `@Get(':id/status-logs')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "items": [
    {
      "id": 2,
      "from_status": "completed",
      "to_status": "active",
      "reason": "有任务被申诉推翻，需要重新处理",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-15T10:00:00.000Z"
    },
    {
      "id": 1,
      "from_status": "active",
      "to_status": "completed",
      "reason": "项目完成",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-10T09:00:00.000Z"
    }
  ]
}
```

- **排序**：`created_at DESC, id DESC`。
- **业务规则**：
  - `actor_name` 来自 `app_user.display_name`（JOIN）。
  - 空列表返回 `{ "items": [] }`，HTTP 200。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | complete | reopen | status-logs |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200 |
| 工程师 eB（member） | project.view | 403（can_manage=false） | 403（can_manage=false） | 200 |
| 工程师 eD（非成员） | project.view | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长（只读） | project.view | 403（can_manage=false） | 403（can_manage=false） | 200 |
| 经理 | project.view + project.edit | 200（can_manage=true） | 200（can_manage=true） | 200 |
| BOSS | `*` | 200（can_manage=true） | 200（can_manage=true） | 200 |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `status-logs` 只要求 `visible`，不要求 `can_manage`。

## 6 业务规则与边界情况

### 6.1 完成项目校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 项目 `status` 不是 `active` → 422「只有进行中的项目可以完成」
4. 未取消任务数 = 0 → 422「项目没有任务，不能完成，只能取消」
5. 存在未取消且 `status NOT IN ('accepted','closed')` 的任务 → 422「还有 N 个任务未验收」
6. `deliverables` 中任一 `done=false` → 422「交付 DoD 还有 N 项未勾选」
7. 全部通过 → 事务内更新状态 + 写日志 + 审计

**算例 1**：项目 P1（active），有 3 个未取消任务，全部 `accepted`，deliverables 全部 `done=true` → complete 成功，status 变为 `completed`，status-logs 有 1 条 `active → completed`。

**算例 2**：项目 P2（active），有 2 个未取消任务，1 个 `accepted`、1 个 `active` → complete 返回 422「还有 1 个任务未验收」。

**算例 3**：项目 P3（active），有 1 个未取消任务 `accepted`，deliverables 有 2 项，1 项 `done=true`、1 项 `done=false` → complete 返回 422「交付 DoD 还有 1 项未勾选」。

**算例 4**：项目 P4（active），0 个未取消任务 → complete 返回 422「项目没有任务，不能完成，只能取消」。

**算例 5**：项目 P5（completed）→ complete 返回 422「只有进行中的项目可以完成」。

### 6.2 重开项目校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. `reason` 缺失或去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」
4. 项目 `status` 不是 `completed` → 422「只有已完成的项目可以重开」
5. 全部通过 → 事务内更新状态 + 写日志 + 审计

**算例 1**：项目 P1（completed），reopen `{reason:'有任务被申诉推翻'}` → 成功，status 变为 `active`，status-logs 有 2 条（`active → completed`、`completed → active`）。

**算例 2**：项目 P1（active），reopen `{reason:'测试'}` → 422「只有已完成的项目可以重开」。

**算例 3**：项目 P1（completed），reopen 不带 reason → 422 `RULE_REASON_REQUIRED`「必须填写原因」。

**算例 4**：项目 P1（completed），reopen `{reason:'  '}`（去首尾空格后为空）→ 422 `RULE_REASON_REQUIRED`「必须填写原因」。

### 6.3 reason 字段校验

- `complete`：`reason` 可选，不传默认「项目完成」；传了则去首尾空格后 2–500 字。
- `reopen`：`reason` 必填，去首尾空格后 2–500 字。
- 去首尾空格后长度 <2 或 >500 → `RULE_REASON_REQUIRED`「必须填写原因」。

**算例**：
- `reason: '  有任务被申诉推翻，需要重新处理  '` → 去首尾空格后 `'有任务被申诉推翻，需要重新处理'`，长度 14，通过。
- `reason: '  '` → 去首尾空格后 `''`，长度 0，失败。
- `reason: 'a'` → 长度 1，失败。
- `reason: 'a'.repeat(501)` → 长度 501，失败。

### 6.4 状态日志写入

- 每次状态转换（complete、reopen）在**同一事务**内：
  1. `UPDATE project SET status=$2, updated_at=$3 WHERE id=$1`
  2. `INSERT INTO project_status_log (project_id, from_status, to_status, reason, actor_id, created_at) VALUES ($1, $2, $3, $4, $5, $6)`
  3. `AuditService.write({ actorId, action: 'project.status_change', targetType: 'project', targetId: String(projectId), before: { status: fromStatus }, after: { status: toStatus }, reason }, q)`
- 任何一步失败，整个事务回滚。

### 6.5 任务状态统计

- 未取消任务 = `status <> 'cancelled'` 的任务。
- 未验收任务 = 未取消且 `status NOT IN ('accepted','closed')` 的任务。
- 未验收任务数 N 用于错误文案「还有 N 个任务未验收」。

**算例**：
- 项目有 5 个任务：2 个 `accepted`、1 个 `closed`、1 个 `active`、1 个 `cancelled` → 未取消任务数 = 4，未验收任务数 = 1（active）。

### 6.6 deliverables 检查

- `deliverables` 是 JSONB 数组，元素为 `{text: string, done: boolean}`。
- 任一元素 `done=false` → 422「交付 DoD 还有 N 项未勾选」，N 为 `done=false` 的元素数。
- `deliverables` 为空数组 `[]` → 视为通过。

**算例**：
- `deliverables: [{"text":"a","done":true},{"text":"b","done":false}]` → N=1，失败。
- `deliverables: []` → 通过。
- `deliverables: [{"text":"a","done":true}]` → 通过。

### 6.7 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.8 空列表

- `status-logs`：项目无状态日志时 `items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-status-a.spec.ts`

`describe('projects status a')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `period` 行（task 外键需要）
- 项目 P1：pm = eA，成员 eB（member），status='active'，deliverables 全部 done=true
- 项目 P2：pm = eA，status='active'，deliverables 全部 done=true，无任务
- 项目 P3：pm = eA，status='active'，deliverables 有 1 项 done=false
- 项目 P4：pm = eA，status='completed'
- 项目 P5：pm = eA，status='active'，deliverables 全部 done=true
- 任务：P1 下插入 1 个 `accepted` 任务；P3 下插入 1 个 `accepted` 任务；P5 下插入 1 个 `active` 任务

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `无任务项目 complete 返回 422` | eA 登录，P2 无任务 | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「项目没有任务」 |
| 2 | `有 active 任务 complete 返回 422 且文案含 1 个任务未验收` | eA 登录，P5 有 1 个 active 任务 | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「1 个任务未验收」 |
| 3 | `任务全 accepted 但 deliverables 有未勾选返回 422` | eA 登录，P3 有 1 个 accepted 任务，deliverables 有 1 项 done=false | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「交付 DoD 还有 1 项未勾选」 |
| 4 | `全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed` | eA 登录，P1 有 1 个 accepted 任务，deliverables 全部 done=true | `res.statusCode === 200`，`res.json().status === 'completed'`；GET status-logs 返回 1 条，`from_status === 'active'`，`to_status === 'completed'` |
| 5 | `eB 普通成员 complete 返回 403` | eB 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 6 | `eD 非成员 complete 返回 404` | eD 登录，P1 存在 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 7 | `completed 项目 reopen 不带 reason 返回 422` | eA 登录，P4 completed | `res.statusCode === 422`，`res.json().code === 'RULE_REASON_REQUIRED'` |
| 8 | `completed 项目 reopen 带 reason 返回 active 且 status-logs 有 2 条` | eA 登录，P4 completed，reopen `{reason:'有任务被申诉推翻'}` | `res.statusCode === 200`，`res.json().status === 'active'`；GET status-logs 返回 2 条 |
| 9 | `active 项目 reopen 返回 422` | eA 登录，P1 active，reopen `{reason:'测试'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「只有已完成的项目可以重开」 |
| 10 | `sales status-logs 返回 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 11 | `组长只读可以读 status-logs` | group_leader 登录，P1 存在 | `res.statusCode === 200`，`items` 是数组 |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 4 和用例 8 用不同的项目（P1 和 P4），避免用例顺序相互影响。
- 用例 9 用 P1（active），用例 8 用 P4（completed），互不影响。

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得删除、不得修改已有用例。
11. **`apps/api/test/projects-write.spec.ts`**：不得删除、不得修改已有用例。
12. **`apps/api/test/projects-members.spec.ts`**：不得删除、不得修改已有用例。
13. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
14. **`apps/api/src/modules/projects/projects.module.ts`**：02A/02B 已建，本任务不修改。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加 3 个路由：`POST /projects/:id/complete`、`POST /projects/:id/reopen`、`GET /projects/:id/status-logs`。
2. `projects.service.ts` 追加 3 个方法：`complete`、`reopen`、`listStatusLogs`；`complete` 和 `reopen` 先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）；`listStatusLogs` 只要求 `visible`。
3. `projects.dto.ts` 追加 `ProjectCompleteBodySchema`（`reason` 可选，去首尾空格后 2–500 字）和 `ProjectReopenBodySchema`（`reason` 必填，去首尾空格后 2–500 字）。
4. `complete` 校验顺序正确：非 active → 422「只有进行中的项目可以完成」；无未取消任务 → 422「项目没有任务，不能完成，只能取消」；有未验收任务 → 422「还有 N 个任务未验收」；deliverables 有未勾选 → 422「交付 DoD 还有 N 项未勾选」；全部通过 → status='completed'，reason 默认「项目完成」。
5. `reopen` 校验顺序正确：reason 缺失或过短 → 422 `RULE_REASON_REQUIRED`「必须填写原因」；非 completed → 422「只有已完成的项目可以重开」；全部通过 → status='active'。
6. 状态转换在同一事务内完成：更新 project.status、插入 project_status_log、写审计 `project.status_change`，任何一步失败全部回滚。
7. `status-logs` 返回 `{items:[{id, from_status, to_status, reason, actor_id, actor_name, created_at}]}`，按 `created_at DESC, id DESC` 排序，`actor_name` 来自 `app_user.display_name`。
8. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`RULE_TASK_STATE_INVALID`、`RULE_REASON_REQUIRED` 五个，没有发明新错误码。
9. `docs/api/paths/projects.yaml` 追加 3 个路径的完整契约。
10. `apps/api/test/projects-status-a.spec.ts` 存在，第 7 节列出的 11 个用例全部通过。
11. 没有修改第 8 节列出的任何不准动的文件。
12. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，02A/02B/02C 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 8：P4 是直接 SQL 置为 completed 的，没有历史日志；reopen 后断言改为「status-logs 最新一条 from_status='completed'、to_status='active'、reason 为传入值」，不要断言总条数为 2。
2. reason 校验：去首尾空格后为空 → RULE_REASON_REQUIRED（422）；超过 500 字 → VALIDATION_FAILED。complete 的 reason 可选。
