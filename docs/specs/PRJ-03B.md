# PRJ-03B 项目暂停、恢复（按工作日顺延）与取消接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 3 个状态流转接口：

1. `POST /projects/:id/pause`：暂停项目（仅 active 可暂停）。
2. `POST /projects/:id/resume`：恢复项目（仅 paused 可恢复），并按暂停期间的工作日数顺延本项目未完成任务日期。
3. `POST /projects/:id/cancel`：取消项目（active 或 paused 可取消），并取消本项目所有未验收任务。

**不在本任务内**：项目完成（completed）接口、项目重开接口、前端页面、周期变更审批流程。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 403 `PERM_FORBIDDEN`。
- 控制器级 `@RequirePerm('project.view')` 保持不变；三个接口均无方法级权限装饰器，service 内用 `can_manage` 判定。
- 审计用 `AuditService.write`；时间用 `Clock`。
- 状态转换写 `project_status_log` + 审计，事务内完成。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422、`RULE_REASON_REQUIRED` 422。
- 原因字段统一：`reason` 去首尾空格后 2–500 字，缺失或过短 → `RULE_REASON_REQUIRED`。
- 不得改动 PRJ-02A/02B/02C 已有接口行为与已有测试。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 `POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel` 三个路由 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `pause`、`resume`、`cancel` 三个方法；注入 `AuditService`、`Clock` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加状态更新、状态日志、任务查询/更新、任务变更日志等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectStatusReasonSchema` |
| `apps/api/src/modules/projects/project-workdays.ts` | 新建 | 纯函数 `addWorkdays`、`countWorkdays`、`isWorkday` |
| `docs/api/paths/projects.yaml` | 修改 | 追加 pause、resume、cancel 三个路径契约 |
| `apps/api/test/projects-status-b.spec.ts` | 新建 | 集成测试，`describe('projects status b')` |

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
- `apps/api/test/projects-write.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-members.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（02A 已建，本任务不修改）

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

### 3.3 task_change_log 表结构（迁移 0005 + 0012，原文）

出处：`apps/api/migrations/0005_plan_task.sql` + `apps/api/migrations/0012_task_change_log_type.sql`

```sql
create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);
```

```sql
-- task_change_log 增加 type，用于区分状态流转、取消预分冲销等变更类型。
alter table task_change_log
  add column type text not null default 'status_change';
```

**说明**：迁移 0012 给 `task_change_log` 加了 `type` 列，默认值 `'status_change'`。本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整）。若仓库实际迁移中该列允许的值有 CHECK 约束，以迁移原文为准；若没有 CHECK 约束，直接用 `'system_adjust'`。

### 3.4 calendar_day 表结构（口径）

出处：任务大纲「工作日判断：calendar_day 表有该日记录时 kind in ('work','adjust_work') 为工作日、'rest' 为休息；没有记录时周一到周五为工作日」

```sql
-- calendar_day 表（口径，以仓库实际迁移为准）
create table calendar_day (
  id bigint generated always as identity primary key,
  day date not null unique,
  kind text not null check (kind in ('work', 'rest', 'adjust_work')),
  -- 其他字段略
);
```

### 3.5 PermissionService.getCurrentUserContext 签名（原文）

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

### 3.6 DbService 签名（原文）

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

### 3.7 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
```

### 3.8 AppError（原文）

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

### 3.9 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

### 3.10 控制器写法参考（原文）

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

### 3.11 DTO 写法参考（原文）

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

### 3.12 模块定义写法参考（原文）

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

### 3.13 AuditService.write 签名（原文）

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

### 3.14 Clock（原文）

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

### 3.15 测试写法参考（原文）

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

### 3.16 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.17 PRJ-02A 的详情返回结构（口径）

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

### 3.18 cycle-change.repository.ts 中 task_change_log 写入参考（原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.repository.ts`

```typescript
const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'cycle_change', $3::jsonb, $4::jsonb, $5, $6)
`;

async insertChangeLog(
  q: Queryable,
  input: {
    taskId: number;
    actorId: number;
    before: unknown;
    after: unknown;
    reason: string;
    now: Date;
  },
): Promise<void> {
  await q.query(INSERT_CHANGE_LOG_SQL, [
    input.taskId,
    input.actorId,
    JSON.stringify(input.before),
    JSON.stringify(input.after),
    input.reason,
    input.now,
  ]);
}
```

**注意**：本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整），不是 `'cycle_change'`。

## 4 接口定义

### 4.1 POST /projects/:id/pause

- **路径**：`/api/projects/:id/pause`（控制器写 `@Post(':id/pause')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.17），其中 `status` 为 `paused`，`paused_at` 为暂停时间。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「只有进行中的项目可以暂停」。
  4. 全部通过 → 事务内：`status='paused'`，`paused_at=clock.now()`，写 `project_status_log`（from_status='active'，to_status='paused'，reason，actor_id=当前用户），写审计 `project.pause`，返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以暂停 | 项目 status 不是 active |

### 4.2 POST /projects/:id/resume

- **路径**：`/api/projects/:id/resume`（控制器写 `@Post(':id/resume')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `paused` → 422 `RULE_TASK_STATE_INVALID`「只有已暂停的项目可以恢复」。
  4. 计算 `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkday)`。
  5. 事务内：
     - `status='active'`，`paused_at=null`，写 `project_status_log`（from_status='paused'，to_status='active'，reason，actor_id=当前用户），写审计 `project.resume`。
     - 若 `shift > 0`：查询本项目 `status in ('draft','todo','active','blocked')` 的任务；对每个任务：
       - 若 `is_cross_month=false`，且 `addWorkdays(start_date, shift, isWorkday)` 与 `addWorkdays(due_date, shift, isWorkday)` 两者都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（before/after 记 `{startDate, dueDate}`，reason「项目恢复，按暂停 N 个工作日顺延」，changed_by=操作人，type='system_adjust'），加入 `shifted_task_ids`。
       - 不满足条件的任务不改，加入 `needs_manual_adjust`。
  6. 返回 `{project: 详情, shifted_task_ids, needs_manual_adjust, shift_workdays: shift}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已暂停的项目可以恢复 | 项目 status 不是 paused |

### 4.3 POST /projects/:id/cancel

- **路径**：`/api/projects/:id/cancel`（控制器写 `@Post(':id/cancel')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "项目终止"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` 或 `paused` → 422 `RULE_TASK_STATE_INVALID`「项目已结束」。
  4. 事务内：
     - `status='cancelled'`，写 `project_status_log`（from_status=原状态，to_status='cancelled'，reason，actor_id=当前用户），写审计 `project.cancel`。
     - 查询本项目 `status not in ('accepted','closed','cancelled')` 的任务，全部改为 `'cancelled'`，每个任务写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因，changed_by=操作人，type='system_adjust'），收集任务 id 到 `cancelled_task_ids`。
     - 已验收任务（accepted/closed）保留不变。
  5. 返回 `{project: 详情, cancelled_task_ids}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束 | 项目 status 不是 active 或 paused |

## 5 权限矩阵

| 角色 | 权限配置 | pause | resume | cancel |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 工程师 eB（member） | project.view | 403（can_manage=false） | 403（can_manage=false） | 403（can_manage=false） |
| 工程师 eD（非成员） | project.view | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长 | project.view | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） |
| 经理 | project.view + project.edit | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| BOSS | `*` | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 本项目 PM（产品经理） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- 三个接口均无方法级权限装饰器，进入 service 后先 `getAccess` 判 `visible`（否则 404），再判 `can_manage`（否则 403）。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。

## 6 业务规则与边界情况

### 6.1 reason 校验

- `reason` 去首尾空格后长度必须在 2–500 字之间。
- 缺失、空字符串、去空格后 <2 字或 >500 字 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。

**算例**：
- `reason: '  '` → 去空格后长度 0 → 422
- `reason: 'a'` → 去空格后长度 1 → 422
- `reason: 'ab'` → 去空格后长度 2 → 通过
- `reason: 'a'.repeat(501)` → 去空格后长度 501 → 422
- `reason: 'a'.repeat(500)` → 去空格后长度 500 → 通过

### 6.2 工作日判断规则

- `calendar_day` 表有该日记录时：`kind in ('work','adjust_work')` 为工作日，`'rest'` 为休息日。
- 没有记录时：周一到周五为工作日，周六周日为休息日。
- 北京时区（Asia/Shanghai）判断日期。

### 6.3 纯函数定义（project-workdays.ts）

新建文件 `apps/api/src/modules/projects/project-workdays.ts`，导出以下纯函数：

```typescript
export type IsWorkday = (dateStr: string) => boolean;

/**
 * 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。
 * 默认规则：周一到周五为工作日，周六周日为休息日。
 * 调用方可传入自定义 isWorkday 以叠加 calendar_day 调休规则。
 */
export function isWorkday(dateStr: string): boolean;

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number;

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。
 * n >= 0；n = 0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string;
```

**实现要点**：
- 日期解析用 `new Date(dateStr + 'T00:00:00+08:00')` 或等价方式，避免 UTC 时区偏移导致日期错一天。
- 日期格式化用本地函数 `formatDate(d: Date): string`，返回 `'YYYY-MM-DD'`（用 `getFullYear`、`getMonth`、`getDate` 拼接，不用 `toISOString`）。
- `countWorkdays`：从 `fromInclusive` 开始逐日检查，直到 `toExclusive`（不含），累计工作日数。
- `addWorkdays`：从 `dateStr` 的次日开始逐日检查，累计工作日数达到 n 时返回该日期；n=0 返回原日期。

**算例（默认 isWorkday，无调休）**：

`countWorkdays`：
1. `countWorkdays('2025-01-06', '2025-01-10')`（周一到周五，不含周五）→ 4（1/6、1/7、1/8、1/9）
2. `countWorkdays('2025-01-10', '2025-01-14')`（周五到周二，不含周二）→ 2（1/10 周五、1/13 周一；1/11、1/12 是周末）
3. `countWorkdays('2025-01-06', '2025-01-06')` → 0（起止相同）

`addWorkdays`：
1. `addWorkdays('2025-01-06', 3)`（周一）→ `'2025-01-09'`（周四）
2. `addWorkdays('2025-01-10', 3)`（周五）→ `'2025-01-15'`（周三；跳过 1/11、1/12 周末）
3. `addWorkdays('2025-01-06', 0)` → `'2025-01-06'`

**算例（含 calendar_day 调休）**：

假设 calendar_day 有记录：`2025-01-13`（周一）kind='rest'（调休休息），`2025-01-11`（周六）kind='adjust_work'（调休上班）。

自定义 `isWorkdayFn`：
```typescript
function isWorkdayWithCalendar(dateStr: string): boolean {
  const row = calendarMap.get(dateStr);
  if (row) return row.kind === 'work' || row.kind === 'adjust_work';
  return isWorkday(dateStr);
}
```

1. `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)`（周五到周二，不含周二）→ 2（1/10 周五、1/11 周六调休上班；1/12 周日休息、1/13 周一调休休息）
2. `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)`（周五）→ `'2025-01-14'`（周二；1/11 调休上班、1/12 周日休息、1/13 调休休息、1/14 周二）

### 6.4 暂停期间工作日数计算（resume）

- `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkdayWithCalendar)`
- `paused_at` 是 timestamptz，转北京日期：用 `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })` 或等价方式取 `'YYYY-MM-DD'`。
- `now` 是 `Clock.now()`，同样转北京日期。
- 若 `shift = 0`（当天暂停当天恢复，或暂停期间无工作日），不顺延任何任务，`shifted_task_ids=[]`，`needs_manual_adjust=[]`。

**算例**：
- paused_at = 2025-01-06（周一）10:00 北京时间，now = 2025-01-09（周四）10:00 北京时间 → shift = countWorkdays('2025-01-06', '2025-01-09') = 3（1/6、1/7、1/8）
- paused_at = 2025-01-10（周五），now = 2025-01-13（周一）→ shift = countWorkdays('2025-01-10', '2025-01-13') = 1（1/10 周五；1/11、1/12 周末）
- paused_at = 2025-01-10（周五），now = 2025-01-10（周五，同一天）→ shift = 0

### 6.5 任务顺延规则（resume）

- 只处理本项目 `status in ('draft','todo','active','blocked')` 的任务。
- 对每个任务：
  - 若 `is_cross_month = true` → 不改，加入 `needs_manual_adjust`。
  - 若 `is_cross_month = false`：
    - 计算 `newStart = addWorkdays(start_date, shift, isWorkdayWithCalendar)`
    - 计算 `newDue = addWorkdays(due_date, shift, isWorkdayWithCalendar)`
    - 若 `newStart` 和 `newDue` 都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date=newStart`、`due_date=newDue`（`plan_days` 不变），写 `task_change_log`，加入 `shifted_task_ids`。
    - 否则 → 不改，加入 `needs_manual_adjust`。
- `shift = 0` 时：所有任务都不改，`shifted_task_ids=[]`，`needs_manual_adjust=[]`（因为 addWorkdays 返回原日期，仍在同月，但 shift=0 时按口径不产生顺延，直接跳过）。

**算例 1（同月顺延）**：
- 任务 T1：start_date='2025-01-06'，due_date='2025-01-20'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-06', 3) = '2025-01-09'
- newDue = addWorkdays('2025-01-20', 3) = '2025-01-23'
- 原 due_date 是 2025-01，newStart 和 newDue 都是 2025-01 → 同月 → 更新，加入 shifted_task_ids

**算例 2（跨月进入 needs_manual_adjust）**：
- 任务 T2：start_date='2025-01-28'，due_date='2025-01-31'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-28', 3) = '2025-01-31'
- newDue = addWorkdays('2025-01-31', 3) = '2025-02-05'
- newDue 是 2025-02，与原 due_date 的 2025-01 不同月 → 不改，加入 needs_manual_adjust

**算例 3（is_cross_month=true）**：
- 任务 T3：is_cross_month=true，status='active'
- 不管日期如何 → 不改，加入 needs_manual_adjust

**算例 4（已验收任务不处理）**：
- 任务 T4：status='accepted'
- 不在处理范围内，不加入 shifted_task_ids 也不加入 needs_manual_adjust

### 6.6 取消任务规则（cancel）

- 只处理本项目 `status not in ('accepted','closed','cancelled')` 的任务。
- 全部改为 `'cancelled'`，写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因）。
- 已验收任务（accepted/closed）保留不变。
- 已取消任务（cancelled）不在处理范围内（本来就不在 `not in` 列表里）。

**算例**：
- 项目有任务：T1 active、T2 pending、T3 accepted、T4 cancelled
- cancel 后：T1 → cancelled，T2 → cancelled，T3 保持 accepted，T4 保持 cancelled
- `cancelled_task_ids = [T1.id, T2.id]`

### 6.7 状态转换限制

- pause：仅 `active` 可暂停；`paused`、`completed`、`cancelled` → 422「只有进行中的项目可以暂停」。
- resume：仅 `paused` 可恢复；`active`、`completed`、`cancelled` → 422「只有已暂停的项目可以恢复」。
- cancel：`active` 或 `paused` 可取消；`completed`、`cancelled` → 422「项目已结束」。

### 6.8 事务与审计

- 三个接口的状态更新、状态日志、任务更新、任务变更日志、审计都在**同一个事务**内完成。
- 审计 action：
  - pause：`project.pause`，targetType='project'，targetId=String(projectId)，before={status:'active'}，after={status:'paused'}，reason=原因。
  - resume：`project.resume`，targetType='project'，targetId=String(projectId)，before={status:'paused'}，after={status:'active'}，reason=原因。
  - cancel：`project.cancel`，targetType='project'，targetId=String(projectId)，before={status:原状态}，after={status:'cancelled'}，reason=原因。
- `AuditService.write(entry, q)` 传入事务连接 `q`，确保审计与业务同事务。

### 6.9 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（PG 报 inconsistent types deduced）。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-status-b.spec.ts`

`describe('projects status b')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务、calendar_day 直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `period` 行（task 外键需要）
- 项目 P1：pm = eA，成员 eB（member），status='active'
- 项目 P2：pm = eA，status='paused'，paused_at 用 SQL 设为固定日期（见用例说明）
- 项目 P3：pm = eA，status='cancelled'
- 任务：P1 下插入任务用于 cancel 测试；P2 下插入任务用于 resume 测试

**Clock 的测试替换方式**：照 `test-app.ts` / 现有用例。若测试需要固定 now，在 `createTestApp` 时传入可控 Clock（如 `createTestApp({ databaseUrl: db.url, clock: new Clock(() => new Date('2025-01-09T02:00:00Z')) })`，具体以 `test-app.ts` 实际签名为准）。若 `test-app.ts` 不支持传 Clock，则用 SQL 直接设定 `paused_at` 为相对固定日期，使 `shift` 可预期。

**resume 测试的 paused_at 设定**：用 SQL 直接设定 `paused_at` 为固定日期。例如固定 now 为 2025-01-09（周四）北京时间，paused_at 设为 2025-01-06（周一）北京时间，则 shift=3（1/6、1/7、1/8）。SQL 写法：
```sql
UPDATE project SET paused_at = '2025-01-06T00:00:00+08:00' WHERE id = $1;
```
若 Clock 可控，则用 Clock 固定 now；若不可控，则用 SQL 设定 paused_at 为「当前北京时间往前推 3 个工作日」的日期，并在测试中动态计算期望值。

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `addWorkdays 跨周末顺延` | 无 | `addWorkdays('2025-01-10', 3)` === `'2025-01-15'` |
| 2 | `addWorkdays n=0 返回原日期` | 无 | `addWorkdays('2025-01-06', 0)` === `'2025-01-06'` |
| 3 | `addWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)` === `'2025-01-14'` |
| 4 | `countWorkdays 跨周末` | 无 | `countWorkdays('2025-01-10', '2025-01-14')` === 2 |
| 5 | `countWorkdays 起止相同为 0` | 无 | `countWorkdays('2025-01-06', '2025-01-06')` === 0 |
| 6 | `countWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)` === 2 |
| 7 | `pause 无 reason 返回 422` | eA 登录，P1 active | `res.statusCode === 422`，`res.json().code === 'RULE_REASON_REQUIRED'` |
| 8 | `pause 成功 status 变为 paused` | eA 登录，P1 active，POST `{reason:'客户项目暂停'}` | `res.statusCode === 200`，`res.json().status === 'paused'`，`res.json().paused_at` 非空；SQL 查 project_status_log 多 1 条 |
| 9 | `非 active 项目 pause 返回 422` | eA 登录，P2 paused，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 10 | `eB 普通成员 pause 返回 403` | eB 登录，P1 active，POST `{reason:'x'}` | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 11 | `resume 同月任务 due_date 顺延 3 个工作日` | eA 登录，P2 paused（paused_at 设为 3 个工作日前），P2 下有任务 T1（start_date 和 due_date 都在同月且顺延后仍同月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().shift_workdays === 3`，`res.json().shifted_task_ids` 含 T1.id；SQL 查 T1 的 due_date 为原 due_date 顺延 3 个工作日；task_change_log 多 1 条 |
| 12 | `resume 跨月任务进入 needs_manual_adjust 且日期不变` | eA 登录，P2 paused，P2 下有任务 T2（due_date 在月末，顺延后跨月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().needs_manual_adjust` 含 T2.id；SQL 查 T2 的 start_date、due_date 不变 |
| 13 | `cancel active 任务变 cancelled、accepted 任务不变` | eA 登录，P1 active，P1 下有任务 T3（active）、T4（accepted），POST `{reason:'项目终止'}` | `res.statusCode === 200`，`res.json().cancelled_task_ids` 含 T3.id 不含 T4.id；SQL 查 T3.status === 'cancelled'，T4.status === 'accepted' |
| 14 | `已 cancelled 项目再 cancel 返回 422` | eA 登录，P3 cancelled，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 11 和 12 用不同的任务（T1、T2），避免用例顺序相互影响。
- 用例 13 用 P1（active），用例 14 用 P3（cancelled），避免用例顺序相互影响。
- 纯函数用例（1–6）不依赖数据库，直接 import `project-workdays.ts` 测试。

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021、0005、0012。本任务不新建、不修改迁移。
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
14. **`apps/api/src/modules/projects/projects.module.ts`**：02A 已建，本任务不修改。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加三个路由：`POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel`，均无方法级权限装饰器。
2. `projects.service.ts` 追加 `pause`、`resume`、`cancel` 三个方法；每个方法先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）。
3. `projects.dto.ts` 追加 `ProjectStatusReasonSchema`：`reason` 为 string，去首尾空格后 2–500 字。
4. `project-workdays.ts` 存在，导出纯函数 `isWorkday`、`countWorkdays`、`addWorkdays`，不依赖 Nest 注入。
5. pause 接口：仅 active 可暂停，否则 422「只有进行中的项目可以暂停」；成功 `status='paused'`，`paused_at=clock.now()`，写 `project_status_log` 和审计 `project.pause`，事务内完成。
6. resume 接口：仅 paused 可恢复，否则 422「只有已暂停的项目可以恢复」；成功 `status='active'`，`paused_at=null`，写 `project_status_log` 和审计 `project.resume`，事务内完成。
7. resume 的日期顺延：`shift = countWorkdays(paused_at 北京日期（含）, now 北京日期（不含）, isWorkdayWithCalendar)`；`shift>0` 时对 `status in ('draft','todo','active','blocked')` 且 `is_cross_month=false` 且顺延后仍在原 due_date 同月的任务更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（type='system_adjust'，reason「项目恢复，按暂停 N 个工作日顺延」）；不满足条件的任务进 `needs_manual_adjust`。
8. cancel 接口：active 或 paused 可取消，否则 422「项目已结束」；成功 `status='cancelled'`，本项目 `status not in ('accepted','closed','cancelled')` 的任务全部改为 `'cancelled'`（写 `task_change_log`，reason「项目取消：」+原因），已验收任务保留；写 `project_status_log` 和审计 `project.cancel`，事务内完成。
9. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID`、`RULE_REASON_REQUIRED` 六个，没有发明新错误码。
10. `docs/api/paths/projects.yaml` 追加 pause、resume、cancel 三个路径的完整契约。
11. `apps/api/test/projects-status-b.spec.ts` 存在，第 7 节列出的 14 个用例全部通过。
12. 没有修改第 8 节列出的任何不准动的文件。
13. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，02A/02B/02C 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 3 的期望值算错：2025-01-10 周五起顺延 3 个工作日，01-11 周六为 adjust_work（算工作日，第 1 个），01-12 周日休，01-13 为 rest（不算），01-14 周二（第 2 个），01-15 周三（第 3 个）→ 期望 '2025-01-15'。
2. 用例 11/12 优先用可控 Clock（看 test-app.ts 是否支持覆盖 Clock provider）；不支持时用 SQL 把 paused_at 设为「测试运行时的北京日期往前推 3 个工作日」，期望值在测试里用同一个纯函数 countWorkdays/addWorkdays 计算，任务日期也要相对今天构造（T1 选一个顺延后仍在当月的日期区间；若今天离月末太近导致无法构造，就选下个月月初的日期作为 T1 的起止）。
