# PRJ-03B 第 0 轮 product 提示词（2026-12-15 15:35:57 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个开发小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（相关表结构 CREATE TABLE、要调用的函数签名、要仿照的写法，从下方参考资料中**原样复制**，标明出处文件）；4 接口定义（路径、方法、权限装饰器、请求/响应 JSON 示例、每种错误的错误码+HTTP 状态+中文文案）；5 权限矩阵（销售/工程师/组长/经理/BOSS/本项目 PM）；6 业务规则与边界情况（含算例）；7 必须新增的测试用例清单（describe/it 名称 + 前置数据 + 断言）；8 明确不准动的地方；9 DoD。
错误码只能用 packages/shared/src/errors.ts 里已有的。不要发明参考资料里没有的函数或文件；需要新函数就在规格里写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# PRJ-03B 项目暂停、恢复（按工作日顺延）与取消接口
前提：项目模块 apps/api/src/modules/projects 已由 PRJ-02A/02B/02C 建好（口径见 docs/specs/PRJ-02A.md 与附带的 02B/02C 规格：service.getAccess(userId, projectId) → {visible, can_manage, show_points}，不可见 404「项目不存在」，非管理 403）。本任务在这些文件上追加，不得改变已有接口行为、不得改已有测试。写代码时以仓库实际文件为准。审计用 AuditService.write；时间用 Clock；错误码只用 errors.ts 已有的（VALIDATION_FAILED 400、PERM_FORBIDDEN 403、NOT_FOUND 404、CONFLICT_DUPLICATE 409、RULE_TASK_STATE_INVALID 422、RULE_REASON_REQUIRED 看 errors.ts 的状态码）。测试照 support-handler-only.spec.ts / projects-read.spec.ts 写法，角色同前（boss '*'、manager project.view/create/edit/delete、group_leader、engineer eA..eE、sales），同一 $n 参数不要用于不同类型位置。原因字段统一：reason 去首尾空格后 2–500 字，缺失或过短 → RULE_REASON_REQUIRED（若该码在 errors.ts 中存在，否则 VALIDATION_FAILED）。

PRJ-03B 项目暂停、恢复、取消（3 个接口，R-PRJ-06、R-CYCLE-14）。允许写：同 03A 的 4 个模块文件、docs/api/paths/projects.yaml（追加）、apps/api/test/projects-status-b.spec.ts（新建）。状态转换同样写 project_status_log + 审计，事务内完成。
1. POST /projects/:id/pause（can_manage）body {reason}：仅 active 可暂停，否则 422「只有进行中的项目可以暂停」。status='paused'，paused_at=clock.now()。返回详情。
2. POST /projects/:id/resume（can_manage）body {reason}：仅 paused 可恢复，否则 422「只有已暂停的项目可以恢复」。status='active'，paused_at=null。日期顺延（系统级联，不走周期变更审批，R-CYCLE-14）：shift = 暂停期间的工作日数 = 从 paused_at 的北京日期（含）到 now 的北京日期（不含）之间的工作日个数；工作日判断：calendar_day 表有该日记录时 kind in ('work','adjust_work') 为工作日、'rest' 为休息；没有记录时周一到周五为工作日。shift>0 时，对本项目 status in ('draft','todo','active','blocked') 的任务：若 is_cross_month=false，且把 start_date、due_date 各自顺延 shift 个工作日（跳过非工作日）后两者仍与原 due_date 在同一个自然月 → 更新 start_date/due_date（plan_days 不变），并写 task_change_log（before/after 记 {startDate, dueDate}，reason「项目恢复，按暂停 N 个工作日顺延」，changed_by=操作人；若 0012 迁移给 task_change_log 加了 type 列，type 用该列允许的值中最接近「系统调整」的，看迁移原文）；不满足条件的任务不改，放进返回的 needs_manual_adjust: number[]（任务 id）。返回 {project: 详情, shifted_task_ids: number[], needs_manual_adjust: number[], shift_workdays: N}。工作日计算写成纯函数（同目录 project-workdays.ts：addWorkdays(dateStr, n, isWorkday) 与 countWorkdays(fromInclusive, toExclusive, isWorkday)），便于单测。
3. POST /projects/:id/cancel（can_manage）body {reason}：status in ('active','paused') 可取消，否则 422「项目已结束」。status='cancelled'；本项目 status not in ('accepted','closed','cancelled') 的任务全部改为 'cancelled'（写 task_change_log，reason「项目取消：」+原因）；已验收任务保留。返回 {project: 详情, cancelled_task_ids: number[]}。
测试 projects-status-b.spec.ts（describe 'projects status b'）：纯函数 addWorkdays/countWorkdays 各 3 个算例（含跨周末、含 calendar 调休 rest/adjust_work）；pause 无 reason → 400；pause 成功 status paused；非 active pause → 422；eB 普通成员 pause → 403；resume：把 paused_at 用 SQL 设为 3 个工作日前（用固定日期并注入可控 Clock 或直接用 SQL 设定相对日期，写清楚做法），恢复后同月任务 due_date 顺延 3 个工作日、task_change_log 多 1 条；跨月任务进入 needs_manual_adjust 且日期不变；cancel：active 任务变 cancelled、accepted 任务不变、返回 cancelled_task_ids；已 cancelled 项目再 cancel → 422。Clock 的测试替换方式照 test-app.ts / 现有用例。

## 参考资料（原文）
### docs/specs/PRJ-02A.md
~~~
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

~~~

### /workspace/projects/rd-diag/prj/specs/PRJ-02B.md
~~~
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
3. permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行（'*' 照 projects-read.spec.ts 的现有写法）。
4. 各用例对同一项目的依赖顺序要写清，或每个用例自建所需项目，避免顺序耦合。

~~~

### /workspace/projects/rd-diag/prj/specs/PRJ-02C.md
~~~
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

~~~

### apps/api/migrations/0021_project.sql
~~~
-- 迁移 0021：项目、成员、状态日志、任务所属项目外键与前置任务字段。
-- 项目为 P1 页面预留能力，本轮先落表；任务由此可关联项目并声明前置任务。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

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

update task set project_id = null where project_id is not null;

alter table task add constraint task_project_fk foreign key (project_id) references project(id) on delete restrict;

alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);

create index task_project_idx on task (project_id);
create index task_predecessor_idx on task (predecessor_task_id);

~~~

### apps/api/migrations/0005_plan_task.sql
~~~
-- 迁移 0005：期间、计划、任务、证据、验收、周期变更、通知。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table period (
  id bigint generated always as identity primary key,
  month varchar(7) not null unique,
  status text not null check (status in ('draft', 'active', 'locked', 'closed')),
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table monthly_plan (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  status text not null check (status in ('draft', 'confirmed', 'locked')),
  confirmed_at timestamptz,
  locked_at timestamptz,
  locked_by bigint references app_user(id) on delete restrict,
  auto_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_id)
);

create table plan_objection (
  id bigint generated always as identity primary key,
  plan_id bigint not null references monthly_plan(id) on delete restrict,
  scope text not null,
  reason text not null,
  resolution text,
  resolved_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

create table task_month_alloc (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  month varchar(7) not null,
  plan_days numeric(8,2) not null check (plan_days >= 0),
  prepaid_points numeric(8,2) not null default 0 check (prepaid_points >= 0),
  settled boolean not null default false,
  unique (task_id, month)
);

create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);

create table task_evidence (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  version integer not null default 1,
  text text not null,
  links jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  is_late boolean not null default false,
  unique (task_id, version)
);

create table attachment (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id bigint not null,
  stored_name uuid not null,
  original_name text not null,
  mime text not null,
  size bigint not null check (size > 0),
  sha256 text not null,
  uploaded_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table acceptance (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  reviewer_id bigint not null references app_user(id) on delete restrict,
  result text not null check (result in ('pass', 'fail', 'auto_pass')),
  reason text,
  mode text not null check (mode in ('full', 'sample')),
  is_self_review_exception boolean not null default false,
  decided_at timestamptz not null default now(),
  unique (task_id)
);

create table cycle_change_request (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  applicant_id bigint not null references app_user(id) on delete restrict,
  approver_id bigint references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  count_no integer not null default 1,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  event text not null,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index task_owner_period_idx on task (owner_id, period_id);
create index task_status_due_idx on task (status, due_date);
create index task_period_idx on task (period_id);
create index task_owner_idx on task (owner_id);
create index monthly_plan_period_idx on monthly_plan (period_id);
create index monthly_plan_user_idx on monthly_plan (user_id);
create index task_month_alloc_task_idx on task_month_alloc (task_id);
create index task_evidence_task_idx on task_evidence (task_id);
create index acceptance_task_idx on acceptance (task_id);
create index cycle_change_request_task_idx on cycle_change_request (task_id);
create index notification_user_read_idx on notification (user_id, read_at);

~~~

### apps/api/migrations/0012_task_change_log_type.sql
~~~
-- task_change_log 增加 type，用于区分状态流转、取消预分冲销等变更类型。
alter table task_change_log
  add column type text not null default 'status_change';

~~~

### packages/shared/src/errors.ts
~~~
/**
 * 统一错误码定义。
 *
 * 单一来源为 docs/api/openapi.yaml 的 components.schemas.ErrorCode.enum；
 * 本文件的 ERROR_CODES 必须与其完全一致（含顺序），由 errors.spec.ts 校验。
 */

export const ERROR_CODES = [
  'VALIDATION_FAILED',
  'AUTH_UNAUTHENTICATED',
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_LOCKED',
  'AUTH_PASSWORD_WEAK',
  'AUTH_MUST_CHANGE_PASSWORD',
  'PERM_FORBIDDEN',
  'PERM_SCOPE_DENIED',
  'PERM_SELF_REVIEW',
  'NOT_FOUND',
  'CONFLICT_DUPLICATE',
  'CONFLICT_CLAIMED',
  'CONFLICT_VERSION',
  'CONFLICT_ROLE_IN_USE',
  'CONFLICT_ROLE_HAS_HISTORY',
  'FILE_TOO_LARGE',
  'FILE_TYPE_NOT_ALLOWED',
  'RULE_DOD_REQUIRED',
  'RULE_EVIDENCE_TOO_SHORT',
  'RULE_EVIDENCE_INCOMPLETE',
  'RULE_EVIDENCE_LOCKED',
  'RULE_REASON_REQUIRED',
  'RULE_CYCLE_REASON_TOO_SHORT',
  'RULE_CYCLE_LIMIT_REACHED',
  'RULE_CYCLE_LOCKED',
  'RULE_CYCLE_EXTENSION_TOO_LONG',
  'RULE_CYCLE_APPROVER_INVALID',
  'RULE_CYCLE_SELF_ADJUST',
  'RULE_TASK_STATE_INVALID',
  'RULE_SUPPORT_EVIDENCE_REQUIRED',
  'RULE_SUPPORT_CONFIRM_WINDOW_CLOSED',
  'RULE_SUPPORT_REOPEN_WINDOW_CLOSED',
  'RULE_SUPPORT_DUPLICATE',
  'RULE_SUPPORT_ALREADY_CONVERTED',
  'RULE_SUGGESTION_CANNOT_IGNORE',
  'RULE_PERIOD_LOCKED',
  'RULE_SETTLEMENT_PUBLISHED',
  'RULE_APPEAL_WINDOW_CLOSED',
  'RULE_LAST_BOSS',
  'RULE_ROLE_IMMUTABLE',
  'RULE_PLAN_NOT_CONFIRMED',
  'RULE_PLAN_VALIDATION_FAILED',
  'RULE_PLAN_ALREADY_LOCKED',
  'RULE_PLAN_OBJECTION_REASON_REQUIRED',
  'RULE_INIT_REQUIRED',
  'RATE_LIMITED',
  'AI_DISABLED',
  'AI_PROVIDER_ERROR',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** 每个错误码的默认中文文案，可直接展示给用户。 */
export const ERROR_MESSAGES_ZH: Record<ErrorCode, string> = {
  VALIDATION_FAILED: '请求参数校验失败',
  AUTH_UNAUTHENTICATED: '未登录或会话已失效',
  AUTH_INVALID_CREDENTIALS: '账号或密码错误',
  AUTH_LOCKED: '账号已被锁定，请稍后再试',
  AUTH_PASSWORD_WEAK: '密码强度不足',
  AUTH_MUST_CHANGE_PASSWORD: '首次登录需先修改密码',
  PERM_FORBIDDEN: '没有执行该操作的权限',
  PERM_SCOPE_DENIED: '数据范围不足，无法访问该数据',
  PERM_SELF_REVIEW: '不能审核自己提交的内容',
  NOT_FOUND: '资源不存在',
  CONFLICT_DUPLICATE: '数据重复',
  CONFLICT_CLAIMED: '该任务已被认领',
  CONFLICT_VERSION: '数据已被他人修改，请刷新后重试',
  CONFLICT_ROLE_IN_USE: '角色下存在在岗用户，无法删除',
  CONFLICT_ROLE_HAS_HISTORY: '角色存在历史数据，无法删除，已停用',
  FILE_TOO_LARGE: '文件超过大小限制',
  FILE_TYPE_NOT_ALLOWED: '不支持的文件类型',
  RULE_DOD_REQUIRED: '缺少完成定义（DoD）',
  RULE_EVIDENCE_TOO_SHORT: '证据说明不足 50 字',
  RULE_EVIDENCE_INCOMPLETE: '支持单证据必须包含根因、动作与验证三项',
  RULE_EVIDENCE_LOCKED: '证据已锁定，不能再修改',
  RULE_REASON_REQUIRED: '必须填写原因',
  RULE_CYCLE_REASON_TOO_SHORT: '周期变更原因说明不足',
  RULE_CYCLE_LIMIT_REACHED: '周期变更次数已达上限',
  RULE_CYCLE_LOCKED: '当前周期已锁定，无法变更',
  RULE_CYCLE_EXTENSION_TOO_LONG: '周期变更顺延超过 5 个工作日',
  RULE_CYCLE_APPROVER_INVALID: '找不到符合条件的审批人',
  RULE_CYCLE_SELF_ADJUST: '不能直接调整自己的任务周期',
  RULE_TASK_STATE_INVALID: '任务当前状态不允许该操作',
  RULE_SUPPORT_EVIDENCE_REQUIRED: '支持单证据必须包含根因、动作与验证',
  RULE_SUPPORT_CONFIRM_WINDOW_CLOSED: '销售确认窗口已关闭',
  RULE_SUPPORT_REOPEN_WINDOW_CLOSED: '销售重开窗口已关闭',
  RULE_SUPPORT_DUPLICATE: '同一问题已计分，不重复计分',
  RULE_SUPPORT_ALREADY_CONVERTED: '支持单已转为项目支持',
  RULE_SUGGESTION_CANNOT_IGNORE: 'P0/P1 建议不可忽略',
  RULE_PERIOD_LOCKED: '当前周期已锁定',
  RULE_SETTLEMENT_PUBLISHED: '结算已发布，无法修改',
  RULE_APPEAL_WINDOW_CLOSED: '申诉窗口已关闭',
  RULE_LAST_BOSS: '不能移除最后一位老板角色',
  RULE_ROLE_IMMUTABLE: '该角色不可修改',
  RULE_PLAN_NOT_CONFIRMED: '计划尚未确认',
  RULE_PLAN_VALIDATION_FAILED: '计划校验未通过',
  RULE_PLAN_ALREADY_LOCKED: '计划已锁定',
  RULE_PLAN_OBJECTION_REASON_REQUIRED: '异议原因必填',
  RULE_INIT_REQUIRED: '系统尚未初始化',
  RATE_LIMITED: '操作过于频繁，请稍后再试',
  AI_DISABLED: 'AI 功能未启用',
  AI_PROVIDER_ERROR: 'AI 服务暂时不可用',
  INTERNAL_ERROR: '服务器内部错误',
};

/** 每个错误码对应的 HTTP 状态码（依据 plan-core §8.3）。 */
export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  AUTH_UNAUTHENTICATED: 401,
  AUTH_INVALID_CREDENTIALS: 401,
  AUTH_LOCKED: 401,
  AUTH_PASSWORD_WEAK: 401,
  AUTH_MUST_CHANGE_PASSWORD: 401,
  PERM_FORBIDDEN: 403,
  PERM_SCOPE_DENIED: 403,
  PERM_SELF_REVIEW: 403,
  NOT_FOUND: 404,
  CONFLICT_DUPLICATE: 409,
  CONFLICT_CLAIMED: 409,
  CONFLICT_VERSION: 409,
  CONFLICT_ROLE_IN_USE: 409,
  CONFLICT_ROLE_HAS_HISTORY: 409,
  FILE_TOO_LARGE: 413,
  FILE_TYPE_NOT_ALLOWED: 415,
  RULE_DOD_REQUIRED: 422,
  RULE_EVIDENCE_TOO_SHORT: 422,
  RULE_EVIDENCE_INCOMPLETE: 422,
  RULE_EVIDENCE_LOCKED: 422,
  RULE_REASON_REQUIRED: 422,
  RULE_CYCLE_REASON_TOO_SHORT: 422,
  RULE_CYCLE_LIMIT_REACHED: 422,
  RULE_CYCLE_LOCKED: 422,
  RULE_CYCLE_EXTENSION_TOO_LONG: 422,
  RULE_CYCLE_APPROVER_INVALID: 422,
  RULE_CYCLE_SELF_ADJUST: 422,
  RULE_TASK_STATE_INVALID: 422,
  RULE_SUPPORT_EVIDENCE_REQUIRED: 422,
  RULE_SUPPORT_CONFIRM_WINDOW_CLOSED: 422,
  RULE_SUPPORT_REOPEN_WINDOW_CLOSED: 422,
  RULE_SUPPORT_DUPLICATE: 422,
  RULE_SUPPORT_ALREADY_CONVERTED: 422,
  RULE_SUGGESTION_CANNOT_IGNORE: 422,
  RULE_PERIOD_LOCKED: 422,
  RULE_SETTLEMENT_PUBLISHED: 422,
  RULE_APPEAL_WINDOW_CLOSED: 422,
  RULE_LAST_BOSS: 422,
  RULE_ROLE_IMMUTABLE: 422,
  RULE_PLAN_NOT_CONFIRMED: 422,
  RULE_PLAN_VALIDATION_FAILED: 422,
  RULE_PLAN_ALREADY_LOCKED: 422,
  RULE_PLAN_OBJECTION_REASON_REQUIRED: 422,
  RULE_INIT_REQUIRED: 422,
  RATE_LIMITED: 429,
  AI_DISABLED: 503,
  AI_PROVIDER_ERROR: 503,
  INTERNAL_ERROR: 500,
};

~~~

### apps/api/src/modules/audit/audit.service.ts
~~~
import { Injectable } from '@nestjs/common';

import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

/** 审计日志写入条目。 */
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

/** 敏感字段名（不区分大小写，递归匹配对象键名）。 */
const SENSITIVE_FIELDS = [
  'password',
  'passwordhash',
  'apikey',
  'apikeyciphertext',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
] as const;

const INSERT_AUDIT_SQL = `
  INSERT INTO audit_log
    (actor_id, action, target_type, target_id, before, after, reason, result, request_id)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9)
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 审计服务：在业务事务内写入审计日志。
 * 敏感字段在写入前脱敏为 '***'。
 */
@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  /**
   * 写入一条审计日志。
   * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
   */
  async write(entry: AuditEntry, q?: Queryable): Promise<void> {
    const queryable = q ?? this.db;
    const before = this.stringifyJsonb(this.redact(entry.before));
    const after = this.stringifyJsonb(this.redact(entry.after));

    await queryable.query(INSERT_AUDIT_SQL, [
      entry.actorId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      before,
      after,
      entry.reason ?? null,
      entry.result ?? null,
      entry.requestId ?? null,
    ]);
  }

  /**
   * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
   */
  private redact(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redact(item));
    }

    if (isRecord(value)) {
      const result: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const normalizedKey = key.toLowerCase();
        result[key] = SENSITIVE_FIELDS.includes(
          normalizedKey as (typeof SENSITIVE_FIELDS)[number],
        )
          ? '***'
          : this.redact(item);
      }
      return result;
    }

    return value;
  }

  private stringifyJsonb(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    return JSON.stringify(value);
  }
}

~~~

### apps/api/src/modules/cycle-change/cycle-change.repository.ts
~~~
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface CycleTaskRow {
  id: number;
  owner_id: number;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  is_cross_month: boolean;
  period_id: number;
  fixed_points: number;
}

export interface CycleRequestRow {
  id: number;
  task_id: number;
  applicant_id: number;
  approver_id: number | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  count_no: number;
  before: { startDate: string; dueDate: string; planDays: number };
  after: {
    startDate: string;
    dueDate: string;
    planDays: number;
    monthAlloc?: Array<{ month: string; planDays: number }>;
  };
  decided_at: Date | null;
  created_at: Date;
}

export interface MonthAllocRow {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

const TASK_COLUMNS = `
  id, owner_id, status, start_date, due_date, plan_days, is_cross_month,
  period_id, fixed_points
`;

const FIND_TASK_FOR_UPDATE_SQL = `
  SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
   FOR UPDATE
`;

const FIND_TASK_SQL = `
  SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
`;

const COUNT_REQUESTS_SQL = `
  SELECT count(*)::int AS count
    FROM cycle_change_request
   WHERE task_id = $1
`;

const COUNT_PENDING_SQL = `
  SELECT count(*)::int AS count
    FROM cycle_change_request
   WHERE task_id = $1
     AND status = 'pending'
`;

const INSERT_REQUEST_SQL = `
  INSERT INTO cycle_change_request
    (task_id, applicant_id, approver_id, before, after, reason, status,
     count_no, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4::jsonb, $5::jsonb, $6, 'pending', $7, $8, $8)
  RETURNING id, task_id, applicant_id, approver_id, reason, status, count_no,
            before, after, decided_at, created_at
`;

const FIND_REQUEST_SQL = `
  SELECT id, task_id, applicant_id, approver_id, reason, status, count_no,
         before, after, decided_at, created_at
    FROM cycle_change_request
   WHERE id = $1
`;

const LOCK_REQUEST_SQL = `
  SELECT id, task_id, applicant_id, approver_id, reason, status, count_no,
         before, after, decided_at, created_at
    FROM cycle_change_request
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_REQUEST_SQL = `
  UPDATE cycle_change_request
     SET status = $2,
         approver_id = COALESCE($3, approver_id),
         decided_at = $4,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'cycle_change', $3::jsonb, $4::jsonb, $5, $6)
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         plan_days = $4,
         updated_at = $5
   WHERE id = $1
`;

const DELETE_ALLOCS_SQL = `
  DELETE FROM task_month_alloc
   WHERE task_id = $1
`;

const INSERT_ALLOC_SQL = `
  INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
  VALUES ($1, $2, $3, $4)
`;

const FIND_ALLOCS_SQL = `
  SELECT month, plan_days, prepaid_points
    FROM task_month_alloc
   WHERE task_id = $1
   ORDER BY month
`;

const ROLE_CODES_SQL = `
  SELECT DISTINCT r.code
    FROM (
           SELECT ur.role_id FROM user_role ur WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id FROM app_user au
            WHERE au.id = $1 AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id
   WHERE r.is_active = true
`;

const FIND_APPROVER_SQL = `
  SELECT u.id
    FROM app_user u
    JOIN user_role ur ON ur.user_id = u.id
    JOIN role r ON r.id = ur.role_id
   WHERE r.code = $1
     AND u.status = 'active'
     AND u.id <> $2
   ORDER BY
     (u.org_unit_id = (SELECT org_unit_id FROM app_user WHERE id = $2)) DESC,
     u.id
   LIMIT 1
`;

const LIST_REQUESTS_BASE = `
  SELECT c.id, c.task_id, c.applicant_id, c.approver_id, c.reason, c.status,
         c.count_no, c.before, c.after, c.decided_at, c.created_at
    FROM cycle_change_request c
    JOIN task t ON t.id = c.task_id
`;

const PENDING_OVERDUE_SQL = `
  SELECT c.id, c.task_id, c.applicant_id, c.approver_id, c.reason, c.status,
         c.count_no, c.before, c.after, c.decided_at, c.created_at
    FROM cycle_change_request c
   WHERE c.status = 'pending'
     AND c.created_at < $1
   ORDER BY c.created_at
`;

@Injectable()
export class CycleChangeRepository {
  async findTaskForUpdate(
    q: Queryable,
    taskId: number,
  ): Promise<CycleTaskRow | null> {
    const result = await q.query<CycleTaskRow>(FIND_TASK_FOR_UPDATE_SQL, [
      taskId,
    ]);
    return result.rows[0] ?? null;
  }

  async findTask(q: Queryable, taskId: number): Promise<CycleTaskRow | null> {
    const result = await q.query<CycleTaskRow>(FIND_TASK_SQL, [taskId]);
    return result.rows[0] ?? null;
  }

  async countRequests(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_REQUESTS_SQL, [
      taskId,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async countPending(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_PENDING_SQL, [
      taskId,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async insertRequest(
    q: Queryable,
    input: {
      taskId: number;
      applicantId: number;
      approverId: number | null;
      before: unknown;
      after: unknown;
      reason: string;
      countNo: number;
      now: Date;
    },
  ): Promise<CycleRequestRow> {
    const result = await q.query<CycleRequestRow>(INSERT_REQUEST_SQL, [
      input.taskId,
      input.applicantId,
      input.approverId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.countNo,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建周期变更申请失败');
    }
    return row;
  }

  async findRequest(q: Queryable, id: number): Promise<CycleRequestRow | null> {
    const result = await q.query<CycleRequestRow>(FIND_REQUEST_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async lockRequest(q: Queryable, id: number): Promise<CycleRequestRow | null> {
    const result = await q.query<CycleRequestRow>(LOCK_REQUEST_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateRequestStatus(
    q: Queryable,
    id: number,
    status: 'approved' | 'rejected',
    approverId: number | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_REQUEST_SQL, [id, status, approverId, now]);
  }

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

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    planDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [
      taskId,
      startDate,
      dueDate,
      planDays,
      now,
    ]);
  }

  async replaceMonthAlloc(
    q: Queryable,
    taskId: number,
    allocs: Array<{ month: string; planDays: number; prepaidPoints: number }>,
  ): Promise<void> {
    await q.query(DELETE_ALLOCS_SQL, [taskId]);
    for (const alloc of allocs) {
      await q.query(INSERT_ALLOC_SQL, [
        taskId,
        alloc.month,
        alloc.planDays,
        alloc.prepaidPoints,
      ]);
    }
  }

  async findMonthAlloc(q: Queryable, taskId: number): Promise<MonthAllocRow[]> {
    const result = await q.query<MonthAllocRow>(FIND_ALLOCS_SQL, [taskId]);
    return result.rows;
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findApprover(
    q: Queryable,
    roleCode: string,
    excludeUserId: number,
  ): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_APPROVER_SQL, [
      roleCode,
      excludeUserId,
    ]);
    return result.rows[0]?.id ?? null;
  }

  async listRequests(
    q: Queryable,
    ctx: ScopeContext,
    filter: { page: number; pageSize: number; status?: string; taskId?: number },
  ): Promise<{ items: CycleRequestRow[]; total: number }> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 't.owner_id',
        groupCol: 't.owner_id',
        teamCol: 't.owner_id',
      },
      1,
    );
    const params: unknown[] = [...scope.params];
    const conditions = [scope.sql];

    if (filter.status) {
      conditions.push(`c.status = $${params.push(filter.status)}`);
    }
    if (filter.taskId) {
      conditions.push(`c.task_id = $${params.push(filter.taskId)}`);
    }

    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM cycle_change_request c
         JOIN task t ON t.id = c.task_id
        WHERE ${conditions.join(' AND ')}`,
      [...params],
    );

    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;

    const itemsResult = await q.query<CycleRequestRow>(
      `${LIST_REQUESTS_BASE}
        WHERE ${conditions.join(' AND ')}
        ORDER BY c.created_at DESC, c.id DESC
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );

    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async findRequestScoped(
    q: Queryable,
    id: number,
    ctx: ScopeContext,
  ): Promise<CycleRequestRow | null> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 't.owner_id',
        groupCol: 't.owner_id',
        teamCol: 't.owner_id',
      },
      2,
    );
    const result = await q.query<CycleRequestRow>(
      `${LIST_REQUESTS_BASE} WHERE c.id = $1 AND ${scope.sql}`,
      [id, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async pendingOverdue(
    q: Queryable,
    before: Date,
  ): Promise<CycleRequestRow[]> {
    const result = await q.query<CycleRequestRow>(PENDING_OVERDUE_SQL, [
      before,
    ]);
    return result.rows;
  }
}

~~~

### apps/api/test/support-handler-only.spec.ts
~~~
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

let salesId!: number;
let engineerId!: number;
let engineer2Id!: number;
let managerId!: number;

const SALES = 'handler_sales';
const ENGINEER = 'handler_engineer_a';
const ENGINEER2 = 'handler_engineer_b';
const MANAGER = 'handler_manager';
const MONTH = new Date().toISOString().slice(0, 7);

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

async function createTicket(
  customer = '客户',
  issue = `问题-${Math.random()}`,
): Promise<number> {
  const res = await inject('POST', '/api/support/tickets', salesId, SALES, {
    customer,
    model: 'M1',
    fw_version: '1.0.0',
    issue,
    repro: '复现步骤',
    expected_at: new Date(Date.now() + 86400_000).toISOString(),
    contact: '联系人 13800000000',
    priority: 'P2',
    tier: 'S1',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number }>().id;
}

async function claim(ticketId: number): Promise<void> {
  const res = await inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    engineerId,
    ENGINEER,
    { to: 'claimed' },
  );
  expect(res.statusCode).toBe(200);
}

async function transition(
  ticketId: number,
  userId: number,
  username: string,
  to: string,
) {
  return inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    userId,
    username,
    { to },
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'support.create',
    'support.view',
    'support.claim',
    'support.assign',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const salesRole = await seedRole('sales_ops', 'related');
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');

  await grant(salesRole, 'support.create');
  await grant(salesRole, 'support.view');

  for (const roleId of [engineerRole]) {
    await grant(roleId, 'support.view');
    await grant(roleId, 'support.claim');
  }

  await grant(managerRole, 'support.view');
  await grant(managerRole, 'support.assign');
  await grant(managerRole, 'support.claim');

  salesId = await insertUser(SALES, salesRole);
  engineerId = await insertUser(ENGINEER, engineerRole);
  engineer2Id = await insertUser(ENGINEER2, engineerRole);
  managerId = await insertUser(MANAGER, managerRole);

  await db.pool.query(
    `INSERT INTO period (month, status) VALUES ($1, 'active')`,
    [MONTH],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support handler only', () => {
  it('工程师 A 认领并开始处理成功', async () => {
    const ticketId = await createTicket('客户 HA', '工程师A开始处理问题');
    await claim(ticketId);

    const res = await transition(ticketId, engineerId, ENGINEER, 'processing');
    expect(res.statusCode).toBe(200);

    const row = await db.pool.query<{ status: string; assignee_id: number }>(
      `SELECT status, assignee_id FROM support_ticket WHERE id = $1`,
      [ticketId],
    );
    expect(row.rows[0]).toMatchObject({
      status: 'IN_PROGRESS',
      assignee_id: engineerId,
    });
  });

  it('同样有 support.claim 的工程师 B 对 A 的单开始处理返回 403', async () => {
    const ticketId = await createTicket('客户 HB', 'B 开始处理被拒问题');
    await claim(ticketId);

    const res = await transition(ticketId, engineer2Id, ENGINEER2, 'processing');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('有 support.assign 的组长对 A 的单开始处理返回 403', async () => {
    const ticketId = await createTicket('客户 HC', '组长开始处理被拒问题');
    await claim(ticketId);

    const res = await transition(ticketId, managerId, MANAGER, 'processing');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('B 对 A 处理中的单提交证据返回 403', async () => {
    const ticketId = await createTicket('客户 HD', 'B 交证据被拒问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineer2Id,
      ENGINEER2,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长（support.assign）提交证据返回 403', async () => {
    const ticketId = await createTicket('客户 HE', '组长交证据被拒问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      managerId,
      MANAGER,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('A 提交证据成功进入 pending_rd_acceptance', async () => {
    const ticketId = await createTicket('客户 HF', 'A 交证据成功问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '电源故障', action: '更换电源', verification: '连续运行 24h' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('pending_rd_acceptance');

    const row = await db.pool.query<{
      status: string;
      root_cause: string;
    }>(`SELECT status, root_cause FROM support_ticket WHERE id = $1`, [ticketId]);
    expect(row.rows[0]).toMatchObject({
      status: 'PENDING_DEV_ACCEPT',
      root_cause: '电源故障',
    });
  });

  it('非处理中状态提交证据返回 422 RULE_TASK_STATE_INVALID', async () => {
    const ticketId = await createTicket('客户 HG', '非处理中交证据问题');
    await claim(ticketId);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});

~~~

### docs/requirements.md
~~~
# 需求理解（requirements.md）

> 项目：研发工作台 · 月度工作与积分管理（英文名 rd-workbench）　状态：草稿，待用户确认　版本：v0.1　日期：2026-12-11
> 来源：① 管理手册 V6.1 最终版（`docs/source/管理手册V6.1.md`，1386 行，**需求权威来源**）；② 老板开发要求（`docs/source/老板开发要求.txt` + 两张截图）；③ UI 原型（`docs/source/rd-workbench-prototype.html`，界面与交互照它做，数据不照搬）。
> 标注：`[原文 §x]` 手册/老板文档明确给出（§ 为手册章节）｜`[原型]` 仅原型有、手册没写｜`[建议]` 总管补充的默认，用户可否决｜`[待确认 Qxx]` 见 open-questions.md，确认前不得开发该点。
> 规则编号：`R-<模块>-<序号>`，后面任务卡、测试用例、接口都引用这个编号。

---

## 0. 已拍板的技术决策（用户已确认，不再是问题）

| 项 | 决定 | 来源 |
|---|---|---|
| 后端 | NestJS（Fastify 内核），单体应用 | 用户拍板；老板截图一致 |
| 数据库 | PostgreSQL 18，**直接写 SQL，不用 Prisma 等 ORM** | 用户拍板；老板要求「不要 Prisma，直接操作数据库」 |
| 前端 | Vue 3 + TypeScript + Vite；图表 ECharts；甘特图 frappe-gantt | 老板截图 |
| 定时任务 | pg-boss（以 PostgreSQL 为队列） | 老板截图 |
| 文件存储 | 本地目录 `/www/devman/uploads` | 老板截图 |
| 服务器 | NGINX + PostgreSQL 18；真实可部署 | 老板文档 |
| 测试 | 必须自带测试 | 老板文档 |
| 角色切换 | 去掉原型右上角「视角」切换，改为登录不同账号 | 老板文档 |
| 项目名 | 中文「研发工作台」，英文 `rd-workbench` | 用户拍板 |

> 与之前规范草稿里默认的「Vue 3 + Hono + MySQL」不同，本项目以老板要求为准；monorepo 目录、分层（routes→services→repositories→db）、OpenAPI 做接口契约这些工作方式沿用。

---

## 1. 背景、目标与非目标

**背景** `[原文 §1.1]`：研发部当前 8 人，1～2 年内扩到约 15 人；硬件、ARM 嵌入式 Linux、x86 Windows/BIOS；客户支持随时插入，内容工作容易被研发挤掉。

**要解决的问题** `[原文 §1.2]`：工作量不透明；研发与内容失衡；支持插单打乱计划；管理成本高；评分主观争议多；只做容易的任务刷分；跨月任务算不清；工程师不知道自己差什么；角色/规则不灵活。

**目标** `[原文 §1.3]`：①工作量可见；②A 核心专业是主战场；③每人每月有底线产出（C≥4、D=3）；④计划有弹性；⑤低管理成本（经理 8～9 小时/月，工程师每周 15～20 分钟）；⑥可扩展到 15 人；⑦规则可配置但不随意（版本化、下月生效、不追溯）。

**本次练手系统的交付目标** `[原文 老板文档]`：每人用 AI 编程做出一套，达到原型效果，**真实可部署**，3 天内完成，开发后自建测试。

**成功标准（可检查）** `[建议]`：
- SC-01 五个默认角色分别登录后，菜单、数据范围、按钮与 pages.md 一致；越权访问返回 403 并回到工作台。
- SC-02 手册 §6.3、§8.1、§15.3、§15.4 的示例数字，系统计算结果与手册一致（见本文第 20 节测试向量，全部自动化）。
- SC-03 一个完整月度闭环可在系统里跑通：建计划→确认→锁定→执行→提交证据→验收→生成结算草稿→发布→申诉。
- SC-04 在 NGINX + PostgreSQL 18 的干净服务器上，按部署文档一步步操作能启动并登录。
- SC-05 `lint`、`typecheck`、`test`、`build` 四项检查全绿。

**非目标（明确不做）** `[原文 §1.5]`：不挂钩工资/奖金/绩效系数/调休；不做精细打卡/加班计算；不做公开个人排名/末位淘汰/强制分布；**不做 AI 自动评分/自动验收**；不做完整项目排期引擎（无关键路径、资源自动平衡；项目内仅 FS 前置、插入延期、手工拖拽）；不做五级等级/校准/B-C 超额 50%/正式 SLA 矩阵；不做客户自助门户/外部工单系统。

---

## 2. 术语（同一概念只用一个词）

| 术语 | 定义 | 来源 |
|---|---|---|
| A / B / C / D / W4 | A=核心专业研发交付；B=客户支持；C=技术文档；D=社区互动；W4=协作运营（非计分，只占容量） | §3.1 |
| 固定分 | 工作类型预设的分值，同一类型谁做都一样 | §5.1.1 |
| DoD | 完成定义：交付物+验收标准+证据要求；没有 DoD 不计分 | §5.1.1，§15.6 |
| 开发周期 | 开始日期+截止日期+计划人天+跨月各月计划人天 D_m；任务生效即锁定 | §9.3 |
| 考核月 | 以自然月为单位的月度周期（本文假设=自然月，Q08/Q28） | §3.3 |
| 二值验收 | 通过=100%，不通过=0% | §0，§7.2 |
| 两档反馈 | 正常 / 关注（「异常」档手册自己标注需补设计，本期不做） | §8.2 |
| 实时分数四层 | 已结算 settled / 已确认 confirmed / 待确认 pending / 预计上限 estimated_max | §8.3 |
| KPI 角色 | 能力评价档位（初/中/高级），**不是权限角色** | §3.7 |
| 建议规则 | 系统设置里的「结构化条件+提示词+输出约束」，AI 与规则回退共用 | §8.4 |
| 团队池 | C 文档选题池，全团队共享配额 | §5.3.1 |
| RuleVersion | 规则版本，按生效月生效，不追溯 | §12.5 |

称谓统一：BOSS（总经理）、研发经理、研发组长、工程师、销售；文中「经理」=研发经理 `[原文 §15.6]`。

---

## 3. 角色与权限模型（模块 ROLE）

### 3.1 五个默认角色 `[原文 §2.1–2.6]`

| 角色 | 代码 | 数据范围 | 核心动作 | 不能做 |
|---|---|---|---|---|
| BOSS | boss | 全部 all | 全权限；管理用户/角色/规则/工作类型；解锁结算；直接调整任何任务周期；复核争议 | 修改已发布结算只能生成新版本，不物理覆盖；自审必须标「例外自审」+审计 |
| 研发经理 | manager | 本团队 team | 编制/锁定计划、分派、验收、异常记录、发布结算、处理申诉、审批/直接调整周期 | 不能月中改规则；不能自审；不能公开排名；不能口头改截止日期 |
| 研发组长 | group_leader | 本组 group | 组内任务分配、评审、验收、周期变更审批；可兼工程师 | 不能改全局分值/参数/角色权限；不能跨组；不能发布结算；不能审经理任务；自己任务由经理验收 |
| 工程师 | engineer | 本人 self | 确认计划、更新任务、登记支持/文档/社区、提交验收、申请周期调整、看自己分数、申诉 | 不能验收自己的任务；不能看他人分数；不能直接改自己任务的开发周期 |
| 销售 | sales_ops | 本人相关 related | 提交支持单、提交内容需求、确认客户结果、确认发布 | 不看任何个人分数；不能自行定义 P0/P1；不看团队任务/验收/结算 |

- R-ROLE-01 研发组长、研发经理**不脱产**：保留「我的计划与任务/我的积分与结算/工作建议」等个人菜单，自己也有 A/B/C/D `[原文 §2.7]`。
- R-ROLE-02 BOSS 角色不可变（`is_immutable=true`），权限不能编辑/移除；其余 4 个默认角色可改权限并「恢复默认」；5 个默认角色不能删除 `[原文 §2.7，§12.1]`。
- R-ROLE-03 BOSS 可新建/修改/停用自定义角色（代码、名称、说明、数据范围、功能权限、字段权限）；有在岗用户不能删，有历史数据只能停用并保留快照 `[原文 §2.7]`。
- R-ROLE-04 一人可有一个主角色+多个附加角色；**功能权限取并集，数据范围取最大，字段级隐私规则优先**；菜单与工作台面板取所有角色并集并去重 `[原文 §2.7，§12.2]`。
- R-ROLE-05 用户有效权限 = 角色并集 + 个人授予 − 个人移除，**个人移除优先**；恢复默认=删除个人覆盖；角色变更不冲掉个人覆盖，个人覆盖不写回角色模板 `[原文 §2.7]`。
- R-ROLE-06 数据范围默认取角色最大，可按用户单独覆盖为 self/group/team/related/all；覆盖到 team/all 需二次确认+原因+审计；BOSS 不可覆盖 `[原文 §12.2]`。
- R-ROLE-07 个人权限不能绕过硬规则：`role.manage`/`config.admin`/`score.view.*` 不可个人授予；`score.adjust` 个人授予仅限默认研发组长/研发经理/BOSS `[原文 §12.2]`。
- R-ROLE-08 个人分数查看默认仅研发组长（本组）、研发经理（团队）、BOSS（全部）；BOSS 可向自定义角色授予只读 score.view.group/team（二次确认+审计，销售不可）；`score.view.all` 仅 BOSS `[原文 §2.7]`。
- R-ROLE-09 调分 `score.adjust` 默认研发经理/BOSS；研发组长默认无，BOSS 可授予（二次确认+审计）`[原文 §2.7]`。
- R-ROLE-10 始终保留至少 1 名活跃 BOSS：不能移除/停用最后一个 BOSS，不能停用自己；离职/转岗先指定接任 BOSS 并转交任务、角色、项目 PM/成员，再停用 `[原文 §2.7]`。
- R-ROLE-11 角色变更立即生效并留审计，不影响已发布结算的历史结果 `[原文 §2.7]`。
- R-ROLE-12 内容需求评估/指派/认领权限码 `content.request.review/assign/claim`，可在角色模板、用户个人权限、系统设置「内容需求流程」三处配置；按钮按有效权限显示；BOSS 始终全权限 `[原文 §2.7，§5.3.4]`。默认：评估=研发经理；指派=研发经理/研发组长；认领=工程师/研发组长/研发经理。
- R-ROLE-13 原型的权限编码体系（菜单 key+动作 key+9 个字段权限）与手册权限码不一致，编码方案见 Q19，默认以原型 key 体系为主并补手册码映射。`[待确认 Q19]`

### 3.2 自审与抽查限制 `[原文 §2.8，§7.3，§12.3]`

- R-ROLE-20 除 BOSS「例外自审」（标记+审计）外，任何角色不能验收/抽查自己的任务或 D 记录。
- R-ROLE-21 谁验收谁：组长的任务→研发经理；经理的任务→BOSS 或指定同级经理；BOSS 的任务→经理/同级/BOSS 指定人；研发组长不能审经理的任务；经理可审组长/工程师；跨组需经理授权。
- R-ROLE-22 批量验收/抽查（含 D）自动排除「负责人=审核人」，并提示排除数量。
- R-ROLE-23 周期变更同样禁止自批：直属上级审批；自己的任务不出现在自己的审批队列；批量改期/插单一键确认自动排除自己的任务。
- R-ROLE-24 验收/评价由组长/经理/BOSS 任一首个处理即生效，其他人只读，不逐级审批；结算前经理可重开，BOSS 可覆盖 `[原文 §7.4]`。

### 3.3 字段权限 `[原文 §12.2；原型 FIELD_PERMISSIONS]`

个人分数、客户联系方式、证据附件、审计日志为敏感字段；原型把字段权限落成 9 项：score.self（锁定仅本人）、score.team、score.adjust（敏感）、export.personal、export.team、audit.view（仅 BOSS）、role.manage（仅 BOSS）、backup.restore（仅 BOSS）、settings.ai（仅 BOSS）。导出/查看个人明细必须写日志 `[原文 §2.5]`。

---

## 4. 月度周期与时间线（模块 CYCLE）

| 阶段 | 时间 | 动作 | 来源 |
|---|---|---|---|
| 计划准备 | 上月最后 3 个工作日 | 经理复盘跨月任务、支持量、C 缺口 | §3.3 |
| 计划编制 | 本月第 1 个工作日 | 团队计划会（任务直接在系统创建）；经理/组长编制 | §3.3，§4.1 |
| 计划确认 | 第 1～2 个工作日 | 工程师 1 个工作日内确认/异议；经理 1 个工作日内处理 | §4.4 |
| 锁定 | 第 2 个工作日 | 经理锁定；工程师未确认则**锁定日 18:00 自动锁定**，记录「超时自动锁定」 | §4.1，§4.4 |
| 执行 | 锁定～当月最后 1 个工作日 | 任务、支持、C/D、插单、周期变更、实时分数、建议提醒 | §3.3 |
| 证据截止 | 当月最后 1 个工作日 18:00 | 工程师补证据；迟交当期 0 分，下月经经理确认后补记/按跨月处理 | §7.1 |
| 验收 | 次月第 1～3 个工作日 18:00 | 关键任务全验、常规 20% 抽检；未抽中到截止自动通过 | §7.4 |
| 结算 | 次月第 4～5 个工作日（第 5 个工作日 18:00 前发布） | 生成草稿、异常记录、两档、发布 | §3.3，§7.4 |
| 申诉 | 发布后 3 个工作日 | 首个有权人 2 个工作日内处理，超时提醒/升级 BOSS | §10.2 |
| 归档 | 申诉期结束 | 结算关闭，只读 | §3.3 |

- R-CYCLE-01 所有「工作日」判断来自系统工作日历（节假日/调休）`[原文 §3.5，§12.6]`；日历是 P0 数据。
- R-CYCLE-02 计划锁定即任务生效并锁定开发周期；锁定后不以「当时没说」翻旧账；变更走变更日志 `[原文 §4.4]`。
- R-CYCLE-03 **与原型冲突**：原型把「验收」放在当月 11.26–30、「结算」12.01–02、申诉窗口 7 天，手册是上面这张表。默认以手册为准，窗口天数做成可配置参数。`[待确认 Q08]`

---

## 5. 目标、分值与参数（模块 SCORE-CFG）

### 5.1 固定分值表（19 个默认工作类型）`[原文 §15.2，§12.6]`

| 代码 | 类型 | 类别 | 固定分 | 默认人天 | 验收 |
|---|---|---|---:|---|---|
| A_S | 小任务 | A | 7 | 1.0 | 常规抽检 20% |
| A_M | 中任务 | A | 13 | 2.0 | 常规抽检 20% |
| A_L | 大任务（含超大任务、项目支持转 A） | A | 20 | 3.0～4.0 | 全验 |
| B_S1 | S1 | B | 3 | 0.5 | 抽检 20% |
| B_S2 | S2 | B | 7 | 1.0 | 抽检 20% |
| B_S2L | S2L | B | 13 | 2.0 | 全验 |
| C_TUTORIAL 教程 | C | | 8 | 1.5 | 全验（长文档） |
| C_DEEP 深度文章 | C | | 10 | 1.5 | 全验（长文档） |
| C_EXAMPLE 示例工程 | C | | 8 | 1.5 | 全验（长文档） |
| C_WIKI | C | | 4 | 0.5～1.0 | 抽检 20% |
| C_FAQ | C | | 2 | 0.5 | 抽检 20% |
| C_TROUBLE 排障指南 | C | | 6 | 1.0 | 全验（长文档） |
| C_VIDEO 视频 | C | | 8 | 1.5 | 全验 |
| C_CASE 客户案例 | C | | 6 | 1.0 | 全验（长文档） |
| C_TEST 测试报告 | C | | 5 | 1.0 | 全验 |
| C_TOOL 工具/脚本 | C | | 5 | 1.0 | 全验 |
| C_MAINT 内容维护 | C | | 2 | 0.5 | 全验 |
| C_SHARE 内部分享 | C | | 3 | 0.5 | 全验 |
| D_COMMUNITY | D | | 3 | 按最低量 | 抽查 1 条/人 |

- R-CFG-01 BOSS 可新增/修改/停用工作类型与分值；系统/默认类型只能停用；自定义未被引用才可删除；历史任务保存 `work_type_snapshot`，修改只影响未来任务 `[原文 §12.5]`。
- R-CFG-02 项目支持（B 转 A）按 A-L 20 分，**不设独立类型** `[原文 §3.4]`。
- R-CFG-03 **与原型冲突**：原型只有 9 个工作类型（研发交付/大/小、客户支持、技术文档/长文档、社区互动、协作运营、专项支持 B2），C 类没有 12 种。默认按手册 19 种。`[待确认 Q11]`

### 5.2 目标与最低线 `[原文 §3.4，§4.5，§12.6]`

| 项目 | 默认 | 说明 |
|---|---|---|
| A 目标 | 工程师 45、研发组长 40、研发经理 40、新人 30（前 3 个月）；BOSS/销售不设 | 按角色在系统设置配置；因新人/请假/支持激增/攻坚可调整，需填原因，不追溯已结算月 |
| A 任务数量 | 建议 3～5 项（管理角色 2～4） | 系统警告，不硬阻断；0 项阻断（免考核除外） |
| B | 目标 15，最低 5，不封顶 | 档位分 S1=3/S2=7/S2L=13 |
| C | 团队池人均 4～6（默认 5），个人最低 4，长文档 1～2 篇/月（默认 1） | |
| D | 固定 3 分 | 3 条有效互动或 1 个技术主题 |
| 总分 | 不封顶，最低 0，无 Bonus，无绩效系数 | 不设「个人总分目标 103」 |

- R-CFG-10 **与原型冲突**：原型参数「管理角色 A 目标=25」，手册是 40。默认 40。`[待确认 Q09]`
- R-CFG-11 参数表（抽检 20%、跨月 80/20、缓冲 10%、延期上限 5 天、周期变更 3 次、证据截止、验收/结算/申诉窗口、关注线等）全部按 RuleVersion 生效月存储 `[原文 §12.4–12.5]`。
- R-CFG-12 关键规则（A/B/C/D 目标、工作项分值、跨月比例、抽检比例）修改需二次确认+原因+BOSS 审批；有影响预览（哪些未来月份/用户/报表）；写审计（旧值/新值/原因/生效月/操作人/时间）`[原文 §12.5]`。默认下一考核月生效，不追溯已锁定计划/已发布结算。
- R-CFG-13 恢复默认模板生成新版本，不覆盖历史 `[原文 §12.5]`。

### 5.3 容量与缓冲 `[原文 §3.5]`

```text
标准容量     = round0.5(当月工作日 × 0.90)           // 21 天 → 19.0 人天
个人可用容量 = round0.5(标准容量 × 出勤调整系数)
计划负荷     = Σ(A 人天 + B 预计人天 + C 人天 + D 人天 + 非计分人天)
负荷率       = 计划负荷 / 个人可用容量
缓冲         = round0.5(个人可用容量 × 10%)          // 约 2.0 人天，每人独立、不跨月
```

- R-CAP-01 所有工作量以 0.5 人天为最小颗粒，输入按 0.5 步进；1 人天=8 小时；SLA/会议/管理时间仍按小时/分钟。
- R-CAP-02 周负荷 >110% 红色预警，经理调整；**连续两周 >110% 经理必须降载**；非计分工作上限月容量 15%，超过时经理可下调 A 目标（填原因）。
- R-CAP-03 **与原型冲突**：原型负荷关注线 85%/90%，演示容量 20 人天（=20 个工作日，没乘 0.9）。默认按手册公式和 110%。`[待确认 Q15]`

---

## 6. 项目与任务（模块 TASK / PROJECT）

### 6.1 任务

- R-TASK-01 任务字段：编号（类别前缀+序号，如 A-1132）、标题、所属项目（可无）、优先级、工作类型（快照）、固定分（快照）、负责人、开始/截止（0.5 天粒度）、计划人天、跨月各月 D_m、DoD（逐行，必填）、DoD 模板快照、进度 0–100、状态、证据版本、验收记录。`[原文 §3.6，§7.1，§12.5]`
- R-TASK-02 状态（原型）：未开始 todo / 进行中 active / 阻塞 blocked / 待验收 pending / 已验收 accepted / 已关闭 closed；逾期是派生标记不是状态。手册另有：驳回返工、取消、待确认草稿（跨组指派）。`[建议]` 完整状态机：`draft(待确认) → todo → active ⇄ blocked → pending → accepted`；`pending → rejected(返工回 active)`；任意未验收态可 `cancelled`（冲销预分）；已发布结算后不可改。
- R-TASK-03 优先级 P0–P3：P0 客户停线/量产阻断/重大质量安全/已承诺交付违约（30 分钟内确认）；P1 重点客户/版本发布/重要适配（当天响应，1 个工作日给方案）；P2 产品功能/硬件改版/驱动工具（本周推进）；P3 文档/WIKI/社区/内部改进/技术债（本月完成）。P0/P1 由经理确认，销售不能自行定义 `[原文 §5.1.3]`。**原型只有「普通/紧急」`[待确认 Q14]`**。
- R-TASK-04 WIP：同时进行中的 A 任务+C 主题 ≤2（P0 除外），超 2 项警告，超 3 项需经理确认 `[原文 §5.1.4]`。
- R-TASK-05 进度：工程师每周一更新；3 天未更新提醒，7 天经理介入；阻塞必须写原因和跟进日 `[原文 §5.1.4]`。
- R-TASK-06 工程师可自建 C/D/缺陷/改进任务，需研发经理/组长确认 `[原文 §2.2]`；创建任务不自动计分，只有验收通过才进入本月确认 `[原型]`。
- R-TASK-07 实时分显示规则：任务卡「进行中 最多 +13｜待验收 +13（待确认）｜已验收 +13（已确认）」；跨月任务「已预分 9.6｜本月预计 +6.4｜验收后 +4」`[原文 §8.3]`。

### 6.2 开发周期锁定与变更 `[原文 §9.3，§1.4 原则 9]`

- R-CYCLE-10 任务生效（计划锁定/插单确认/自建确认）即锁定开始/截止/计划人天/跨月分摊；负责人不能自改。
- R-CYCLE-11 负责人在任务未提交验收前可申请变更：填变更前后值、原因 **≥20 字**、影响预览；**每任务最多 3 次（驳回也计数）**；截止顺延每次 1～5 个工作日；同一任务同时仅一条待审批；验收/取消/结算后不能申请。
- R-CYCLE-12 审批：工程师→研发组长（无组长→研发经理）；组长→经理；经理→BOSS；审批人≠负责人；批准写变更日志；拒绝则不变；BOSS 可复核覆盖。超时 2 个工作日提醒审批人+BOSS。
- R-CYCLE-13 上级可直接调整下属任务周期（原因+影响预览+通知负责人+变更日志）；自己的任务必须走申请；BOSS 自任务可直接调整（原因+审计）。
- R-CYCLE-14 系统级联（前置任务/插入宿主/项目暂停恢复）导致的日期重算不走审批，自动处理并留痕；已发布结算月份的 D_m 不追溯，需 BOSS 解锁。
- R-CYCLE-15 延期不改变任务分，不抹掉已发生的逾期记录；P0/P1/固定承诺不自动延期。

### 6.3 项目 `[原文 §3.6]`

- R-PRJ-01 项目是 A 任务的集合，本身不计分；字段：名称、编号、描述、难度 S/M/L/XL、交付 DoD（每行一条）、PM、成员、优先级、状态；计划/实际周期由任务自动算；难度/优先级只用于筛选排序。
- R-PRJ-02 权限：建项目需 project.create；全局 project.manage 管所有项目；**本项目 PM 自动获得本项目 project.manage**（工程师当 PM 同样）。
- R-PRJ-03 成员可看项目全貌/任务/任务分/甘特/里程碑/附件，但不能看他人个人总分/结算；观察者与非成员的直属组长/经理只读且不显示任务分；成员/观察者仅限研发角色，**销售不得加入项目**，只能通过支持单看关联项目支持的有限状态。
- R-PRJ-04 管理权限者（PM/经理/BOSS）可管理成员、新建/编辑/删除/复制项目任务并指派；单项目未取消任务（含插入）≤50；有未取消任务的成员不能直接移除；PM 转交：新 PM 必须是成员或自动入组，旧 PM 降为成员。
- R-PRJ-05 项目有效进度 = Σ(任务有效进度×任务分)/Σ(任务分)；任务有效进度：未验收=自报进度，验收通过=100，驳回=0；完成数=验收通过数/未取消任务总数；取消任务不计；无未取消任务时进度 0，此类项目不能完成只能取消（BOSS 特批需原因+审计）。
- R-PRJ-06 项目完成需所有未取消任务已验收，并逐项勾选交付 DoD；暂停/恢复/取消/重开填原因留记录；暂停期间项目与未完成任务只读，不计逾期/A 完成率/结算；恢复按暂停工作日顺延并重算 D_m；取消时未验收任务 0 分（预分冲销），已验收保留；完成后任务被申诉推翻则项目重开。
- R-PRJ-07 里程碑：接收状态（未开始/已提醒/已确认/已错过）与完成状态分离；到点提醒负责人+PM+成员；2 小时未确认重发、24 小时通知 PM；不影响任务分。
- R-PRJ-08 项目附件：成员可查看/下载，PM/经理/BOSS 可上传/删除；类型/大小限制、鉴权、审计（限制数值 Q07）。
- R-PRJ-09 前置条件（FS，同项目最多 1 个，0～5 工作日滞后）、插入属性（同项目同负责人宿主，最多 2 层，宿主有未完成插入任务不能验收）、甘特拖动规则、计划锁定后变更进入变更预览（手册 P-223，PM 发起，经理/BOSS 确认，PM 不能自确认）、跨组指派待确认草稿——手册写得很细，**原型没有对应界面**。`[待确认 Q18]` 默认放 P2。
- R-PRJ-10 **原型独有**：项目审核状态（待审核/审核退回/审核通过，需 project-review 权限，审核通过后才可新增项目任务）、已删除项目标签。`[原型]` 手册没有这一概念。`[待确认 Q18]`

---

## 7. 月度计划与校验（模块 PLAN）`[原文 §4]`

- R-PLAN-01 计划内容：A 任务（每项 DoD、人天、截止、优先级）；B 只列已知 P0/P1 和重点客户；C 从团队池认领 1～2 项；D 固定 3 分（3 条互动/1 主题/免做）；非计分工作只记人天；跨月任务标记并写月度里程碑/检查点（能拆则拆）。
- R-PLAN-02 计划校验：

| 校验 | 级别 | 规则 |
|---|---|---|
| DoD | **硬阻断** | 每项 A 任务必须有交付物/验收标准/证据要求 |
| A 任务数量 | 警告 | 建议 3～5；>5 警告；0 项阻断（免考核除外） |
| A 计划分 | 警告 | 接近 A 目标；低于目标 80% 提示「计划不足」 |
| A 目标 | 硬校验 | 工程师/组长/经理/新人 >0（免考核除外）；BOSS/销售不适用 |
| C 个人最低 | 警告 | 建议 ≥4，调整月按规则 |
| D 要求 | 硬校验 | 3 条互动/1 主题/免做（调整） |
| 非计分 | 警告 | ≤15% |
| 负荷 | 警告/阻断 | >110% 红色；连续 2 周 >110% 必须降载 |
| P0/P1 主责 | 硬校验 | 请假 >3 天、新人第 1 个月不得排 P0 主责 |
| C 主题 | 阻断 | 无主题不能保存；D 未设置阻断 |

- R-PLAN-03 工程师确认/异议：异议写「范围/时间/分值/依赖/负荷」+理由；经理接受/部分接受/拒绝并说明；锁定后走变更日志不直接改计划（原型有「待确认补充」「变更记录」）。
- R-PLAN-04 特殊月调整 `[原文 §4.5]`：

| 场景 | A 目标 | A 任务 | C 最低 | D |
|---|---|---|---|---|
| 请假 ≤3 天 | 按容量下调 | 上限减 1 | 3 | 可免 |
| 请假 >3 天 | 按可用工作日比例 | 简化 1～3 项 | 2 | 可免 |
| 新人第 1 个月 | 30 | 2 项 | 2 | 可免 |
| 新人第 2 个月 | 30 | 3 项 | 3 | 3 |
| 新人第 3 个月 | 30 | 3～4 项 | 4 | 3 |
| 新人第 4 个月起 | 45 | 3～5 项 | 4 | 3 |
| 攻坚月/支持激增月 | 不变 | 3～5 项 | 3 | 3 |
| 整月请假/免考核 | 0 | 0 | 免 | 免 |

  调整不改变默认目标，记录原因，不追溯已结算月；新人/请假/支持激增月不自动触发关注。原型没有这类设置界面，只在演示数据里写了「新人保护期」。`[待确认 Q23]`

---

## 8. A 核心专业（模块 A）`[原文 §5.1]`

- R-A-01 任务级别 S/M/L → 固定分 7/13/20，默认人天 1.0/2.0/3.0～4.0；超大任务拆子任务仍按 L 计；项目支持转 A 按 20 分、3.0 人天+，关联支持单。
- R-A-02 A 完成率 = A 任务实得分 ÷ max(A 计划分, A 目标)，<60% 关注；A 占比 = A 任务实得分 ÷ 个人总分，<50% 关注；A 计划分含跨月当月分摊；A 计划分 <A 目标 80% 提示「计划不足」。触发只做复盘/沟通，**不扣分**；连续 2 个月触发→经理复盘。
- R-A-03 质量/协作**不单独计分**：质量看验收通过/不通过；协作问题走异常记录（需催促、风险滞后、记录缺失、推诿、不配合、隐瞒风险），事实 ≥20 字、关联任务/工单、发布前可撤销、发布后走申诉；**同一问题只处理一次**，不能既验收 0% 又记质量异常。

## 9. B 客户支持（模块 B）`[原文 §5.2]`

- R-B-01 统一问题池：客户、型号、版本、问题、优先级、负责人、状态、结论；论坛/Discord/销售群问题统一登记；每周 1 名支持主责（8 人阶段）；普通问题每天集中处理 1～2 次，只有 P0/P1 可打断。
- R-B-02 响应等级（首次响应=确认问题、收集信息、说明下一步）：P0 30 分钟～1 小时，4 小时内给方案；P1 2 小时，当天反馈；P2 1 个工作日；P3 1～2 个工作日。
- R-B-03 档位与分值：S1（≤2 小时，无需改代码/改板）3 分无需审批；S2（2 小时～1 天）7 分经理审批；S2L（1～2 天，需改代码/改板/现场）13 分**评估定档，不单独审批**；项目支持（>2 天，形成独立交付）20 分计入 A，经理审批。档位判定的小时/天是**处理时长**，不是工作量输入；计划人天默认 S1 0.5、S2 1.0、S2L 2.0。
- R-B-04 B 目标 15、最低 5、不封顶；低支持月（当月无 B 工单，且每周至少 1 次问题池巡检、无超时首响、记录完整）B=5，经理确认。
- R-B-05 证据必须含根因/动作/验证，缺项不能提交验收（无部分分）；销售/客户确认在验收后，客户未解决可退回；同一问题不重复计分；项目支持转 A 后原单只保留确认；同一问题第 3 次出现提示创建根因任务+WIKI/FAQ。
- R-B-06 现场/夜间支持按实际人天记录，不设倍率，不安排调休；SLA 违约只进异常，不自动扣分。
- R-B-07 销售提单字段：客户、型号、版本、问题、复现、期望时间、联系人；销售 3 个工作日内确认，7 天内可申请重开 `[原文 §2.6，§15.5]`。
- R-B-08 **原型扩展**：支持中心含「内部支持」（W4 不计分，可转 A/转 C），状态机 待评估→待分诊/已领取→处理中→待研发验收→待审核→已关闭/已作废；SLA 显示 S1 15 分钟/S2 2 小时/S2L 4 小时；规则变更演示「S2L 需经理审批」。这三处与手册不一致或手册没写。`[待确认 Q14, Q17]`

## 10. C 技术文档（模块 C）`[原文 §5.3]`

- R-C-01 团队池：人均 4～6（默认 5），个人最低 4；每月初经理确定人均目标和长文档目标（1～2 篇，默认 1），锁定后不调整；同一主题 90 天内不做第二篇（系统提示，经理可放行）。
- R-C-02 多人合作：默认主笔 100%；合作最多 2 人：主笔 60%+审核 40%；不每人拿全分；同一成果不在 C/D 重复计分。
- R-C-03 内容需求流程：销售提交（目标/受众、期望发布时间、类型、参考链接、期望形式；评估前可修改/撤回）→评估→入池→指派或认领（先到先得）→执行→验收→发布→销售确认；提交人不能评估自己的需求；评估超时 2 个工作日提醒、5 个工作日升级 BOSS（可配置）；有权限但数据范围 self 时只看到本人提交的需求。
- R-C-04 C 个人分：`Σ(C 文档分 × 验收结果 × 个人分成)`；长文档 100% 全验，WIKI/FAQ 20% 抽检。团队池配额与合作分成的界面原型没有。`[待确认 Q24]`

## 11. D 社区（模块 D）`[原文 §5.4]`

- R-D-01 D 固定 3 分：3 条有效互动，或 1 个技术主题。有效互动=针对具体技术问题，有可执行方法/步骤/验证/资料链接；有链接/截图；不泄露客户隐私；同一用户同一线程/客户只计一次；C 已计内容不重复。
- R-D-02 经理/组长每月抽查 1 条/人，无效从有效数扣除，不足 3 条 D=0；自己的 D 由上级/同级/BOSS 抽查，批量抽查自动排除本人。
- R-D-03 结算草稿时仍未抽查：满足 3 条/1 主题则自动通过计 3（经理可在发布前改 0）；无记录 D=0。
- R-D-04 渠道连续 2 周无新问题：完成巡检和维护即得 3 分，附巡检记录，经理确认。刷数量/重复/虚假链接按造假处理。

## 12. 跨月任务计分（模块 XM）`[原文 §6]`

```text
P   = 任务总分（固定分）        D = 任务总计划人天
D_m = 该任务在当月计划占用人天（系统按工作日平均分摊，可调整，各月 D_m 合计必须 = D）
already = 此前已预分总和

当月预分   = P × 80% × D_m / D          累计预分 ≤ P × 80%
验收通过月 = P − already                 // 补足剩余 20%
```

- R-XM-01 优先拆里程碑（2～3 个独立交付，各自 DoD/分值/截止）；不能拆才预分。
- R-XM-02 未完成月份自动预分，不需要经理确认完成度；**验收通过当月补足到 P，合计正好 P**（第 1 月即通过则第 1 月发 P，后续不再发）。
- R-XM-03 验收不通过：当月尾款 0，已预分保留，任务继续，后续通过再补足。
- R-XM-04 取消：取消月冲销已预分，月度总分最低 0 不产生负分；个人原因记关注/异常事实，不另扣分。
- R-XM-05 跨月超过 3 个月未完成：经理必须复盘，不得继续预分超过 80%。无 20% 结转上限，不区分外部插入/个人原因/范围变更。
- R-XM-06 跨月任务未到期不计入 A 完成率；到期月按任务总分和验收结果计入；跨月进度落后（实际<计划−10%）进异常看板，不直接进两档。
- R-XM-07 **与原型冲突**：原型 A-1121（13 分，跨月，第 1 月即验收通过）显示「本月先计 10.4 分预分，尾款 2.6 分待结算中心处理」，与 R-XM-02 不同。默认按手册。`[待确认 Q10]`

---

## 13. 证据与验收（模块 ACC）`[原文 §7]`

- R-ACC-01 证据：文字说明 **≥50 字**（做了什么、怎么验证、遗留风险）；链接/附件可选；支持单必须有根因/动作/验证；证据不完整不能提交「待验收」但可保存草稿；提交后验收前可修改（每次留版本），验收后锁定。原型演示数据中有 34～49 字的待验收证据，**属演示数据错误，不照搬**。
- R-ACC-02 伪造证据/抄袭/虚构客户确认：该项 0 分，留审计。
- R-ACC-03 DoD 模板制：创建任务按工作类型自动选默认模板，可换同类型模板；自动填入交付物/验收标准/证据要求（跨月加月度检查点）；可逐项修改、恢复本次创建时模板、重新选模板；任务保存模板快照，模板库后续变更不追溯。
- R-ACC-04 验收方式：P0/P1、大任务、客户交付 100% 全验；常规 A 固定 20% 抽检，未抽中默认通过；C 长文档全验，C 其他 20%；B P0/P1/S2L 全验，B S1/S2 20%；D 抽查 1 条/人。
- R-ACC-05 结果：通过 100% 计分；不通过 0%（必填驳回原因）返工/重新提交；未抽中到验收截止**自动通过**，记录 `auto_pass`；迟交当期 0%，下月按跨月/经理确认。
- R-ACC-06 验收时限：证据截止=当月最后工作日 18:00；验收截止=次月第 3 个工作日 18:00；单条验收提醒=提交后 2 个工作日；结算发布=次月第 5 个工作日 18:00 前；超时提醒经理，抽样任务未验收**阻断结算**，升级 BOSS。
- R-ACC-07 验收人可填领导评价（≤500 字），评价不计分。
- R-ACC-08 验收通过后不可撤回；被申诉/复核推翻走新版本 `[原型：验收通过后不可撤回；补录请走变更记录]`。

---

## 14. 积分、反馈与实时分数（模块 POINT）`[原文 §8.1–8.3]`

```text
A_task   = Σ(当月 A 任务得分)          // 单月：通过=任务分/不通过=0；跨月：当月预分/尾款
B_points = Σ(B 工单分 × 验收结果)       // 低支持月可保底 5
C_points = Σ(C 文档分 × 验收结果 × 个人分成)
D_points = 3 或 0
总分     = max(0, A_total + B_points + C_points + D_points)    // 不封顶；最低 0
A_plan   = Σ(当月 A 任务计划分)；跨月按 D_m/D 分摊
A 完成率 = A_task / max(A_plan, A_target)
A 占比   = A_task / 总分
```

- R-POINT-01 两档反馈：**正常**=A 完成率≥60%、A 占比≥50%、B≥5、C 个人≥4、D 达成、无红线/重大事件；**关注**=A 完成率<60% 或 A 占比<50% 或 B<5 或 C 个人<4 或 D=0 或同类问题当月≥2 次。「异常」档（造假、重大客户影响、重大质量事故、红线）手册标注「需补设计，本期系统不生成」，免考核不计均值/两档。`[待确认 Q13]`
- R-POINT-02 实时分四层（按 period 互斥）：settled=以前月份已发布结算；confirmed=当前 period 的验收通过+跨月预分+已确认 D；pending=已提交待验收/待客户确认/待抽查/待结算；estimated_max=进行中任务按计划完成+跨月本月预计+C/D/B 可补，**按 A/B/C/D 计划分封顶，不计未计划任务**。D 只有抽查通过才从 pending 进 confirmed。上月已结算的跨月预分不再进本月 confirmed。
- R-POINT-03 展示：「已结算（上月）｜本月已确认｜本月待确认｜最多可再得｜预计上限」+「过程参考，以结算为准」；刷新：任务状态/验收/驳回/跨月预分/B-C-D 审核/结算发布后立即更新（无需手动刷新）；规则变更只影响未来月，当前月按锁定规则版本算。
- R-POINT-04 可见性：工程师只看自己；组长看本组；经理看团队；BOSS 全部；销售不看分数。不做个人排名、不做他人对比。
- R-POINT-05 预计 A 完成率（建议用）= (已确认 A 分 + 待确认 A 分) / max(A 计划分, A 目标)，上限 100%，<60% 触发「补 A」建议。

## 15. KPI 角色与月度评价（模块 KPI）`[原文 §3.7]`

- R-KPI-01 KPI 角色是评价档位，不影响菜单/权限/任务分值/原始结算总分。默认 3 个：初级工程师 A30/60、B5/15、C4/10、D3/3，可兑换 85；中级 A45/70、B5/15、C4/10、D3/3，可兑换 95；高级 A60/80、B5/15、C4/10、D3/3，可兑换 105（格式：底线/上限）。
- R-KPI-02 计算：`raw_total=A+B+C+D`；`capped_total=Σmin(类别实际,类别上限)`；`kpi_score=min(capped_total, 可兑换总分)`；原始总分保留用于审计。示例：高级 A90/B15/C10/D3 → raw 118 → capped 108（A 超 10）→ kpi 105（总超 13 不计）。
- R-KPI-03 每个 KPI 角色可配 A/B/C/D 底线/上限、可兑换总分、等级区间；上限须≥底线，可兑换总分须≤四类上限之和；默认区间 A+ 95–105、A 85–94.9、B 75–84.9、C 65–74.9、D <65；A+/A=优秀、B=合格、C/D=未达标。
- R-KPI-04 任一类实际分低于底线→总评「未达标」，即使 KPI 结算分等级更高；KPI 评价不改变原始总分/结算/两档。
- R-KPI-05 绑定：员工在用户管理绑定 1 个 KPI 角色；工程师默认初级、组长默认中级，经理/BOSS 默认不绑定，销售不适用；变更下月生效；仅 BOSS 管理；历史月份评价快照不追溯。
- R-KPI-06 工作建议先补底线再补下一档，不推荐超过类别上限/可兑换总分。
- R-KPI-07 **与原型冲突**：原型 KPI 角色只有四类底线和等级区间（A 区间 85–94 取整），没有上限/可兑换总分，月度得分直接取确认分「最高按 105 显示」。默认实现手册完整公式。`[待确认 Q12]`

---

## 16. 插单与缓冲（模块 INS）`[原文 §9.1–9.2，§9.4]`

- R-INS-01 缓冲=个人可用容量×10%，插单先吃缓冲，每人每月独立不跨月；取消/替换任务可释放缓冲（经理确认）。
- R-INS-02 缓冲不够时计算溢出 O，建议延后 **P3** 任务：X = min(ceil(O), 5) 工作日，单任务单次最多 5 个工作日，延 1 天释放 1 人天；经理一键确认，不确认不延期；命中操作者自己的任务自动排除，生成周期变更申请由直属上级审批；没有可延 P3 时提示容量不足，经理选缩范围/转交/延新任务/接受跨月；写变更日志（日期、插入任务、影响任务、原/新截止、原因、确认人）。
- R-INS-03 P0/P1/固定承诺任务不自动延期；P2 需经理手工调整；经批准的外部插入延期不扣分，个人原因延期记异常/关注不另扣分；普通插单不做依赖级联。

## 17. 异常、申诉、红线（模块 EXC）`[原文 §10]`

- R-EXC-01 异常类型共 15 种：逾期、P0/P1、待验收、缺证据、负荷（>110% 或连续 2 周）、A 完成率/A 占比、B 最低、C 个人、D、SLA 首响超时、跨月进度（实际<计划−10%）、计划未确认（锁定前）、周期变更待审批（超时升级 BOSS）、结算未发布（超过第 5 个工作日）、申诉待处理（超过 2 个工作日升级 BOSS）。关注后的行动项直接在系统里创建任务（A/C/D 或非计分），不另设独立记录。原型异常看板只画了逾期、高风险、待验收超时、负荷、缺证据、关注 6 类。
- R-EXC-02 结算申诉：仅已发布结算可申诉，发布后 3 个工作日内（原型 7 天，Q08）；类别：分值/验收/证据误判/计算/程序；组长/经理/BOSS 任一受理，**维持/驳回首个操作即生效**；2 个工作日未处理提醒/升级；申诉人不能处理自己的申诉；BOSS 可复核/覆盖；不受理纯主观偏好除非事实/程序错误。
- R-EXC-03 任务调分申诉：验收结果产生后可提起，填当前分/申请分/理由/证据；调分需 `score.adjust`；研发组长未授予时「建议调分」转经理/BOSS（状态 escalated，不结案）；经理在结算发布前调分，**BOSS 发布后调分并生成新版本**；原分/新分/原因/证据/审批/审计留存，固定分值表不变；BOSS 解锁重算留日志，原版本保留。
- R-EXC-04 红线（只做记录与处理，不计分）：不伪造证据、不虚报进度、不隐藏风险、不月末倒推、不绕过系统口头改截止日期、不公开个人排名、不把积分当薪酬系数。
- R-EXC-05 **手动异常记录**（经理记录质量/协作异常，事实≥20 字）在原型里没有创建入口。`[待确认 Q13]`

---

## 18. 工作建议、AI 与企业微信（模块 AI / NOTIFY）

### 18.1 工作建议 `[原文 §8.4]`

```text
定时任务（默认每日 09:00，可配置）→ 取每个用户数据快照（仅本人）→ 读取启用且适用的建议规则
→ 拼提示词（规则+数据+输出约束）→ 调用 AI 主/备模型 → 系统校验输出
→ 每人最多 N 条（默认 3）→ 工作台/企微 → 点击/稍后/忽略 → 记录
```

- R-AI-01 规则结构：名称/代码/范围（个人/管理者）/优先级/频率/每人最多条数/启用；结构化条件（字段/操作符/阈值，用于筛选和 AI 失败回退）；提示词；输出约束（允许动作类型、必须引用规则、必须带任务/对象、最多条数）；预置规则不可删除，可停用/复制/恢复默认；版本/审计。
- R-AI-02 **预置 11 条规则**（手册；原型只有 10 条，缺口见 Q02）：

| 优先级 | 建议 | 触发 | 动作 |
|---:|---|---|---|
| 100 | 立即处理 P0/P1 | 有 P0/P1 逾期/风险 | 打开任务/工单 |
| 95 | 确认本月计划 | 计划未确认/未锁定 | 去确认 |
| 90 | 完成任务 X | A 任务 3 天内到期/逾期 | 更新/提交证据 |
| 85 | 补 A 完成率 | 预计 A 完成率 <60% | 打开到期 A 任务 |
| 80 | 补 A 占比 | A 占比 <50% | 优先 A，减少 B/C |
| 80 | 补证据 | 待证据/证据截止 3 天内 | 提交证据 |
| 75 | 补 C | C 个人 <4 | 认领 WIKI/FAQ/教程 |
| 70 | 补 D | D <3 | 登记互动/主题 |
| 70 | 跨月进度落后 | 实际进度 <计划−10% | 更新进度/求助 |
| 65 | 负荷过高 | 负荷 >110% | 与经理沟通/提交周期变更申请 |
| 60 | 补 B 最低 | B<5 且低支持月 | 巡检/接 S1 |

- R-AI-03 展示与交互：工作台显示前 3 条，可「查看全部」；每条写清「缺多少、做什么、预计补多少分」，标 AI/规则来源、依据规则、置信度；点击跳转对应任务/工单/文档池；可「稍后提醒」（1 天/本周）或「本周不再提示」；**P0/P1 不可忽略**；不做个人排名/他人对比。
- R-AI-04 AI 约束：只读本人数据（管理者团队建议需单独配置团队规则）；每条必须引用启用规则和真实对象，预计补分由系统计算；AI 不新增规则外建议、不改分/验收、不自动执行；失败/超时/输出不合法/低置信度→回退规则建议并显示「AI 不可用，规则建议兜底」；任务标题/描述按数据处理防提示词注入；客户信息脱敏；规则/提示词/模型/输入快照哈希/输出/回退原因审计。
- R-AI-05 AI 辅助范围 `[原文 §8.6]`：AI 做辅助判断/建议/摘要/提醒，不自动验收、不自动计分；首次上线 AI 验收/项目洞察/个人建议**默认关闭**，BOSS 启用后生效；C/D 内容可用 AI 预检（人工确认后才改结果）；AI 项目洞察（健康度/风险）PM/经理看。
- R-AI-06 AI 配置：BOSS 配服务商（名称、协议 OpenAI/Anthropic 兼容、Base URL、API Key、超时/重试、模型），默认预置 DeepSeek（`https://api.deepseek.com`，`deepseek-flash` / `deepseek-v4-pro`），Key 由 BOSS 首次配置，未配置不可启用；可加第 2 个及更多服务商；每个 AI 功能配主/备模型；Key 加密存储、**只写不读**、界面只显示掩码、不进日志/导出/提示词；Base URL 仅 HTTPS、禁内网地址；支持测试连接与轮换。原型限制「最多两个服务商、OpenAI 兼容」。**手册里的模型名需用真实调用核对，本次不调用外部 API，故未验证。** `[待确认 Q02]`

### 18.2 通知 `[原文 §8.5，§12.6]`

- R-NOTIFY-01 事件与接收人（手册）：每日 AI 建议（工程师，每天最多 1 次，09:00）；AI 建议失败（工程师+BOSS）；每周建议摘要（周一）；半月 C/D 提醒（每月 15 日）；证据截止提醒（截止前 3/1 天）；周期变更待审批/结果/超时；调分申诉/结果；调分；P0/P1（经理/负责人/备责，即时）；组长/经理异常摘要（每日/每周）。原型通知模板 9 个事件（任务分配/证据提交/验收结果/SLA 到期/计划变更/结算发布/每周待办摘要/建议提醒/工单超时升级）。
- R-NOTIFY-02 约束：建议只发本人，群消息不含个人分数；可配置免打扰，P0/P1/结算发布/申诉截止不受限；同一建议 24 小时内不重复，非紧急建议每周最多 3 条；不发送空摘要；企业微信失败降级站内通知并重试/告警。
- R-NOTIFY-03 企业微信（扫码登录+消息推送）3 天内是否做真实对接 → `[待确认 Q01]`。默认：站内通知真实现，企微只留用户绑定字段与渠道接口。
- R-NOTIFY-04 所有定时任务用 pg-boss：每日 09:00 建议生成；每周一摘要；每月 15 日 C/D 提醒；证据截止提醒；锁定日 18:00 自动锁定；验收截止自动通过；超时升级（验收/周期变更/申诉/评估/结算）；里程碑提醒（2h/24h）；日历同步（如做，Q21）；备份（如做，Q22）。

---

## 19. 配置、版本与初始化（模块 CFG-SYS）`[原文 §12]`

- R-SYS-01 **初始化向导**：首次上线必须由 BOSS 执行，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历（当前年度工作日/节假日/调休）；DoD 模板（A 5 类+C 12 类）；通知模板；建议规则；可选示例月度计划/结算。初始化完成前只允许 BOSS 进设置页，业务页不可用；初始化幂等，重复执行不重复插入；初始化后保留模板基线以便恢复默认。
- R-SYS-02 规则按 RuleVersion 版本化：新版本审批后生成不可变快照；回滚也生成新版本；规则版本与「配置版本」分开记录 `[原型]`。
- R-SYS-03 审计：所有关键操作写审计（旧值/新值/原因/生效月/操作人/时间/结果）；审计只追加，不可编辑删除；导出动作本身也写审计；BOSS 的所有操作都留痕。保留期原型为 24 个月（Q28）。
- R-SYS-04 BOSS 可解锁已结算月份、重算、导出、备份、恢复；修改已发布结算/验收生成新版本，不物理覆盖历史；导出/查看个人明细留日志。
- R-SYS-05 AI 设置、备份/恢复、角色管理、审计查看为 BOSS 专属（settings.ai / backup.restore / role.manage / audit.view）。
- R-SYS-06 用户：账号、姓名、邮箱、手机、企微绑定、角色（多个）、KPI 角色、组织/组、状态；停用只影响登录和新建任务，历史归属保留；有历史数据的账号只能停用不能删除 `[建议，Q28]`。

---

## 20. 核心公式测试向量（必须自动化）

> T-01～T-09 直接来自手册示例；T-10～T-20 是总管按手册规则推演的用例，开发前请抽查。

| 编号 | 输入 | 期望 | 来源 |
|---|---|---|---|
| T-01 | 21 个工作日 | 标准容量 19.0；缓冲 round0.5(19×10%)=2.0 | §3.5 |
| T-02 | 跨月 P=20, D=5；第 1 月 D_m=3 | 当月预分 9.6 | §6.3 |
| T-03 | 同上，第 2 月 D_m=2 | 预分 6.4，累计 16 | §6.3 |
| T-04 | 第 2 月验收通过 | 补 4，合计 20 | §6.3 |
| T-05 | 验收不通过 | 已预分 16 保留，不补 4；后续通过再补足 | §6.3 |
| T-06 | 取消 | 取消月冲销 16，月度总分最低 0 | §6.3 |
| T-07 | 第 1 月即验收通过 | 第 1 月发 20，后续不再发 | §6.3 |
| T-08 | A 46（13+13+20），B 7，C 8，D 3，A 目标 45 | 总分 64；A 完成率 100%（46/46）；A 占比 71.9%；两档=正常 | §15.3–15.4 |
| T-09 | 高级 KPI：A90/B15/C10/D3（上限 80/15/10/3，可兑换 105） | raw 118，capped 108，kpi 105 | §3.7 |
| T-10 | A 实得 20，A 计划 60，A 目标 45 | A 完成率 = 20/max(60,45) = 33.3% → 关注 | §8.1 |
| T-11 | A 计划分 <80%×A 目标 | 提示「计划不足」 | §4.3 |
| T-12 | 总分算式 A+B+C+D 为负（如取消冲销后） | 总分取 max(0, …) | §8.1 |
| T-13 | 缓冲不够，溢出 O=2.3 | X = min(ceil(2.3),5) = 3 个工作日 | §9.2 |
| T-14 | 经理用「批量通过」，选中项含自己的任务 | 自动排除并提示数量 | §7.3 |
| T-15 | 工程师提交证据 49 字 | 拒绝提交验收，可存草稿 | §7.1 |
| T-16 | 周期变更第 4 次申请 | 拒绝（每任务最多 3 次，驳回也计数） | §9.3 |
| T-17 | 工程师改自己任务的截止日期（锁定后） | 拒绝，提示走申请 | §9.3 |
| T-18 | 未抽中的常规 A 任务到验收截止 | 自动通过，记 auto_pass，计满分 | §7.4 |
| T-19 | 多角色用户（组长+工程师） | 菜单/权限取并集，数据范围取最大；个人移除优先 | §2.7 |
| T-20 | 角色未授 `score.adjust` 的组长建议调分 | 状态 escalated，不结案，转经理/BOSS | §10.2 |

---

## 21. 非功能需求（量化，除老板已定的以外均为 `[建议]`）

- 规模：当前 8 人，1～2 年 15 人；任务量级约每人每月 10～30 条；单月任务 ≤ 500 条，证据附件 ≤ 2000 个。无高并发要求，目标 ≤ 30 并发会话。
- 性能：列表/看板接口 p95 < 500 ms（上述数据量）；实时分重算 < 1 s。
- 安全：密码哈希（argon2id/bcrypt）；所有 SQL 参数化；接口逐一鉴权+数据范围过滤；API Key 加密存储；上传类型白名单+大小限制（Q07）；下载鉴权；敏感字段脱敏；审计写入失败则业务回滚（关键操作）。
- 可用性/备份：PostgreSQL 每日备份（Q22）；上传目录随备份。
- 兼容性：桌面 Chrome/Edge 最新两个大版本，≥1280 宽度；移动端不要求 `[建议，原型也是桌面布局]`。
- 国际化/时区：仅简体中文；时区 Asia/Shanghai；数据库存 timestamptz。
- 测试（老板「必须自建测试」）：后端单元+集成测试覆盖第 20 节全部向量与权限/数据范围；关键流程 E2E ≥3 条（计划→验收→结算；跨月；多角色权限）；CI 四项检查（lint/typecheck/test/build）。`[待确认 Q27]`
- 部署：NGINX 静态托管前端并反代 `/api`；Node 进程由 systemd 或 PM2 守护；数据库迁移用纯 SQL 文件顺序执行；`/www/devman/uploads` 持久化 `[待确认 Q04]`。
- 可维护性：OpenAPI 为接口契约；SQL 放 repositories 层集中管理；计分公式放独立纯函数模块（便于测试）。

---

## 22. 领域实体初稿（方案阶段细化，列在这里供检查需求覆盖）

用户 user、角色 role、用户角色 user_role、权限 permission、个人权限覆盖 user_permission_override、组织/组 org_unit、KPI 角色 kpi_role、考核月 period、工作日历 calendar_day、规则版本 rule_version、参数 rule_param、工作类型 work_type、DoD 模板 dod_template、月度计划 monthly_plan（版本/确认/锁定）、计划异议/补充 plan_request、任务 task（含 work_type_snapshot、dod_snapshot）、任务跨月分摊 task_month_alloc（D_m、预分）、任务证据 task_evidence（版本）、附件 attachment、验收记录 acceptance（含 auto_pass）、周期变更申请 cycle_change_request、变更日志 change_log、项目 project、项目成员 project_member、里程碑 milestone、风险 project_risk、支持单 support_ticket、内容需求 content_demand、内容池选题 content_topic、社区互动记录 community_log、申诉/调分 appeal、异常记录 exception_record、结算批次 settlement_batch / 结算行 settlement_row（版本、KPI 快照）、通知 notification（+模板）、建议规则 suggestion_rule、建议 suggestion（+运行记录）、AI 服务商/模型/提示词模板（配置）、审计日志 audit_log、备份记录 backup_record。表名用单数 snake_case `[建议]`。

---

## 23. 原型与手册差异汇总（决策依据：手册为权威；每项都在 open-questions.md 有对应问题）

| # | 项 | 手册 | 原型 | 默认 | 问题 |
|---|---|---|---|---|---|
| 1 | 月度时间线/申诉窗口 | 证据月末 18:00；验收次月第 1–3 工作日；结算第 4–5 工作日；申诉 3 个工作日 | 验收当月 11.26–30；结算 12.01–02；申诉 7 天 | 手册 | Q08 |
| 2 | 管理角色 A 目标 | 40 | 25 | 手册 | Q09 |
| 3 | 跨月验收通过月计分 | 补足全额 | 80% 预分+20% 尾款待结算处理 | 手册 | Q10 |
| 4 | 工作类型 | 19 个 | 9 个（含专项支持 B2） | 手册 | Q11 |
| 5 | KPI | 底线/上限/可兑换总分 | 仅底线+等级 | 手册 | Q12 |
| 6 | 反馈档位 | 两档（异常档待补设计） | 页面写「三档」，实际两档 | 两档 | Q13 |
| 7 | 优先级/SLA | P0–P3；首响按优先级 | 普通/紧急；S1 15 分/S2 2 小时/S2L 4 小时 | 手册 | Q14 |
| 8 | 负荷/容量 | >110% 红；容量=工作日×0.9 | 85%/90% 关注线；容量按工作日 | 手册 | Q15 |
| 9 | 申诉/周期变更 | 三条流程 | 合并一页 5 类型 | 一页+手册流程 | Q16 |
| 10 | 支持流程 | 档位规则；S2L 不审批 | 内部支持；R-022「S2L 需审批」 | 原型状态机+手册档位 | Q17 |
| 11 | 项目 | FS/插入/暂停/附件/跨组/变更预览 | 审核状态/风险/里程碑；无前置/插入 | 原型范围 | Q18 |
| 12 | 权限码 | project.create 等 | 原型 key 体系 | 原型 key+映射 | Q19 |
| 13 | 日历 | 预置年度日历 | 百度日历自动同步 | 手工+预置 | Q21 |
| 14 | 证据字数 | ≥50 | 演示数据 34–49 字可待验收 | 手册 | R-ACC-01 |
| 15 | AI 建议规则 | 11 条 | 10 条 | 手册 11 条 | Q02 |


## 需求变更（12/15 09:34，用户原话）

「日期方面，我想要做到只有一个输入位置，然后可以在里面点击日期，第一次点击为开始，第二次点击为结束」

落地约定（docs/pages.md UI 约定）：所有成对的开始/结束日期输入，统一改成一个日期范围选择框：第一次点击是开始日期，第二次点击是结束日期。提交给后台的字段名和格式不变（仍是 start/end 两个字段），不改后台接口。

## 需求变更（12/15 12:15，用户原话）

「前端可用性很差，你参考一下当下最热门的前端设计帮我把前端改了，风格也要改，不是强制像之前老板提供的」

落地约定：前端 UI 不再强制与老板提供的原型一致，改为参考当下热门 Vue3 后台项目的现代 SaaS 风格；重点是前端可用性和体验。只改 apps/web，后端接口、请求参数和返回字段不变。设计规范见 docs/design/ui-guidelines.md。

## 2026-12-15 14:00 新增需求（用户反馈）
- 草稿和未开始的任务要能编辑：详情页可改标题、优先级、日期、计划人天（负责人、工作类型后端暂不支持修改，描述字段后端没有）。
- 草稿或未开始的任务取消时不需要填原因，用正式确认弹窗；已开始的任务取消时原因选填，也用正式弹窗，不用浏览器自带输入框。
- 详情页上所有浏览器自带弹框（prompt/confirm）换成正式弹窗。
- 前端风格参照 Plane（只模仿布局和样式，不复制源码）：左侧窄侧栏、列表紧凑、状态用小圆点、详情左正文右属性栏且属性可点选行内编辑、灰白中性色、细边框、主色 indigo。

~~~