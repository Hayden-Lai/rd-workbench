# PRJ-02C 项目成员管理、下拉选项与项目任务列表接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A 已建好的 `apps/api/src/modules/projects` 模块上**追加** 5 个接口：

1. `GET /projects/member-options`：返回可加入项目的用户下拉选项。
2. `GET /projects/options`：返回当前用户可挂任务的项目下拉选项。
3. `POST /projects/:id/members`：给项目添加成员。
4. `DELETE /projects/:id/members/:userId`：移除项目成员。
5. `GET /projects/:id/tasks`：返回项目任务列表。

**不在本任务内**：项目的创建、修改、删除、状态流转接口；前端页面。

**权限口径（不得改）**：
- 控制器级 `@RequirePerm('project.view')` 保持不变。
- 写操作（加成员、删成员）复用 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 403 `PERM_FORBIDDEN`。
- 读操作（任务列表）复用 `getAccess`：`visible` 即可，不要求 `can_manage`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422。

**路由顺序（重要）**：`GET /projects/member-options` 和 `GET /projects/options` 必须声明在 `GET /projects/:id` 之前，否则 Nest 会把 `member-options`、`options` 当成 `:id` 匹配。如果 `:id` 参数校验为数字（`z.coerce.number().int().positive()`），非数字不会匹配到它们，但为了稳妥仍要求声明顺序在前。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 5 个路由；`member-options`、`options` 声明在 `:id` 之前 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 5 个方法：`listMemberOptions`、`listProjectOptions`、`addMember`、`removeMember`、`listProjectTasks` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加 5 个查询方法：`listActiveUsersWithProjectView`、`listProjectOptions`、`insertMember`、`deleteMember`、`listProjectTasks` |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `AddProjectMemberBodySchema`、`ProjectMemberPathParamsSchema` |
| `docs/api/paths/projects.yaml` | 修改 | 追加 5 个路径的 OpenAPI 契约 |
| `apps/api/test/projects-members.spec.ts` | 新建 | 集成测试，`describe('projects members')` |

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

### 3.5 AuditService.write 签名与 AuditEntry 字段（原文）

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

### 3.6 Clock（原文）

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
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.11 测试写法参考（原文）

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

### 3.12 02A 已建 service 的 getAccess 方法（口径，写手以仓库实际文件为准）

出处：`apps/api/src/modules/projects/projects.service.ts`（02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<ProjectAccessResult> {
  // 内部实现：查项目 + 成员 + 数据范围，调用 resolveProjectAccess
  // 不可见时抛 NOT_FOUND「项目不存在」
}
```

`ProjectAccessResult` 结构（02A 已建，`project-access.ts`）：

```typescript
interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}
```

## 4 接口定义

### 4.1 GET /projects/member-options

- **路径**：`/api/projects/member-options`（控制器写 `@Get('member-options')`，声明在 `@Get(':id')` 之前）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：无
- **响应 200**：

```json
{
  "items": [
    { "id": 10, "display_name": "张三" },
    { "id": 11, "display_name": "李四" }
  ]
}
```

- **排序**：`display_name` 升序。
- **业务规则**：
  - 只返回 `app_user.status = 'active'` 的用户。
  - 逐个调用 `PermissionService.getCurrentUserContext(userId)`，保留 `permissions` 含 `project.view` 或 `'*'` 的用户。
  - 用户量 <100，逐个过滤可接受。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 GET /projects/options

- **路径**：`/api/projects/options`（控制器写 `@Get('options')`，声明在 `@Get(':id')` 之前）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：无
- **响应 200**：

```json
{
  "items": [
    { "id": 1, "code": "PRJ-001", "name": "研发工作台" },
    { "id": 2, "code": "PRJ-002", "name": "网关项目" }
  ]
}
```

- **排序**：`code` 升序。
- **业务规则**：当前用户可以挂任务的项目 = 同时满足：
  1. `deleted_at IS NULL`
  2. `status = 'active'`
  3. 满足以下任一：
     - 全局管理：当前用户有效权限含 `project.edit` 或 `'*'`
     - `project.pm_id = 当前用户`
     - 当前用户在 `project_member` 中且 `member_role = 'member'`（observer 不算）
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.3 POST /projects/:id/members

- **路径**：`/api/projects/:id/members`
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "user_id": 11,
  "member_role": "member"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `user_id` | number | 是 | 正整数 |
| `member_role` | string | 否 | `'member'` 或 `'observer'`，默认 `'member'` |

- **响应 201**：

```json
{
  "project_id": 1,
  "user_id": 11,
  "display_name": "李四",
  "member_role": "member",
  "joined_at": "2025-01-01T00:00:00.000Z"
}
```

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 为 `completed` 或 `cancelled` → 422 `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
  3. 目标用户不存在、`status <> 'active'`、或有效权限不含 `project.view`/`'*'` → 400 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
  4. 目标用户已是该项目成员（`project_member` 存在记录）→ 409 `CONFLICT_DUPLICATE`「已经是项目成员」。
  5. 全部通过 → 插入 `project_member`，`joined_at = Clock.now()`，返回 201 详情。
- **审计**：`AuditService.write({ actorId: 当前用户, action: 'project.member_add', targetType: 'project_member', targetId: String(projectId), after: { project_id, user_id, member_role } })`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `user_id` 不是正整数、`member_role` 不在枚举内 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | 目标用户不存在、非 active、或无 project.view |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `CONFLICT_DUPLICATE` | 409 | 已经是项目成员 | 目标用户已是该项目成员 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 | 项目 status 为 completed 或 cancelled |

### 4.4 DELETE /projects/:id/members/:userId

- **路径**：`/api/projects/:id/members/:userId`
- **方法**：DELETE
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id` 和 `userId`，均为正整数，Zod `z.coerce.number().int().positive()`
- **响应 204**：无响应体。
- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 目标成员是该项目 PM（`project.pm_id = :userId`）→ 422 `RULE_TASK_STATE_INVALID`「请先转交 PM」。
  3. 目标成员不在 `project_member` 中 → 404 `NOT_FOUND`「成员不存在」。
  4. 目标成员在本项目有 `status NOT IN ('cancelled','accepted','closed')` 的任务 → 422 `RULE_TASK_STATE_INVALID`「该成员还有未完成的项目任务」。
  5. 全部通过 → 删除 `project_member` 记录，返回 204。
- **审计**：`AuditService.write({ actorId: 当前用户, action: 'project.member_remove', targetType: 'project_member', targetId: String(projectId), before: { project_id, user_id: 被删成员 } })`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 或 `userId` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `NOT_FOUND` | 404 | 成员不存在 | 目标成员不在该项目成员表中 |
| `RULE_TASK_STATE_INVALID` | 422 | 请先转交 PM | 目标成员是该项目 PM |
| `RULE_TASK_STATE_INVALID` | 422 | 该成员还有未完成的项目任务 | 目标成员在本项目有未完成任务 |

### 4.5 GET /projects/:id/tasks

- **路径**：`/api/projects/:id/tasks`
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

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

- **排序**：`start_date ASC, id ASC`。
- **业务规则**：
  - 返回该项目下所有任务，**包含已取消任务**（前端自己筛）。
  - `owner_name` 来自 `app_user.display_name`（JOIN）。
  - 日期字段 `start_date`、`due_date` 格式化为 `'YYYY-MM-DD'`。
  - 数值字段 `plan_days`、`fixed_points` 输出为 number（PG 的 numeric 默认返回 string，需要 `Number()` 转换）。
  - `show_points = false` 时 `fixed_points` 输出 `null`。
  - `predecessor_task_id` 可能为 null，`predecessor_lag_days` 为整数。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | member-options | options | 加成员 | 删成员 | 任务列表 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（P1 PM） | project.view | self | 200 | 含 P1（pm_id=我） | 201（can_manage=true） | 204（can_manage=true） | 200，show_points=true |
| 工程师 eB（P1 member） | project.view | self | 200 | 含 P1（member_role=member） | 403（can_manage=false） | 403（can_manage=false） | 200，show_points=true |
| 工程师 eB（P1 observer） | project.view | self | 200 | 不含 P1（observer 不算） | 403 | 403 | 200，show_points=false |
| 工程师 eC（非成员） | project.view | self | 200 | 不含 P1 | 404（不可见） | 404（不可见） | 404（不可见） |
| 工程师 eD（非成员） | project.view | self | 200 | 不含 P1 | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长 | project.view | group | 200 | 含组内 PM/成员的项目（active） | 403（can_manage=false） | 403 | 200，show_points=false |
| 经理 | project.view + project.edit | team | 200 | 含全部 active 项目 | 201（全局管理） | 204（全局管理） | 200，show_points=true |
| BOSS | `*` | all | 200 | 含全部 active 项目 | 201（全局管理） | 204（全局管理） | 200，show_points=true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `show_points` 复用 02A 的 `getAccess`：`can_manage` 或 PM 或 `member_role='member'` 的成员。
- 本项目 PM（产品经理）角色：如果 PM 有 `project.view` 权限且是某项目 PM，则 `can_manage=true`，行为同 eA。

## 6 业务规则与边界情况

### 6.1 member-options 过滤规则

- 先查 `app_user` 中 `status = 'active'` 的所有用户。
- 逐个调用 `PermissionService.getCurrentUserContext(userId)`，检查 `permissions` 是否含 `project.view` 或 `'*'`。
- 保留满足条件的用户，按 `display_name` 升序排序。
- 用户量 <100，逐个过滤可接受。

**算例**：
- 用户 A（active，permissions=['project.view']）→ 保留
- 用户 B（active，permissions=['support.view']）→ 排除
- 用户 C（disabled，permissions=['project.view']）→ 排除（status 不是 active）
- 用户 D（active，permissions=['*']）→ 保留

### 6.2 options 过滤规则

当前用户可挂任务的项目 = 同时满足：
1. `deleted_at IS NULL`
2. `status = 'active'`
3. 满足任一：
   - 当前用户有效权限含 `project.edit` 或 `'*'`
   - `project.pm_id = 当前用户`
   - 当前用户在 `project_member` 中且 `member_role = 'member'`

**算例**：
- eA 是 P1 的 PM，P1 active → eA 的 options 含 P1
- eB 是 P1 的 observer，P1 active → eB 的 options 不含 P1
- eB 是 P2 的 member，P2 active → eB 的 options 含 P2
- P3 paused → 任何人的 options 都不含 P3
- P4 已软删 → 任何人的 options 都不含 P4
- manager（有 project.edit）→ options 含全部 active 未软删项目

### 6.3 加成员校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 项目 `status` 为 `completed` 或 `cancelled` → 422「项目已结束，不能修改」
4. 目标用户不存在、非 active、或无 project.view → 400「成员只能是研发角色，销售不能加入项目」
5. 目标用户已是成员 → 409「已经是项目成员」
6. 全部通过 → 插入，201

**算例**：
- eA（P1 PM）加 eB（active，有 project.view，非成员）→ 201
- eA（P1 PM）加 eB（已是成员）→ 409
- eA（P1 PM）加 sales（无 project.view）→ 400
- eB（P1 member）加 eC → 403（can_manage=false）
- eD（非成员）加 eC → 404（不可见）
- eA 给 completed 项目加成员 → 422

### 6.4 删成员校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 目标成员是 PM → 422「请先转交 PM」
4. 目标成员不在 `project_member` → 404「成员不存在」
5. 目标成员在本项目有 `status NOT IN ('cancelled','accepted','closed')` 的任务 → 422「该成员还有未完成的项目任务」
6. 全部通过 → 删除，204

**算例**：
- eA（P1 PM）删 eA（PM 自己）→ 422「请先转交 PM」
- eA（P1 PM）删 eB（member，有 active 任务）→ 422「该成员还有未完成的项目任务」
- eA（P1 PM）删 eB（member，只有 accepted 任务）→ 204
- eA（P1 PM）删 eD（非成员）→ 404「成员不存在」
- eB（P1 member）删 eC → 403（can_manage=false）
- eD（非成员）删 eB → 404（不可见）

### 6.5 任务列表字段转换

- `start_date`、`due_date`：PG `date` 类型返回 `Date` 对象或字符串，统一格式化为 `'YYYY-MM-DD'`。
- `plan_days`、`fixed_points`：PG `numeric` 类型默认返回 string，用 `Number()` 转换为 number。
- `fixed_points`：`show_points=false` 时输出 `null`。
- `predecessor_task_id`：可能为 null，原样输出。
- `predecessor_lag_days`：整数，原样输出。

**算例**：
- 任务 A：`start_date='2025-01-01'`，`due_date='2025-01-15'`，`plan_days='10.50'`，`fixed_points='20.00'` → 输出 `start_date='2025-01-01'`，`due_date='2025-01-15'`，`plan_days=10.5`，`fixed_points=20`
- 任务 B：`fixed_points='15.00'`，`show_points=false` → 输出 `fixed_points=null`

### 6.6 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.7 空列表

- `member-options`：无符合条件的用户时 `items` 为空数组 `[]`，HTTP 200。
- `options`：当前用户无可用项目时 `items` 为空数组 `[]`，HTTP 200。
- `tasks`：项目无任务时 `items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-members.spec.ts`

`describe('projects members')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 项目 P1：pm = eA，成员 eB（member）、eC（observer），status='active'
- 项目 P2：pm = 其他用户，status='active'
- 项目 P3：pm = eA，status='paused'
- 项目 P4：pm = eA，status='completed'
- 任务：P1 下插入任务用于任务列表和删成员校验

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `member-options 不含 sales、含 eA` | eA 登录 | `res.statusCode === 200`，`items` 中无 sales 的 id，有 eA 的 id |
| 2 | `options：eA 是 P1 的 PM 时含 P1` | eA 登录，P1 存在 | `res.statusCode === 200`，`items` 中含 P1 的 id |
| 3 | `options：eB 为 observer 时不含 P1` | eB 登录，P1 存在（eB 是 observer） | `res.statusCode === 200`，`items` 中无 P1 的 id |
| 4 | `options：paused 项目不含` | eA 登录，P3 paused | `res.statusCode === 200`，`items` 中无 P3 的 id |
| 5 | `options：manager 含全部 active` | manager 登录，P1、P2 active | `res.statusCode === 200`，`items` 中含 P1 和 P2 的 id |
| 6 | `PM eA 加 eB → 201` | eA 登录，P1 存在，eB 非成员 | `res.statusCode === 201`，返回 `user_id === eB` |
| 7 | `重复加 → 409` | eA 登录，P1 存在，eB 已是成员 | `res.statusCode === 409`，`code === 'CONFLICT_DUPLICATE'` |
| 8 | `加 sales → 400` | eA 登录，P1 存在，sales 无 project.view | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'` |
| 9 | `eB（普通成员）加人 → 403` | eB 登录，P1 存在，eB 是 member | `res.statusCode === 403`，`code === 'PERM_FORBIDDEN'` |
| 10 | `eD（非成员）加人 → 404` | eD 登录，P1 存在，eD 非成员 | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 11 | `删除 PM → 422` | eA 登录，P1 存在，删 eA（PM） | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 12 | `删除有 active 任务的成员 → 422` | eA 登录，P1 存在，eB 有 active 任务 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 13 | `删除只有 accepted 任务的成员 → 204` | eA 登录，P1 存在，eB 只有 accepted 任务 | `res.statusCode === 204` |
| 14 | `删除非成员 → 404` | eA 登录，P1 存在，删 eD（非成员） | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 15 | `tasks：成员看到 fixed_points 数字` | eB 登录（member），P1 有任务 | `res.statusCode === 200`，`items[0].fixed_points` 是 number 类型 |
| 16 | `tasks：组长（只读）看到 null` | group_leader 登录，P1 有任务 | `res.statusCode === 200`，`items[0].fixed_points === null` |
| 17 | `tasks：eD → 404` | eD 登录，P1 存在，eD 非成员 | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 18 | `tasks：sales → 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`code === 'PERM_FORBIDDEN'` |
| 19 | `completed 项目加成员 → 422` | eA 登录，P4 completed | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 12 和 13 用不同的成员或不同的项目，避免用例顺序相互影响。例如：用例 12 用 eB 有 active 任务，用例 13 用 eC（observer）只有 accepted 任务。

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
11. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
12. **`apps/api/src/modules/projects/projects.module.ts`**：02A 已建，本任务不修改。
13. **02A 已有接口行为**：`GET /projects`、`GET /projects/:id` 的行为不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 中 5 个新路由存在：`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks`。
2. `member-options` 和 `options` 路由声明在 `:id` 路由之前。
3. `projects.service.ts` 中 5 个新方法存在：`listMemberOptions`、`listProjectOptions`、`addMember`、`removeMember`、`listProjectTasks`。
4. `projects.repository.ts` 中 5 个新查询方法存在：`listActiveUsersWithProjectView`、`listProjectOptions`、`insertMember`、`deleteMember`、`listProjectTasks`。
5. `projects.dto.ts` 中新增 `AddProjectMemberBodySchema`（`user_id` 正整数必填，`member_role` 可选枚举默认 `'member'`）和 `ProjectMemberPathParamsSchema`（`id`、`userId` 正整数）。
6. 加成员接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；项目 completed/cancelled 422「项目已结束，不能修改」；目标用户无效 400「成员只能是研发角色，销售不能加入项目」；已是成员 409「已经是项目成员」；成功 201 返回详情。
7. 删成员接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；是 PM 422「请先转交 PM」；不是成员 404「成员不存在」；有未完成任务 422「该成员还有未完成的项目任务」；成功 204。
8. 任务列表接口：`getAccess` 可见即可；返回字段完整：`id, task_no, title, category, owner_id, owner_name, status, progress, start_date, due_date, plan_days, fixed_points, predecessor_task_id, predecessor_lag_days`；日期 `'YYYY-MM-DD'`；数值字段 number；`show_points=false` 时 `fixed_points=null`；包含已取消任务；按 `start_date, id` 排序。
9. 加成员和删成员都调用 `AuditService.write`，action 分别为 `'project.member_add'` 和 `'project.member_remove'`。
10. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID` 五个，没有发明新错误码。
11. `docs/api/paths/projects.yaml` 追加了 5 个路径的完整契约。
12. `apps/api/test/projects-members.spec.ts` 存在，第 7 节列出的 19 个用例全部通过。
13. 没有修改第 8 节列出的任何不准动的文件。
14. 02A 已有测试 `projects-read.spec.ts` 全部通过，行为未改变。
## 10 总管审核修正（优先级高于上文）
1. 前置数据中 eB 是 P1 的 member、eC 是 observer。用例 3 改为「options：eC 为 observer 时不含 P1」用 eC 登录。
2. 新增工程师 eE（project.view，self，不属于任何项目、不在组长的组里）。用例 6 改为「PM eA 加 eE → 201」，用例 7 改为再加 eE → 409。eD 保持非成员供用例 10、14、17 使用。
3. 用例 13 用 eC（observer，只有 accepted 任务）→ 204；用例 12 用 eB（有 active 任务）→ 422。
4. 用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。
5. 除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant；'*' 照 projects-read.spec.ts 的现有写法。
