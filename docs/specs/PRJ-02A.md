# PRJ-02A 项目模块骨架、访问权限判定与只读接口（列表、详情）开发规格

## 1 目标与范围

本任务只做三件事：

1. 新建后端模块 `apps/api/src/modules/projects`，搭好模块骨架。
2. 实现项目访问权限判定：谁能看到项目、谁能管理项目、谁能看积分。
3. 提供两个只读接口：`GET /projects`（列表）、`GET /projects/:id`（详情）。

**不在本任务内**：项目的创建、修改、删除、成员管理接口，以及项目状态流转接口，都是后续任务。

**权限口径（不得改）**：
- 控制器级 `@RequirePerm('project.view')`；没有 `project.view` 权限的人（如销售）访问任何项目接口都返回 403。
- 有效权限来自 `PermissionService.getCurrentUserContext(userId)` 的 `permissions`，包含 `'*'` 视为拥有全部权限。
- 全局管理 = 拥有 `project.edit` 权限（BOSS、经理）。全局管理者能看到所有未删除项目。
- 本项目管理 `can_manage` = 全局管理 或 `project.pm_id = 当前用户`。
- 其他人可见条件（满足任一即可）：
  - 自己是 PM；
  - 自己在 `project_member` 中（member 或 observer）；
  - 数据范围（`context.scopes` 中取最大值，`self < group < team < related < all`，`all` = 看全部）为 `group` 或 `team` 时，PM 或任一成员属于自己 group/team 用户集合。
- 不可见或已软删（`deleted_at` 非空）→ 404「项目不存在」。
- `show_points` = `can_manage` 或当前用户是 PM 或 `member_role='member'` 的成员；observer 和只按数据范围看到的人为 `false`。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.module.ts` | 新建 | 模块定义，导入 `DbModule`，注册 Controller、Service、Repository、Clock |
| `apps/api/src/modules/projects/projects.controller.ts` | 新建 | 两个 GET 接口，控制器级 `@RequirePerm('project.view')` |
| `apps/api/src/modules/projects/projects.service.ts` | 新建 | 业务逻辑：权限判定、列表查询、详情组装 |
| `apps/api/src/modules/projects/projects.repository.ts` | 新建 | 数据库查询，含可见性 SQL、进度聚合 SQL |
| `apps/api/src/modules/projects/projects.dto.ts` | 新建 | Zod 校验 schema：列表查询参数、路径参数 |
| `apps/api/src/modules/projects/project-access.ts` | 新建 | 纯函数 `resolveProjectAccess`，供 service 和后续任务复用 |
| `apps/api/src/app.module.ts` | 修改 | 只加 `import { ProjectsModule }` 和 `imports` 数组里加一项 `ProjectsModule` |
| `docs/api/paths/projects.yaml` | 新建 | 两个路径的 OpenAPI 契约 |
| `apps/api/test/projects-read.spec.ts` | 新建 | 集成测试 |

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

## 3 现有代码原文摘录

### 3.1 项目表结构（迁移 0021，任务大纲原文）

出处：任务大纲「表结构（迁移 0021，原文要点）」

```
project(
  id bigint identity pk,
  code varchar(32) unique not null,
  name text not null,
  description text not null default '',
  difficulty text not null default 'M' check in ('S','M','L','XL'),
  priority text not null default 'P2' check in ('P0','P1','P2','P3'),
  status text not null default 'active' check in ('active','paused','completed','cancelled'),
  pm_id bigint not null -> app_user,
  deliverables jsonb not null default '[]'（元素 {"text": string, "done": boolean}）,
  paused_at timestamptz null,
  created_by bigint not null -> app_user,
  created_at, updated_at, deleted_at timestamptz null
)

project_member(
  project_id -> project,
  user_id -> app_user,
  member_role text not null default 'member' check in ('member','observer'),
  joined_at,
  pk(project_id, user_id)
)

project_status_log(
  id, project_id, from_status, to_status, reason, actor_id, created_at
)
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

### 3.4 org_unit 表结构（迁移 0002，原文）

出处：`apps/api/migrations/0002_identity.sql`

```sql
create table org_unit (
  id bigint generated always as identity primary key,
  type text not null check (type in ('team', 'group')),
  name text not null,
  parent_id bigint references org_unit(id) on delete restrict,
  leader_user_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.5 DIRECT_GROUP_USER_IDS_SQL / TEAM_USER_IDS_SQL（原文，照抄到本模块 repository）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`

```sql
const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;
```

### 3.6 PermissionService.getCurrentUserContext 签名（原文）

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

### 3.7 DbService 签名（原文）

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

### 3.8 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
```

### 3.9 AppError（原文）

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

### 3.10 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

本任务会用到的错误码：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |

### 3.11 控制器写法参考（原文）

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

### 3.12 DTO 写法参考（原文）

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

### 3.13 模块定义写法参考（原文）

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

### 3.14 app.module.ts 现有 import 列表（原文）

出处：`apps/api/src/app.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/guards/auth.guard';

import { AuthModule } from './modules/auth/auth.module';
import { AcceptanceModule } from './modules/acceptance/acceptance.module';
import { AppealsModule } from './modules/appeals/appeals.module';
import { BossModule } from './jobs/boss.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { CycleChangeModule } from './modules/cycle-change/cycle-change.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DbModule } from './db/db.module';
import { EvidenceModule } from './modules/evidence/evidence.module';
import { FilesModule } from './modules/files/files.module';
import { HealthModule } from './health/health.module';
import { InitModule } from './modules/init/init.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ParamsModule } from './modules/params/params.module';
import { PeriodModule } from './modules/period/period.module';
import { PlansModule } from './modules/plans/plans.module';
import { PointsModule } from './modules/points/points.module';
import { ProfileModule } from './modules/profile/profile.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { RolesModule } from './modules/roles/roles.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { SupportModule } from './modules/support/core/support.module';
import { ContentCoreModule } from './modules/content/core/content-core.module';
import { ContentFlowModule } from './modules/content/flow/content-flow.module';
import { SuggestionsModule } from './modules/suggestions/suggestions.module';
import { ProvidersModule } from './modules/ai/providers/providers.module';
import { AiSettingsModule } from './modules/ai/settings/ai-settings.module';
import { AiRuntimeModule } from './modules/ai/runtime/ai-runtime.module';
import { TasksCrudModule } from './modules/tasks/crud/tasks-crud.module';
import { TasksFlowModule } from './modules/tasks/flow/tasks-flow.module';
import { UsersModule } from './modules/users/users.module';
import { WorkTypesModule } from './modules/work-types/work-types.module';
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

## 4 接口定义

### 4.1 GET /projects

- **路径**：`/api/projects`（Nest 全局前缀 `/api`，控制器写 `@Controller('projects')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `status` | string | 否 | 精确匹配项目状态，取值 `active` / `paused` / `completed` / `cancelled` |
| `keyword` | string | 否 | 模糊匹配 `name` 或 `code`，LIKE 转义并参数化 |

- **响应 200**：

```json
{
  "items": [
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
      "can_manage": true
    }
  ]
}
```

- **排序**：`created_at DESC`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 GET /projects/:id

- **路径**：`/api/projects/:id`
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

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
    },
    {
      "user_id": 11,
      "display_name": "李四",
      "member_role": "observer",
      "is_pm": false,
      "open_task_count": 0
    }
  ]
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 列表行为 | 详情行为 | can_manage | show_points |
|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | — | — |
| 工程师 eA（PM） | project.view | self | 看到自己 PM 的项目 | 可见 | true | true |
| 工程师 eB（member） | project.view | self | 看到自己是成员的项目 | 可见 | false | true |
| 工程师 eB（observer） | project.view | self | 看到自己是 observer 的项目 | 可见 | false | false |
| 工程师 eC（非成员） | project.view | self | 看不到非成员项目 | 404 | — | — |
| 组长 | project.view | group | 看到组内 PM/成员的项目 | 可见 | false | false |
| 经理 | project.view + project.edit | team | 看到全部未删除项目 | 可见 | true | true |
| BOSS | `*` | all | 看到全部未删除项目 | 可见 | true | true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 在 service 层计算：全局管理（有 `project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `show_points` 在 service 层计算：`can_manage` 或当前用户是 PM 或 `member_role='member'` 的成员。
- 数据范围可见性在 repository 层 SQL 中实现。

## 6 业务规则与边界情况

### 6.1 数据范围取值

`context.scopes` 是数组，取其中最大值。排序：`self < group < team < related < all`。

算例：
- `scopes = ['self']` → 最大 `self`
- `scopes = ['self', 'group']` → 最大 `group`
- `scopes = ['team', 'related']` → 最大 `related`
- `scopes = ['all']` → 最大 `all`

### 6.2 可见性判定

`resolveProjectAccess(input)` 纯函数，输入：

```typescript
interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  project: {
    pm_id: number;
    deleted_at: Date | null;
    member_user_ids: number[];
    member_roles: Record<number, 'member' | 'observer'>;
    pm_group_user_ids?: number[];
    pm_team_user_ids?: number[];
    member_group_user_ids?: number[];
    member_team_user_ids?: number[];
  };
}
```

输出：

```typescript
interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}
```

判定逻辑（按顺序）：

1. `deleted_at !== null` → `{ visible: false, can_manage: false, show_points: false }`
2. `hasPermission(permissions, 'project.edit')` 或 `permissions.includes('*')` → 全局管理：
   - `visible = true`
   - `can_manage = true`
   - `show_points = true`
3. `project.pm_id === userId` → PM：
   - `visible = true`
   - `can_manage = true`
   - `show_points = true`
4. `member_user_ids.includes(userId)`：
   - `visible = true`
   - `can_manage = false`
   - `show_points = member_roles[userId] === 'member'`
5. 数据范围判定（`maxScope`）：
   - `maxScope === 'all'` → `visible = true`，`can_manage = false`，`show_points = false`
   - `maxScope === 'group'`：PM 或任一成员在 `pm_group_user_ids` 或 `member_group_user_ids` 中 → `visible = true`，`can_manage = false`，`show_points = false`
   - `maxScope === 'team'`：PM 或任一成员在 `pm_team_user_ids` 或 `member_team_user_ids` 中 → `visible = true`，`can_manage = false`，`show_points = false`
   - 其他 → `visible = false`
6. 都不满足 → `{ visible: false, can_manage: false, show_points: false }`

`hasPermission(permissions, code)`：`permissions.includes('*') || permissions.includes(code)`。

### 6.3 进度计算（R-PRJ-05）

只看 `status <> 'cancelled'` 的任务。

有效进度：
- `accepted` / `closed` → 100
- `rejected` → 0
- 其他状态 → `progress` 字段值

```
progress = round(Σ(有效进度 × fixed_points) / Σ(fixed_points))
```

- 无任务或 Σ(fixed_points) = 0 → `progress = 0`
- `task_total` = 未取消任务数
- `task_accepted` = `accepted` + `closed` 任务数
- `plan_start` = `min(start_date)`，格式 `'YYYY-MM-DD'`，无任务为 `null`
- `plan_end` = `max(due_date)`，格式 `'YYYY-MM-DD'`，无任务为 `null`

**算例 1**：
- 20 分 accepted（有效进度 100）
- 10 分 active 进度 50（有效进度 50）
- 5 分 cancelled（排除）

```
Σ(有效进度 × fixed_points) = 100×20 + 50×10 = 2000 + 500 = 2500
Σ(fixed_points) = 20 + 10 = 30
progress = round(2500 / 30) = round(83.33) = 83
task_total = 2
task_accepted = 1
```

**算例 2**（算例 1 基础上再加 5 分 rejected）：
- 20 分 accepted（100）
- 10 分 active 进度 50（50）
- 5 分 cancelled（排除）
- 5 分 rejected（0）

```
Σ(有效进度 × fixed_points) = 2000 + 500 + 0 = 2500
Σ(fixed_points) = 20 + 10 + 5 = 35
progress = round(2500 / 35) = round(71.43) = 71
task_total = 3
task_accepted = 1
```

### 6.4 keyword 模糊匹配

- 匹配 `name` 或 `code`，`LIKE '%keyword%'`。
- LIKE 转义：`%`、`_`、`\` 需要转义为 `\%`、`\_`、`\\`。
- 参数化查询，不拼接 SQL。
- 空字符串或未传 → 不加筛选条件。

### 6.5 status 筛选

- 精确匹配 `project.status`。
- 取值：`active` / `paused` / `completed` / `cancelled`。
- 非法值 → Zod 校验失败 → 400 `VALIDATION_FAILED`。

### 6.6 软删

- `deleted_at` 非空的项目对所有用户不可见，包括全局管理者。
- 列表查询 SQL 必须带 `deleted_at IS NULL`。
- 详情查询对软删项目返回 404「项目不存在」。

### 6.7 成员列表（详情接口）

- `members` 包含：PM + 所有 `project_member` 记录。
- PM 一定出现在 members 中，`is_pm = true`，`member_role` 取 `project_member.member_role`（PM 可能不在 project_member 表中，此时 `member_role` 取 `'member'`）。
- `open_task_count` = 该成员在本项目 `status NOT IN ('cancelled','accepted','closed')` 的任务数。
- 成员按 `user_id` 升序排列。

### 6.8 空列表

- 当前用户看不到任何项目时，`items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-read.spec.ts`

`describe('projects read')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 项目 P1：pm = eA，成员 eB（member）、eC（observer）
- 项目 P2：pm = 其他用户（不属于组长组），无成员
- 项目 P3：pm = eA，已软删（`deleted_at` 非空）
- 任务：P1 下插入任务用于进度算例

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `sales 访问项目列表返回 403` | sales 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 2 | `sales 访问项目详情返回 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 3 | `eC 非成员列表不含 P1` | eC 登录，P1 存在 | `res.statusCode === 200`，`items` 中无 P1 的 id |
| 4 | `eC 非成员访问 P1 详情返回 404` | eC 登录，P1 存在 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 5 | `eA 为 PM 时 can_manage=true` | eA 登录，P1 存在 | `res.statusCode === 200`，详情 `can_manage === true`，`show_points === true` |
| 6 | `eB 普通成员 can_manage=false、show_points=true` | eB 登录，P1 存在 | `res.statusCode === 200`，详情 `can_manage === false`，`show_points === true` |
| 7 | `eC observer show_points=false` | eC 登录，P1 存在（eC 是 observer） | `res.statusCode === 200`，详情 `show_points === false` |
| 8 | `组长看得到 eA 的项目且 can_manage=false、show_points=false` | group_leader 登录，P1 存在 | `res.statusCode === 200`，列表含 P1，详情 `can_manage === false`，`show_points === false` |
| 9 | `manager 看全部项目` | manager 登录，P1、P2 存在 | `res.statusCode === 200`，列表含 P1 和 P2 |
| 10 | `boss 看全部项目` | boss 登录，P1、P2 存在 | `res.statusCode === 200`，列表含 P1 和 P2 |
| 11 | `软删项目所有人 404` | eA 登录，P3 已软删 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 12 | `进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled` | P1 下插入对应任务 | 详情 `progress === 83`，`task_total === 2`，`task_accepted === 1` |
| 13 | `进度算例 2：再加 5 分 rejected` | P1 下插入对应任务 | 详情 `progress === 71`，`task_total === 3`，`task_accepted === 1` |
| 14 | `keyword 筛选 name` | P1、P2 存在 | `GET /projects?keyword=PRJ-001` 只返回 P1 |
| 15 | `keyword 筛选 code` | P1、P2 存在 | `GET /projects?keyword=研发` 只返回匹配 name 的项目 |
| 16 | `status 筛选` | P1 active、P2 paused | `GET /projects?status=active` 只返回 P1 |
| 17 | `非法 status 返回 400` | 任意登录用户 | `GET /projects?status=invalid` → 400 `VALIDATION_FAILED` |
| 18 | `非法 id 返回 400` | 任意登录用户 | `GET /projects/abc` → 400 `VALIDATION_FAILED` |

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改，只照抄其中两个 SQL 常量到本模块 repository。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/src/app.module.ts`**：只加 `import { ProjectsModule }` 和 `imports` 数组里加一项 `ProjectsModule`，其他不动。
11. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/api/src/modules/projects/` 下 6 个文件全部存在：`projects.module.ts`、`projects.controller.ts`、`projects.service.ts`、`projects.repository.ts`、`projects.dto.ts`、`project-access.ts`。
2. `apps/api/src/app.module.ts` 中 `imports` 数组包含 `ProjectsModule`，且 import 语句存在。
3. `projects.controller.ts` 控制器级有 `@RequirePerm('project.view')`，两个 GET 路由存在：`GET /projects`、`GET /projects/:id`。
4. `project-access.ts` 导出纯函数 `resolveProjectAccess(input): ProjectAccessResult`，不依赖 Nest 注入。
5. `projects.service.ts` 提供 `getAccess(userId, projectId): Promise<ProjectAccessResult>` 方法，供后续任务复用。
6. `projects.repository.ts` 中照抄了 `DIRECT_GROUP_USER_IDS_SQL` 和 `TEAM_USER_IDS_SQL` 两个 SQL 常量（原文照抄，不改 SQL 内容）。
7. 列表接口返回 `{ items: ProjectSummary[] }`，字段完整：`id, code, name, description, difficulty, priority, status, pm_id, pm_name, member_count, task_total, task_accepted, progress, plan_start, plan_end, can_manage`。
8. 详情接口返回 ProjectSummary + `deliverables, paused_at, created_at, show_points, members`，members 元素字段完整：`user_id, display_name, member_role, is_pm, open_task_count`。
9. 进度计算符合 R-PRJ-05 规则，两个算例测试通过（83 和 71）。
10. 软删项目对所有用户返回 404「项目不存在」。
11. 无 `project.view` 权限的用户（销售）访问列表和详情都返回 403 `PERM_FORBIDDEN`。
12. `docs/api/paths/projects.yaml` 存在，包含 `GET /projects` 和 `GET /projects/{id}` 两个路径的完整契约。
13. `apps/api/test/projects-read.spec.ts` 存在，第 7 节列出的 18 个用例全部通过。
14. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND` 三个，没有发明新错误码。
15. 没有修改第 8 节列出的任何不准动的文件。
## 10 总管审核修正（优先级高于上文）
1. 测试数据冲突修正：上文用例 3/4 用 eC 当「非成员」，但前置数据里 eC 是 P1 的 observer。改为：新增工程师 eD（project.view，self，不在组长的组里，也不是任何项目成员），用例 3/4 用 eD；eC 保持 observer（用例 7）。eC 也不在组长的组里。
2. 用例 14/15 名称：「keyword 按 code 筛选」用 keyword=PRJ-001 只返回 P1；「keyword 按 name 筛选」用 P1 名称中的一段只返回 P1。P1/P2 的 code、name 请在测试里显式给值（P1: code 'PRJ-001'，name '研发工作台'；P2: code 'PRJ-002'，name '网关项目'）。
3. 用例 12/13 用两个不同的项目（P1 放算例 1 的任务，另建 P4 放算例 2 的 4 个任务），避免用例顺序相互影响。
4. resolveProjectAccess 的输入可以简化：由 service 先在 SQL 里算出 in_scope:boolean（PM 或任一成员是否在当前用户 group/team 用户集合中），纯函数输入为 {userId, permissions, scopes, pm_id, deleted, member_role: 'member'|'observer'|null, in_scope}。两种写法都接受，但判定顺序必须和 6.2 一致。
5. 列表接口的可见性过滤必须在 SQL 里完成（全局管理者不过滤；否则 pm_id=$me OR 是成员 OR in_scope），不得先全查再在内存里过滤后分页。
6. NOT_FOUND 的 message 传「项目不存在」。
7. 测试数据插入注意：同一个 $n 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 $1::bigint / $1::text，或拆成两个参数。上一次尝试就是这样整组跳过的。
8. openapi 检查只看 projects 路由；check-openapi-routes 报的 AI 模块 3 个路由缺失是既有问题，不要改。
9. 列表项也要带 `show_points: boolean`（与详情同一口径，见 6.2），契约 projects.yaml 列表项 required 与 properties 同步加上；上文第 9 节第 7 条的字段清单以此为准补齐。
10. keyword 模糊筛选：参数化 + `ILIKE $n ESCAPE '\'`，在 TS 里把输入中的 `\`、`%`、`_` 各前缀一个 `\`（先处理反斜杠）即为合格写法，不算注入风险，审核时不要据此打回。
