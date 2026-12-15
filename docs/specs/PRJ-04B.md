# PRJ-04B FS 前置设置与甘特数据接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 2 个接口：

1. `PUT /projects/:id/tasks/:taskId/predecessor`：设置或清除任务的前置任务（FS 关系）。
2. `GET /projects/:id/gantt`：返回项目甘特图数据。

**不在本任务内**：前端甘特图页面、插入属性、甘特拖动、里程碑、项目状态流转。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`。
- 设置前置任务要求 `can_manage`；甘特数据 `visible` 即可。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`RULE_TASK_STATE_INVALID` 422。
- 审计 action：`'project.task_predecessor'`。
- 不写 `task_change_log`。
- 日期格式 `'YYYY-MM-DD'`。
- 甘特接口不返回分数（`fixed_points`）。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 `PUT /projects/:id/tasks/:taskId/predecessor` 和 `GET /projects/:id/gantt` 两个路由 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `setTaskPredecessor`、`getGantt` 两个方法；注入 `AuditService`（若尚未注入） |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加 `findTaskForPredecessor`、`findPredecessorChain`、`updateTaskPredecessor`、`listGanttTasks` 四个查询方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `SetPredecessorBodySchema`、`PredecessorPathParamsSchema` |
| `docs/api/paths/projects.yaml` | 修改 | 追加两个路径的 OpenAPI 契约 |
| `apps/api/test/projects-gantt.spec.ts` | 新建 | 集成测试，`describe('projects gantt')` |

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

### 3.2 task 表结构（迁移 0005 + 迁移 0021 追加字段，原文）

出处：`apps/api/migrations/0005_plan_task.sql` + `apps/api/migrations/0021_project.sql`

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

-- 迁移 0021 追加：
alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);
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

### 3.16 PRJ-02C 的任务列表返回结构（口径）

出处：`docs/specs/PRJ-02C.md` 第 4.5 节

```json
{
  "items": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "category": "A",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "plan_days": 10.5,
      "fixed_points": 20,
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    }
  ]
}
```

## 4 接口定义

### 4.1 PUT /projects/:id/tasks/:taskId/predecessor

- **路径**：`/api/projects/:id/tasks/:taskId/predecessor`（控制器写 `@Put(':id/tasks/:taskId/predecessor')`）
- **方法**：PUT
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | number | 是 | 项目 ID，正整数 |
| `taskId` | number | 是 | 任务 ID，正整数 |

- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `predecessor_task_id` | number \| null | 是 | 前置任务 ID；传 `null` 表示清除前置 |
| `lag_days` | number | 否 | 滞后天数，0～5 整数，默认 0 |

- **请求示例（设置前置）**：

```json
{
  "predecessor_task_id": 100,
  "lag_days": 2
}
```

- **请求示例（清除前置）**：

```json
{
  "predecessor_task_id": null
}
```

- **响应 200**：

```json
{
  "task_id": 101,
  "predecessor_task_id": 100,
  "predecessor_lag_days": 2
}
```

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「项目不是进行中」。
  3. 任务不存在或 `task.project_id <> :id` → 404 `NOT_FOUND`「任务不存在」。
  4. `predecessor_task_id === null` → 清除前置：`predecessor_task_id = null`，`predecessor_lag_days = 0`，返回 200。
  5. `predecessor_task_id === taskId` → 400 `VALIDATION_FAILED`「不能把自己设为前置」。
  6. 前置任务不存在、`predecessor.project_id <> :id`、或 `predecessor.status = 'cancelled'` → 400 `VALIDATION_FAILED`「前置任务必须是本项目未取消的任务」。
  7. 成环检查：沿 `predecessor_task_id` 链从前置任务往上走，遇到当前任务即成环，链长上限 60 → 400 `VALIDATION_FAILED`「前置关系不能成环」。
  8. `lag_days` 不在 0～5 整数 → 400 `VALIDATION_FAILED`（Zod 校验）。
  9. 全部通过 → 更新 `task.predecessor_task_id` 和 `task.predecessor_lag_days`，写审计，返回 200。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `predecessor_task_id` 不是正整数或 null、`lag_days` 不在 0～5 整数 |
| `VALIDATION_FAILED` | 400 | 不能把自己设为前置 | `predecessor_task_id === taskId` |
| `VALIDATION_FAILED` | 400 | 前置任务必须是本项目未取消的任务 | 前置任务不存在、不属于本项目、或已取消 |
| `VALIDATION_FAILED` | 400 | 前置关系不能成环 | 沿前置链遇到当前任务 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `NOT_FOUND` | 404 | 任务不存在 | 任务不存在或不属于该项目 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中 | 项目 status 不是 active |

### 4.2 GET /projects/:id/gantt

- **路径**：`/api/projects/:id/gantt`（控制器写 `@Get(':id/gantt')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active"
  },
  "can_manage": true,
  "tasks": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    },
    {
      "id": 101,
      "task_no": "T-002",
      "title": "实现鉴权接口",
      "owner_id": 11,
      "owner_name": "李四",
      "status": "todo",
      "progress": 0,
      "start_date": "2025-01-16",
      "due_date": "2025-01-20",
      "predecessor_task_id": 100,
      "predecessor_lag_days": 2
    }
  ]
}
```

- **排序**：`start_date ASC, id ASC`。
- **业务规则**：
  - 返回该项目下所有 `status <> 'cancelled'` 的任务。
  - `owner_name` 来自 `app_user.display_name`（JOIN）。
  - 日期字段 `start_date`、`due_date` 格式化为 `'YYYY-MM-DD'`。
  - **不返回** `fixed_points`、`plan_days`、`category` 等分数相关字段。
  - `predecessor_task_id` 可能为 null，`predecessor_lag_days` 为整数。
  - `can_manage` 来自 `getAccess` 返回值。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 设置前置任务 | 甘特数据 |
|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 |
| 工程师 eA（P1 PM） | project.view | self | 200（can_manage=true） | 200，can_manage=true |
| 工程师 eB（P1 member） | project.view | self | 403（can_manage=false） | 200，can_manage=false |
| 工程师 eB（P1 observer） | project.view | self | 403（can_manage=false） | 200，can_manage=false |
| 工程师 eD（非成员） | project.view | self | 404（不可见） | 404（不可见） |
| 组长 | project.view | group | 403（can_manage=false） | 200，can_manage=false |
| 经理 | project.view + project.edit | team | 200（全局管理） | 200，can_manage=true |
| BOSS | `*` | all | 200（全局管理） | 200，can_manage=true |
| 本项目 PM（产品经理） | project.view | self | 200（can_manage=true） | 200，can_manage=true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- 甘特数据 `visible` 即可，不要求 `can_manage`。

## 6 业务规则与边界情况

### 6.1 成环检查算法

**输入**：当前任务 ID `taskId`，要设置的前置任务 ID `predecessorId`。

**算法**：
1. 从 `predecessorId` 开始，沿 `predecessor_task_id` 链往上走。
2. 每一步检查当前节点是否等于 `taskId`：
   - 等于 → 成环，返回 400「前置关系不能成环」。
3. 链长上限 60：走了 60 步还没到 `taskId` 也没到链尾（`predecessor_task_id IS NULL`）→ 视为不成环（防御性截断，避免死循环）。
4. 遇到 `predecessor_task_id IS NULL` → 不成环，通过。

**实现方式**：在 repository 中用递归 CTE 或循环查询。推荐用递归 CTE：

```sql
WITH RECURSIVE chain AS (
  SELECT predecessor_task_id
    FROM task
   WHERE id = $1
  UNION ALL
  SELECT t.predecessor_task_id
    FROM task t
    JOIN chain c ON t.id = c.predecessor_task_id
   WHERE c.predecessor_task_id IS NOT NULL
)
SELECT count(*)::int AS depth
  FROM chain
 WHERE predecessor_task_id = $2
```

若 `depth > 0` → 成环。链长上限 60 由递归 CTE 的深度限制或应用层循环次数保证。

**算例 1（不成环）**：
- 任务 A（id=1，无前置）
- 任务 B（id=2，无前置）
- 设置 B 的前置为 A → 从 A 往上走：A 无前置，链结束，不成环 → 通过。

**算例 2（成环）**：
- 任务 A（id=1，predecessor_task_id=2）
- 任务 B（id=2，predecessor_task_id=null）
- 设置 B 的前置为 A → 从 A 往上走：A → B（当前任务）→ 成环 → 400。

**算例 3（长链不成环）**：
- 任务 1 → 2 → 3 → ... → 60（每个的前置是下一个）
- 设置任务 61 的前置为任务 1 → 从 1 往上走 60 步到 60，60 无前置，不成环 → 通过。

### 6.2 清除前置

- `predecessor_task_id = null` 时：
  - `task.predecessor_task_id = null`
  - `task.predecessor_lag_days = 0`
  - 不检查前置任务是否存在、是否取消、是否成环。
  - 项目仍需 `active`，任务仍需属于该项目。

**算例**：
- 任务 B 当前前置为 A（lag=2），PUT `{predecessor_task_id: null}` → 200，返回 `{task_id: B, predecessor_task_id: null, predecessor_lag_days: 0}`。

### 6.3 lag_days 校验

- `lag_days` 为可选字段，默认 0。
- 必须是 0～5 的整数（Zod `z.number().int().min(0).max(5)`）。
- 传 `null` 时清除前置，`lag_days` 忽略（置 0）。

**算例**：
- `lag_days: 6` → 400 `VALIDATION_FAILED`
- `lag_days: 2.5` → 400 `VALIDATION_FAILED`
- `lag_days: -1` → 400 `VALIDATION_FAILED`
- 不传 `lag_days` → 默认 0

### 6.4 项目状态限制

- 项目 `status` 不是 `active`（即 `paused`、`completed`、`cancelled`）→ 422 `RULE_TASK_STATE_INVALID`「项目不是进行中」。
- 甘特接口不限制项目状态，任何可见项目都能看。

### 6.5 任务归属校验

- 任务必须存在且 `task.project_id = :id`，否则 404「任务不存在」。
- 前置任务必须存在且 `predecessor.project_id = :id` 且 `predecessor.status <> 'cancelled'`，否则 400「前置任务必须是本项目未取消的任务」。

### 6.6 审计

- 设置或清除前置成功后写审计：
  - `action: 'project.task_predecessor'`
  - `targetType: 'task'`
  - `targetId: String(taskId)`
  - `before: { predecessor_task_id: 旧值, predecessor_lag_days: 旧值 }`
  - `after: { predecessor_task_id: 新值, predecessor_lag_days: 新值 }`
- 不写 `task_change_log`。

### 6.7 甘特数据字段转换

- `start_date`、`due_date`：PG `date` 类型，统一格式化为 `'YYYY-MM-DD'`。
- `progress`：整数，原样输出。
- `predecessor_task_id`：可能为 null，原样输出。
- `predecessor_lag_days`：整数，原样输出。
- **不返回** `fixed_points`、`plan_days`、`category`。

### 6.8 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.9 空列表

- 甘特接口：项目无未取消任务时 `tasks` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-gantt.spec.ts`

`describe('projects gantt')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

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
- 项目 P1：pm = eA，成员 eB（member），status='active'
- 项目 P2：pm = 其他用户，status='active'（用于跨项目前置测试）
- 任务 A：P1 下，status='active'，start_date='2025-01-01'，due_date='2025-01-10'
- 任务 B：P1 下，status='todo'，start_date='2025-01-11'，due_date='2025-01-20'
- 任务 C：P1 下，status='cancelled'（用于甘特不含 cancelled 测试）
- 任务 D：P2 下，status='active'（用于跨项目前置测试）

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置，PostgreSQL 会报「inconsistent types deduced for parameter」。
- 每个用例尽量自建所需任务，避免用例顺序相互影响。
- 除 boss 的 `'*'` 外权限码不要往 permission 表插新行，只 grant。

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2` | eA 登录，P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A, lag_days: 2}` → 200，返回 `{task_id: B, predecessor_task_id: A, predecessor_lag_days: 2}`；GET `/api/projects/P1/gantt` → 200，tasks 中 B 的 `predecessor_task_id === A`、`predecessor_lag_days === 2` |
| 2 | `清除前置 → null` | eA 登录，P1 存在，任务 B 已有前置 A | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: null}` → 200，返回 `{task_id: B, predecessor_task_id: null, predecessor_lag_days: 0}` |
| 3 | `跨项目前置 → 400` | eA 登录，P1、P2 存在，任务 B（P1）、任务 D（P2）存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: D}` → 400，`code === 'VALIDATION_FAILED'` |
| 4 | `自身 → 400` | eA 登录，P1 存在，任务 B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: B}` → 400，`code === 'VALIDATION_FAILED'` |
| 5 | `A→B 后再设 B→A 成环 → 400` | eA 登录，P1 存在，任务 A、B 存在；先设 B 前置 A 成功 | PUT `/api/projects/P1/tasks/A/predecessor` body `{predecessor_task_id: B}` → 400，`code === 'VALIDATION_FAILED'` |
| 6 | `lag 6 → 400` | eA 登录，P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A, lag_days: 6}` → 400，`code === 'VALIDATION_FAILED'` |
| 7 | `普通成员设置 → 403` | eB 登录（P1 member），P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A}` → 403，`code === 'PERM_FORBIDDEN'` |
| 8 | `非成员 → 404` | eD 登录（非成员），P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A}` → 404，`code === 'NOT_FOUND'` |
| 9 | `gantt 不含 cancelled 任务` | eA 登录，P1 存在，任务 A、B、C（cancelled）存在 | GET `/api/projects/P1/gantt` → 200，tasks 中无 C 的 id |
| 10 | `组长只读可看 gantt` | group_leader 登录，P1 存在，任务 A、B 存在 | GET `/api/projects/P1/gantt` → 200，`can_manage === false`，tasks 非空 |
| 11 | `sales → 403` | sales 登录，P1 存在 | GET `/api/projects/P1/gantt` → 403，`code === 'PERM_FORBIDDEN'` |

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
14. **`apps/api/src/modules/projects/projects.module.ts`**：若已导入 AuditModule 则不动；若未导入则需追加（见第 3.13 节）。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的行为不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 中 2 个新路由存在：`PUT /projects/:id/tasks/:taskId/predecessor`、`GET /projects/:id/gantt`。
2. `projects.service.ts` 中 2 个新方法存在：`setTaskPredecessor`、`getGantt`。
3. `projects.repository.ts` 中 4 个新查询方法存在：`findTaskForPredecessor`、`findPredecessorChain`、`updateTaskPredecessor`、`listGanttTasks`。
4. `projects.dto.ts` 中新增 `SetPredecessorBodySchema`（`predecessor_task_id` 正整数或 null 必填，`lag_days` 可选 0～5 整数默认 0）和 `PredecessorPathParamsSchema`（`id`、`taskId` 正整数）。
5. 设置前置接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；项目非 active 422「项目不是进行中」；任务不属于项目 404「任务不存在」；`predecessor_task_id=null` 清除（lag 置 0）；前置任务不属于同一项目或已取消 400「前置任务必须是本项目未取消的任务」；等于自身 400「不能把自己设为前置」；成环 400「前置关系不能成环」；lag 不在 0～5 400；成功 200 返回 `{task_id, predecessor_task_id, predecessor_lag_days}`。
6. 甘特接口：`getAccess` 可见即可；返回 `{project: {id, code, name, status}, can_manage, tasks: [{id, task_no, title, owner_id, owner_name, status, progress, start_date, due_date, predecessor_task_id, predecessor_lag_days}]}`；不含 cancelled 任务；按 `start_date, id` 排序；日期 `'YYYY-MM-DD'`；不返回分数。
7. 设置前置成功后调用 `AuditService.write`，action 为 `'project.task_predecessor'`；不写 `task_change_log`。
8. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`RULE_TASK_STATE_INVALID` 四个，没有发明新错误码。
9. `docs/api/paths/projects.yaml` 追加了 2 个路径的完整契约。
10. `apps/api/test/projects-gantt.spec.ts` 存在，第 7 节列出的 11 个用例全部通过。
11. 没有修改第 8 节列出的任何不准动的文件。
12. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，行为未改变。

## 10 测试数据注意事项（规格补充，返工根因）

1. 上一轮 11 个用例全部 skipped 的真实原因：测试在 beforeAll 里 `INSERT INTO org_unit (name) ...` 没有给 type 列，触发「null value in column "type" of relation "org_unit" violates not-null constraint」，整个 describe 失败。**不是 resetDb 的问题**，`resetDb` 在 test/helpers/test-db.ts 里确实存在，保持原有导入写法即可。
2. org_unit 表的 type 列 NOT NULL。插入组织时必须写成：`INSERT INTO org_unit (type, name) VALUES ('group', '研发一组') RETURNING id`（写法与 apps/api/test/projects-read.spec.ts 第 134 行一致）。
3. 其它表插入测试数据前，先对照已有 projects-read.spec.ts / projects-members.spec.ts 的插入语句，把所有 NOT NULL 列都填上。
4. 测试库只跑迁移、没有种子数据，permission 表里默认没有 project.view 等权限行。grant 之前必须先插入权限行，否则 role_permission 插不进任何行、所有请求 403。写法：`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`，然后再 `INSERT INTO role_permission (role_id, permission_id) SELECT $1, id FROM permission WHERE code = $2 ON CONFLICT DO NOTHING`（与 projects-read.spec.ts 第 128 行一致）。permission 表没有 name 列，只插 code。
5. period 表 status 列 NOT NULL；插入 period 时把 NOT NULL 列都填上，照已有测试的插入语句写。
