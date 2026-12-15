# PRJ-04A 第 0 轮 product 原始回复（2026-12-15 15:35:39 北京时间）

# PRJ-04A 任务挂项目校验（tasks 模块）开发规格

## 1 目标与范围

本任务只做一件事：在 tasks 模块的创建和更新任务流程中，增加「任务挂项目」的业务校验。

**触发条件**：`POST /tasks` 与 `PATCH /tasks/:id` 中 `project_id` 为数字时。

**PATCH 的校验时机**：
- `project_id` 发生变化（包括从 null 变成数字、从数字变成另一个数字）→ 完整校验。
- 任务原本已挂项目（`existing.project_id` 非空）且本次修改其他字段（`project_id` 未传或传的值与原来相同）→ 校验项目状态（只做第 2 步的 paused 检查）。
- 任务原本没挂项目且本次 `project_id` 未传 → 不校验。

**不在本任务内**：projects 模块的任何改动；前端页面；DTO 改动；controller 改动。

**权限口径（不得改）**：
- 原有的数据范围校验（`assertCanSetOwner`）、类别权限校验（`assertRoleCanCreateCategory`）仍然执行。
- 项目校验放在原有校验**之后**。
- 错误码只用 `packages/shared/src/errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`RULE_TASK_STATE_INVALID` 422。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/tasks/crud/tasks-crud.service.ts` | 修改 | 在 `create` 和 `update` 中插入项目校验调用；新增私有方法 `assertProjectLinkValid` |
| `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts` | 修改 | 新增项目校验相关的查询方法 |
| `apps/api/test/tasks-project-link.spec.ts` | 新建 | 集成测试，`describe('task project link')` |

**明确不准动的文件**：
- `apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`（CreateTaskDto/UpdateTaskDto 已有 `project_id: number|null|undefined`，不改）
- `apps/api/src/modules/tasks/crud/tasks-crud.controller.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.module.ts`
- `apps/api/src/modules/projects/` 下所有文件
- `apps/api/migrations/` 下所有文件
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/tasks-crud.spec.ts`（已有测试，不得修改）

## 3 现有代码原文摘录

### 3.1 task 表结构（迁移 0005，原文）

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

### 3.2 project 表结构（迁移 0021，原文）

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

### 3.3 TasksCrudService.create 现有签名与流程（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
  const scopeCtx = await this.resolveScopeFromContext(actor.id);
  this.assertCanSetOwner(scopeCtx, dto.owner_id);

  await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

  const workType = await this.repository.findWorkType(
    this.db,
    dto.work_type_code,
  );
  if (!workType) {
    throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
  }

  const periodId = await this.repository.findPeriodIdByMonth(
    this.db,
    dto.start_date.slice(0, 7),
  );
  if (!periodId) {
    throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
  }

  const dodSnapshot = await this.resolveDodSnapshot(
    this.db,
    dto.category,
    dto.work_type_code,
    dto.dod,
  );

  const workTypeSnapshot: WorkTypeTaskRecord = {
    code: workType.code,
    category: workType.category,
    name: workType.name,
    fixed_points: workType.fixed_points,
    default_days: workType.default_days,
    accept_mode: workType.accept_mode,
  };

  let monthAllocs: TaskMonthAllocInput[] = [];
  if (dto.is_cross_month) {
    // ... 跨月校验与预分计算
  }

  const input: TaskCreateInput = {
    task_no: '',
    title: dto.title,
    owner_id: dto.owner_id,
    project_id: dto.project_id ?? null,
    category: dto.category,
    work_type_code: dto.work_type_code,
    work_type_snapshot: workTypeSnapshot,
    fixed_points: workType.fixed_points,
    priority: dto.priority,
    status: 'draft',
    start_date: dto.start_date,
    due_date: dto.due_date,
    plan_days: dto.plan_days,
    progress: 0,
    dod_snapshot: dodSnapshot,
    is_cross_month: dto.is_cross_month,
    is_sampled: false,
    source_type: null,
    source_id: null,
    created_by: actor.id,
    period_id: periodId,
  };

  return this.insertWithRetry(input, monthAllocs, actor);
}
```

### 3.4 TasksCrudService.update 现有签名与流程（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
async update(
  id: number,
  dto: UpdateTaskDto,
  actor: Actor,
): Promise<TaskDetail> {
  return this.db.tx(async (q) => {
    const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
    const existing = await this.repository.findTaskByIdVisibleForUpdate(
      q,
      id,
      scopeCtx,
    );
    if (!existing) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    if (dto.owner_id !== undefined) {
      throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
    }

    this.assertLockedFields(existing, dto);

    const newStartDate = dto.start_date ?? existing.start_date;
    const newDueDate = dto.due_date ?? existing.due_date;
    if (newStartDate > newDueDate) {
      throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
    }

    let periodId = existing.period_id;
    if (dto.start_date !== undefined) {
      const found = await this.repository.findPeriodIdByMonth(
        q,
        dto.start_date.slice(0, 7),
      );
      if (!found) {
        throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
      }
      periodId = found;
    }

    // ... 跨月校验、dod 解析、updates 组装

    const updated = await this.repository.updateTask(
      q,
      id,
      updates,
      this.clock.now(),
    );

    // ... month_allocs 处理、审计、返回
  });
}
```

### 3.5 TasksCrudService 现有 import 列表（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';
```

### 3.6 TasksCrudRepository 现有 import 列表与类签名（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`

```typescript
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../../rbac/scope';

// ... 接口定义 ...

@Injectable()
export class TasksCrudRepository {
  async findWorkType(
    q: Queryable,
    workTypeCode: string,
  ): Promise<WorkTypeTaskRecord | null> {
    // ...
  }

  async findDefaultDodTemplate(
    q: Queryable,
    workTypeCode: string,
  ): Promise<DodTemplateRecord | null> {
    // ...
  }

  async findPeriodIdByMonth(q: Queryable, month: string): Promise<number | null> {
    // ...
  }

  async nextTaskNo(q: Queryable, category: string): Promise<number> {
    // ...
  }

  async createTask(q: Queryable, input: TaskCreateInput): Promise<TaskRecord> {
    // ...
  }

  async findTaskByIdVisible(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    // ...
  }

  async findTaskByIdVisibleForUpdate(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    // ...
  }

  async updateTask(
    q: Queryable,
    id: number,
    updates: TaskUpdateInput,
    now: Date,
  ): Promise<TaskRecord> {
    // ...
  }

  async listMonthAllocs(
    q: Queryable,
    taskId: number,
  ): Promise<TaskMonthAllocRecord[]> {
    // ...
  }

  async deleteMonthAllocs(q: Queryable, taskId: number): Promise<void> {
    // ...
  }

  async insertMonthAllocs(
    q: Queryable,
    taskId: number,
    allocs: TaskMonthAllocInput[],
  ): Promise<void> {
    // ...
  }

  async listDirectGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
    // ...
  }

  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
    // ...
  }

  async findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]> {
    // ...
  }

  async findOwnerOptionsSelf(
    q: Queryable,
    userId: number,
  ): Promise<OwnerOptionRow[]> {
    // ...
  }

  async findOwnerOptionsByIds(
    q: Queryable,
    userIds: number[],
  ): Promise<OwnerOptionRow[]> {
    // ...
  }

  async findActiveOwnerOptions(q: Queryable): Promise<OwnerOptionRow[]> {
    // ...
  }
}
```

### 3.7 PermissionService.getCurrentUserContext 签名（原文）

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
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |

### 3.10 测试写法参考（原文）

出处：`apps/api/test/tasks-crud.spec.ts`

```typescript
import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { Test } from '@nestjs/testing';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TasksCrudModule } from '../src/modules/tasks/crud/tasks-crud.module';
import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';

interface TestUser {
  id: number;
  username: string;
}

// ... 环境变量快照、beforeAll/afterAll/beforeEach ...

function cookieFor(user: TestUser): string {
  const token = fastify.jwt.sign({
    sub: user.id,
    username: user.username,
    tv: 1,
  });
  return `rdw_session=${token}`;
}

function authHeaders(user: TestUser): Record<string, string> {
  return {
    cookie: cookieFor(user),
    'content-type': 'application/json',
    'x-requested-with': 'rdw',
  };
}

async function ensurePermission(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function ensureRole(
  pool: TestDatabase['pool'],
  code: string,
  dataScope = 'all',
): Promise<void> {
  await pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $1, $2)
     ON CONFLICT (code) DO NOTHING`,
    [code, dataScope],
  );
}

async function grantRolePermission(
  pool: TestDatabase['pool'],
  roleCode: string,
  permissionCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT r.id, p.id
       FROM role r
       JOIN permission p ON p.code = $2
      WHERE r.code = $1
     ON CONFLICT DO NOTHING`,
    [roleCode, permissionCode],
  );
}

async function insertUser(
  pool: TestDatabase['pool'],
  username: string,
): Promise<TestUser> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $1, $2, 1)
     RETURNING id`,
    [username, 'unused-hash'],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

async function assignRole(
  pool: TestDatabase['pool'],
  userId: number,
  roleCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
}

async function insertPeriod(
  pool: TestDatabase['pool'],
  month: string,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'active')
     RETURNING id`,
    [month],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试期间失败');
  }
  return row.id;
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  code: string,
  options: {
    category?: string;
    fixed_points?: number;
    default_days?: number;
    accept_mode?: 'full' | 'sample';
  } = {},
): Promise<WorkTypeRow> {
  // ...
}

function taskPayload(overrides: Partial<TaskPayload> = {}): TaskPayload {
  return {
    title: `任务-${randomBytes(4).toString('hex')}`,
    category: 'A',
    work_type_code: 'WT_TEST',
    priority: 'P1',
    owner_id: 0,
    start_date: '2099-01-01',
    due_date: '2099-01-10',
    plan_days: 5,
    dod: [{ name: '交付', criteria: '测试通过', evidence: '测试报告' }],
    ...overrides,
  };
}

async function postTask(
  user: TestUser,
  payload: TaskPayload,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'POST',
    url: '/api/tasks',
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

async function patchTask(
  user: TestUser,
  id: number,
  payload: Record<string, unknown>,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'PATCH',
    url: `/api/tasks/${id}`,
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}
```

## 4 接口定义

### 4.1 POST /tasks（新增项目校验）

- **路径**：`/api/tasks`
- **方法**：POST
- **权限装饰器**：controller 已有，本任务不改
- **请求体**：`CreateTaskDto` 已有 `project_id: number|null|undefined`，本任务不改 DTO
- **响应 201**：与现有行为一致，`project_id` 正确写入

**新增校验（在原有校验之后，`project_id` 为数字时）**：

按顺序检查，命中即返回错误：

| 顺序 | 检查项 | 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|---|---|
| 1 | 项目不存在或已软删 | `VALIDATION_FAILED` | 400 | 所属项目不存在 |
| 2 | 项目 `status <> 'active'` | `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中，不能新增或修改项目任务 |
| 3 | 任务 `category <> 'A'` | `VALIDATION_FAILED` | 400 | 只有 A 类任务可以归属项目 |
| 4 | 负责人 `owner_id` 不是项目成员（member 或 pm） | `VALIDATION_FAILED` | 400 | 负责人必须是项目成员 |
| 5 | 操作人既不是负责人本人，也不能管理该项目 | `PERM_FORBIDDEN` | 403 | 没有权限给这个项目建任务 |
| 6 | 项目未取消任务数 >= 50 | `RULE_TASK_STATE_INVALID` | 422 | 项目任务已达 50 个上限 |

**请求示例（成功）**：

```json
{
  "title": "实现登录接口",
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "priority": "P1",
  "owner_id": 11,
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "dod": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "project_id": 1
}
```

**响应 201**：

```json
{
  "id": 100,
  "task_no": "A-1",
  "title": "实现登录接口",
  "owner_id": 11,
  "project_id": 1,
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "work_type_snapshot": {
    "code": "WT_LOGIN",
    "category": "A",
    "name": "WT_LOGIN",
    "fixed_points": 10,
    "default_days": 10,
    "accept_mode": "full"
  },
  "fixed_points": 10,
  "priority": "P1",
  "status": "draft",
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "progress": 0,
  "dod_snapshot": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "is_cross_month": false,
  "is_sampled": false,
  "source_type": null,
  "source_id": null,
  "created_by": 10,
  "period_id": 1,
  "created_at": "2099-01-01T00:00:00.000Z",
  "updated_at": "2099-01-01T00:00:00.000Z",
  "month_allocs": []
}
```

**错误响应示例**：

```json
{
  "code": "VALIDATION_FAILED",
  "message": "所属项目不存在"
}
```

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目不是进行中，不能新增或修改项目任务"
}
```

```json
{
  "code": "VALIDATION_FAILED",
  "message": "只有 A 类任务可以归属项目"
}
```

```json
{
  "code": "VALIDATION_FAILED",
  "message": "负责人必须是项目成员"
}
```

```json
{
  "code": "PERM_FORBIDDEN",
  "message": "没有权限给这个项目建任务"
}
```

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目任务已达 50 个上限"
}
```

### 4.2 PATCH /tasks/:id（新增项目校验）

- **路径**：`/api/tasks/:id`
- **方法**：PATCH
- **权限装饰器**：controller 已有，本任务不改
- **请求体**：`UpdateTaskDto` 已有 `project_id: number|null|undefined`，本任务不改 DTO
- **响应 200**：与现有行为一致

**校验时机**：

1. `dto.project_id` 为数字且与 `existing.project_id` 不同 → 完整校验（同 POST 的 6 步）。
2. `existing.project_id` 非空且 `dto.project_id` 未传或传的值与原来相同 → 只校验项目状态：
   - 项目不存在或已软删 → `VALIDATION_FAILED` 400「所属项目不存在」
   - 项目 `status = 'paused'` → `RULE_TASK_STATE_INVALID` 422「项目已暂停，项目任务只读」
   - 项目 `status` 为 `completed` 或 `cancelled` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
   - 项目 `status = 'active'` → 通过，继续原有流程
3. `existing.project_id` 为空且 `dto.project_id` 未传 → 不校验。

**PATCH 请求示例（任务挂在 paused 项目后改标题）**：

```json
{
  "title": "新标题"
}
```

**响应 422**：

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目已暂停，项目任务只读"
}
```

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 给自己建任务挂项目 | 给成员建任务挂项目 | 给非成员建任务挂项目 | 改挂到项目 | 任务挂在 paused 项目后改其他字段 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 task 权限 | related | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） |
| 工程师 eA（项目 PM） | task.create | self | 201（owner=自己，是 PM） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201（owner=自己，是 PM） | 422「项目已暂停，项目任务只读」 |
| 工程师 eB（项目 member） | task.create | self | 201（owner=自己，是 member） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201（owner=自己，是 member） | 422「项目已暂停，项目任务只读」 |
| 工程师 eC（项目 observer） | task.create | self | 400「负责人必须是项目成员」（observer 不算） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 400「负责人必须是项目成员」 | 422「项目已暂停，项目任务只读」 |
| 工程师 eD（非成员） | task.create | self | 400「负责人必须是项目成员」 | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 400「负责人必须是项目成员」 | 422「项目已暂停，项目任务只读」 |
| 组长 | task.create | group | 201（owner=自己，是 member） | 201（owner=组内成员，是 member，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| 经理 | task.create + project.edit | team | 201 | 201（owner=成员，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| BOSS | `*` | all | 201 | 201（owner=成员，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| 本项目 PM（产品经理） | task.create + project.edit | self | 201（owner=自己，是 PM） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201 | 422「项目已暂停，项目任务只读」 |

**说明**：
- 「操作人可管理项目」= 有效权限含 `project.edit` 或 `'*'`，或操作人是该项目 `pm_id`。
- 数据范围校验（`assertCanSetOwner`）在项目校验之前执行，所以「给非成员建任务」在数据范围 self 时先被 403 拦截。
- 组长给组内成员建任务时，如果该成员是项目 member，且组长有 `project.edit` 权限（或组长就是 PM），则通过；否则 403「没有权限给这个项目建任务」。

## 6 业务规则与边界情况

### 6.1 项目校验触发条件

**POST**：
- `dto.project_id` 为数字 → 校验。
- `dto.project_id` 为 `null` 或 `undefined` → 不校验，保持现有行为。

**PATCH**：
- `dto.project_id` 为数字且 `dto.project_id !== existing.project_id` → 完整校验（6 步）。
- `existing.project_id` 非空且 `dto.project_id` 为 `undefined` 或 `dto.project_id === existing.project_id` → 只校验项目状态（paused 检查）。
- `existing.project_id` 为空且 `dto.project_id` 为 `undefined` → 不校验。
- `dto.project_id` 为 `null` 且 `existing.project_id` 非空 → 这是「取消挂项目」，不校验（允许解除挂载）。

**算例**：
- 任务 A 无项目，PATCH `{ title: 'x' }` → 不校验。
- 任务 A 无项目，PATCH `{ project_id: 1 }` → 完整校验。
- 任务 A 挂项目 1，PATCH `{ title: 'x' }` → 只校验项目状态。
- 任务 A 挂项目 1，PATCH `{ project_id: 1, title: 'x' }` → 只校验项目状态。
- 任务 A 挂项目 1，PATCH `{ project_id: 2 }` → 完整校验。
- 任务 A 挂项目 1，PATCH `{ project_id: null }` → 不校验，允许解除挂载。

### 6.2 校验顺序（完整校验）

按以下顺序检查，命中即返回错误：

1. 项目不存在或已软删（`deleted_at` 非空）→ `VALIDATION_FAILED` 400「所属项目不存在」
2. 项目 `status <> 'active'` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
3. 任务 `category <> 'A'` → `VALIDATION_FAILED` 400「只有 A 类任务可以归属项目」
4. 负责人 `owner_id` 不是项目成员（`project_member` 中 `member_role='member'`，或 `project.pm_id`）→ `VALIDATION_FAILED` 400「负责人必须是项目成员」
5. 操作人既不是负责人本人，也不能管理该项目（有效权限含 `project.edit` 或 `'*'`，或是该项目 `pm_id`）→ `PERM_FORBIDDEN` 403「没有权限给这个项目建任务」
6. 项目 `status <> 'cancelled'` 的任务数 >= 50 → `RULE_TASK_STATE_INVALID` 422「项目任务已达 50 个上限」

**算例 1**：PM（id=10）给成员（id=11）建 A 类任务挂项目 1（active，PM=10，成员 11 是 member，任务数 0）
- 步骤 1：项目存在 → 通过
- 步骤 2：status=active → 通过
- 步骤 3：category=A → 通过
- 步骤 4：owner=11 是 member → 通过
- 步骤 5：操作人=10 是 PM → 通过
- 步骤 6：任务数 0 < 50 → 通过
- 结果：201

**算例 2**：普通成员（id=11）给别的成员（id=12）建 A 类任务挂项目 1（active，PM=10，成员 11、12 都是 member，操作人 11 无 project.edit）
- 步骤 1-4：通过
- 步骤 5：操作人 11 不是负责人 12，也不是 PM，无 project.edit → 403「没有权限给这个项目建任务」
- 结果：403

**算例 3**：普通成员（id=11）给自己建 A 类任务挂项目 1（active，PM=10，成员 11 是 member）
- 步骤 1-4：通过
- 步骤 5：操作人 11 是负责人本人 → 通过
- 步骤 6：通过
- 结果：201

**算例 4**：PM（id=10）给 observer（id=13）建 A 类任务挂项目 1
- 步骤 1-3：通过
- 步骤 4：owner=13 是 observer，不是 member，也不是 PM → 400「负责人必须是项目成员」
- 结果：400

**算例 5**：PM（id=10）给成员（id=11）建 B 类任务挂项目 1
- 步骤 1-2：通过
- 步骤 3：category=B → 400「只有 A 类任务可以归属项目」
- 结果：400

**算例 6**：项目 1 已有 50 个未取消任务，PM 再建一个
- 步骤 1-5：通过
- 步骤 6：任务数 50 >= 50 → 422「项目任务已达 50 个上限」
- 结果：422

### 6.3 PATCH 时项目状态校验（任务已挂项目）

任务原本已挂项目（`existing.project_id` 非空），本次修改其他字段时：

1. 项目不存在或已软删 → `VALIDATION_FAILED` 400「所属项目不存在」
2. 项目 `status = 'paused'` → `RULE_TASK_STATE_INVALID` 422「项目已暂停，项目任务只读」
3. 项目 `status = 'completed'` 或 `'cancelled'` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
4. 项目 `status = 'active'` → 通过

**算例**：
- 任务挂项目 1（paused），PATCH `{ title: 'x' }` → 422「项目已暂停，项目任务只读」
- 任务挂项目 1（active），PATCH `{ title: 'x' }` → 200
- 任务挂项目 1（completed），PATCH `{ title: 'x' }` → 422「项目不是进行中，不能新增或修改项目任务」
- 任务挂项目 1（cancelled），PATCH `{ title: 'x' }` → 422「项目不是进行中，不能新增或修改项目任务」
- 任务挂项目 1（已软删），PATCH `{ title: 'x' }` → 400「所属项目不存在」

### 6.4 项目成员判定

负责人是项目成员 = 满足任一：
- `project.pm_id = owner_id`
- `project_member` 中存在 `(project_id, owner_id)` 且 `member_role = 'member'`

**observer 不算成员**。

**算例**：
- owner 是 PM → 是成员
- owner 是 member → 是成员
- owner 是 observer → 不是成员
- owner 不在 project_member 中 → 不是成员

### 6.5 操作人权限判定

操作人可以给项目建任务 = 满足任一：
- 操作人 = 负责人本人
- 操作人有效权限含 `project.edit`
- 操作人有效权限含 `'*'`
- 操作人 = `project.pm_id`

**算例**：
- PM 给成员建 → 通过（是 PM）
- 成员给自己建 → 通过（是负责人本人）
- 成员给别的成员建（无 project.edit）→ 403
- 经理（有 project.edit）给成员建 → 通过
- BOSS（有 `'*'`）给成员建 → 通过

### 6.6 50 个上限

- 统计 `task.project_id = 该项目` 且 `task.status <> 'cancelled'` 的任务数。
- 任务数 >= 50 → 422「项目任务已达 50 个上限」。
- 任务数 < 50 → 通过。

**算例**：
- 项目有 49 个未取消任务 → 通过
- 项目有 50 个未取消任务 → 422
- 项目有 49 个未取消任务 + 1 个 cancelled 任务 → 通过（cancelled 不算）

### 6.7 事务

- POST：项目校验在 `insertWithRetry` 的 `db.tx` 事务内执行。
- PATCH：项目校验在 `update` 的 `db.tx` 事务内执行。
- 所有项目校验的 SQL 查询使用事务内的 `q`（Queryable），保证同一事务。

### 6.8 原有校验顺序

项目校验放在以下原有校验**之后**：
- `assertCanSetOwner`（数据范围）
- `assertRoleCanCreateCategory`（类别权限）
- `findWorkType`（工作类型存在）
- `findPeriodIdByMonth`（周期存在）
- `resolveDodSnapshot`（DoD）
- 跨月校验

**算例**：
- 工程师（self）给非自己建任务挂项目 → 先被 `assertCanSetOwner` 403 拦截，不会走到项目校验。
- 工程师建 B 类任务（无权限）→ 先被 `assertRoleCanCreateCategory` 403 拦截。
- 工程师建 A 类任务挂不存在的项目 → 走到项目校验，400「所属项目不存在」。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/tasks-project-link.spec.ts`

`describe('task project link')`，照 `tasks-crud.spec.ts` 建库建角色登录；项目与成员直接 SQL 插入。

### 7.1 测试角色与用户

- `pm`：权限 `task.create`、`project.edit`，数据范围 `self`，是项目 P1 的 PM
- `member`：权限 `task.create`，数据范围 `self`，是项目 P1 的 member
- `observer`：权限 `task.create`，数据范围 `self`，是项目 P1 的 observer
- `other_member`：权限 `task.create`，数据范围 `self`，是项目 P1 的 member（用于「普通成员给别的成员建」用例）
- `non_member`：权限 `task.create`，数据范围 `self`，不是项目 P1 的成员

### 7.2 前置数据（beforeEach 中 SQL 插入）

- 项目 P1：`pm_id = pm.id`，`status = 'active'`，`created_by = pm.id`
- 项目 P2：`pm_id = pm.id`，`status = 'paused'`，`created_by = pm.id`
- 项目 P3：`pm_id = pm.id`，`status = 'active'`，`deleted_at = now()`，`created_by = pm.id`（软删）
- 项目 P4：`pm_id = pm.id`，`status = 'active'`，`created_by = pm.id`（用于 50 上限）
- `project_member`：P1 下 member（member_role='member'）、observer（member_role='observer'）、other_member（member_role='member'）
- `period`：`2099-01`
- `work_type`：`WT_PROJECT_LINK`，category='A'，fixed_points=10，default_days=10，accept_mode='full'

### 7.3 用例清单

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `PM 给成员建 A 类任务挂项目 → 201 且 project_id 正确` | pm 登录，P1 active，member 是 member | `res.statusCode === 201`，`res.json().project_id === P1.id` |
| 2 | `项目不存在 → 400` | pm 登录，project_id=99999 | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '所属项目不存在'` |
| 3 | `paused 项目 → 422` | pm 登录，P2 paused | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 4 | `B 类任务挂项目 → 400` | pm 登录，P1 active，category='B' | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '只有 A 类任务可以归属项目'` |
| 5 | `负责人不是成员 → 400` | pm 登录，P1 active，owner=non_member | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '负责人必须是项目成员'` |
| 6 | `observer 当负责人 → 400` | pm 登录，P1 active，owner=observer | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '负责人必须是项目成员'` |
| 7 | `普通成员给自己建 → 201` | member 登录，P1 active，owner=member | `res.statusCode === 201`，`res.json().project_id === P1.id` |
| 8 | `普通成员给别的成员建（无 project.edit）→ 403` | member 登录，P1 active，owner=other_member | `res.statusCode === 403`（若数据范围先拦为 403 也可，断言 403） |
| 9 | `50 上限（SQL 先插 50 个任务）→ 422` | pm 登录，P4 active，先插 50 个未取消任务 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'`，`message === '项目任务已达 50 个上限'` |
| 10 | `任务挂在 paused 项目后 PATCH 标题 → 422` | pm 登录，先建任务挂 P2（paused），再 PATCH 标题 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'`，`message === '项目已暂停，项目任务只读'` |
| 11 | `project_id=null 建任务行为与原来一致 → 201` | pm 登录，project_id=null | `res.statusCode === 201`，`res.json().project_id === null` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 9 的 50 个任务直接 SQL 插入，`task_no` 用 `'T-50-' || i` 生成，`status` 用 `'draft'`（不是 cancelled）。
- 用例 10 需要先通过 POST 建任务挂 P2（paused），但 POST 时 paused 项目会被拦。所以用例 10 的前置数据改为：先 SQL 插入一个任务挂 P2（paused），再 PATCH 标题。或者：先建任务挂 P1（active），再 SQL 把 P1 改成 paused，再 PATCH 标题。推荐后者，因为更简单。

## 8 明确不准动的地方

1. **`apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`**：不修改。`CreateTaskDto`/`UpdateTaskDto` 已有 `project_id: number|null|undefined`。
2. **`apps/api/src/modules/tasks/crud/tasks-crud.controller.ts`**：不修改。
3. **`apps/api/src/modules/tasks/crud/tasks-crud.module.ts`**：不修改。
4. **`apps/api/src/modules/projects/` 下所有文件**：不修改。项目表直接用 SQL 查。
5. **`apps/api/migrations/` 下所有文件**：不新建、不修改迁移。
6. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
7. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
8. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
9. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
10. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
11. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
12. **`apps/api/test/helpers/` 下所有文件**：不修改。
13. **`apps/api/test/tasks-crud.spec.ts`**：不得删除、不得修改已有用例。
14. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts` 中已有的方法**：不修改已有方法的签名和行为，只新增方法。

## 9 DoD（验收标准）

1. `tasks-crud.service.ts` 中 `create` 方法在原有校验之后、`insertWithRetry` 之前调用了项目校验（当 `dto.project_id` 为数字时）。
2. `tasks-crud.service.ts` 中 `update` 方法在 `db.tx` 事务内、`findTaskByIdVisibleForUpdate` 之后调用了项目校验（按 6.1 的触发条件）。
3. `tasks-crud.service.ts` 中新增私有方法 `assertProjectLinkValid`，签名完整，逻辑按 6.2 的 6 步顺序执行。
4. `tasks-crud.repository.ts` 中新增查询方法，用于查项目状态、项目成员、项目任务数，方法签名完整。
5. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`RULE_TASK_STATE_INVALID` 三个，没有发明新错误码。
6. 中文文案与第 4 节表格完全一致：`所属项目不存在`、`项目不是进行中，不能新增或修改项目任务`、`项目已暂停，项目任务只读`、`只有 A 类任务可以归属项目`、`负责人必须是项目成员`、`没有权限给这个项目建任务`、`项目任务已达 50 个上限`。
7. `apps/api/test/tasks-project-link.spec.ts` 存在，第 7.3 节列出的 11 个用例全部通过。
8. 已有测试 `tasks-crud.spec.ts` 全部通过，行为未改变。
9. 没有修改第 8 节列出的任何不准动的文件。
10. `project_id` 为 `null` 或未传时，行为与原来完全一致（用例 11 验证）。