# PRJ-02B 第 0 轮 product 提示词（2026-12-15 15:29:01 北京时间）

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

# PRJ-02B 新建、编辑（含 PM 转交与交付 DoD 勾选）、删除项目接口
前提：PRJ-02A 已建好模块 apps/api/src/modules/projects（结构与口径见 docs/specs/PRJ-02A.md：projects.controller/service/repository/dto.ts、project-access.ts 的 resolveProjectAccess、service.getAccess(userId, projectId) 返回 {visible, can_manage, show_points}，不可见抛 NOT_FOUND「项目不存在」）。本任务在这些文件上**追加**，不得改动 02A 已有接口的行为与已有测试 projects-read.spec.ts。写代码时以仓库里实际文件为准（写手会拿到这些文件的原文）。
权限复用 getAccess：先 visible 否则 404，再要求 can_manage 否则 PERM_FORBIDDEN 403。审计用 AuditService.write（看 audit.service.ts 的 AuditEntry 字段），时间用 Clock。错误码只用 errors.ts 已有的：VALIDATION_FAILED 400、PERM_FORBIDDEN 403、NOT_FOUND 404、CONFLICT_DUPLICATE 409、RULE_TASK_STATE_INVALID 422。测试文件照 support-handler-only.spec.ts 写法，角色同 02A（boss '*' all；manager project.view/create/edit/delete team；group_leader project.view group；engineer eA eB eC eD project.view self；sales 无 project 权限）。注意 SQL 参数类型：同一 $n 不要用在不同类型位置（PG 报 inconsistent types deduced）。

本任务：PRJ-02B 新建 / 编辑 / 删除项目（3 个接口）。允许写：apps/api/src/modules/projects/{projects.controller.ts,projects.service.ts,projects.repository.ts,projects.dto.ts}、docs/api/paths/projects.yaml（追加）、apps/api/test/projects-write.spec.ts（新建）。
1. POST /projects（方法级再加 @RequirePerm('project.create')）body {name(1-100,去首尾空格), code?, description?(≤2000), difficulty?(S/M/L/XL 默认 M), priority?(P0-P3 默认 P2), pm_id, member_ids?: number[], deliverables?: string[]}。code 不传自动生成 'PRJ-'+3 位序号（取现有 code 形如 PRJ-数字 的最大序号+1，含软删项目；唯一冲突重试 3 次）；传了须匹配 /^[A-Za-z0-9_-]{2,32}$/，重复 → CONFLICT_DUPLICATE「项目编号已存在」。deliverables 每行去空格、去空行，存 [{text, done:false}]。pm_id 与 member_ids（去重）全部写 project_member（member_role='member'），每个人必须是 status='active' 的用户且有效权限含 project.view 或 '*'（用 PermissionService.getCurrentUserContext 逐个查），否则 VALIDATION_FAILED「成员只能是研发角色，销售不能加入项目」。整个创建在一个事务里。返回同 GET /projects/:id 的详情（201）。审计 action 'project.create'。
2. PATCH /projects/:id（can_manage）body 可选 {name, description, difficulty, priority, deliverables: [{text, done}], pm_id}，至少一个字段否则 VALIDATION_FAILED。项目 status 为 completed 或 cancelled → RULE_TASK_STATE_INVALID「项目已结束，不能修改」。pm_id 变化 = PM 转交：新 PM 必须 active 且有 project.view（否则同上 VALIDATION_FAILED），不是成员则自动插入 project_member('member')；若新 PM 原来是 observer 则改为 member；旧 PM 保留为 member。updated_at=clock.now()。返回详情。审计 'project.update'（PM 转交另写 'project.pm_transfer'，记录 from/to）。
3. DELETE /projects/:id（方法级再加 @RequirePerm('project.delete')，且 can_manage）：本项目存在 status <> 'cancelled' 的任务 → RULE_TASK_STATE_INVALID「项目还有未取消的任务，不能删除」；否则 deleted_at=clock.now()，204。审计 'project.delete'。
测试 projects-write.spec.ts（describe 'projects write'）至少：工程师 POST → 403；sales POST → 403；manager 创建（pm=eA, member_ids=[eB]）→ 201、code='PRJ-001'、members 含 eA(is_pm) 和 eB；再建一个不传 code → 'PRJ-002'；传重复 code → 409；member_ids 含 sales → 400 且项目未创建（事务回滚，列表数量不变）；deliverables ['  a ', '', 'b'] → [{text:'a',done:false},{text:'b',done:false}]；eA(PM) PATCH 改名 → 200；eB(成员) PATCH → 403；eD(非成员) PATCH → 404；PATCH 空 body → 400；PATCH deliverables 勾选 done=true 生效；PM 转交给 eC（非成员）→ eC 成为成员且 is_pm，eA 仍是成员、is_pm=false，之后 eA PATCH → 403；把 status 直接 SQL 改为 completed 后 PATCH → 422；DELETE：有 active 任务（直接 SQL 插入）→ 422；空项目 manager DELETE → 204，之后 GET → 404；eA 是 PM 但没有 project.delete → DELETE 403。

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

### apps/api/migrations/0002_identity.sql
~~~
-- 迁移 0002：身份与权限表。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。
-- 循环引用处理：先建 role、permission、kpi_role、org_unit（leader_user_id 暂不加外键），
-- 再建 app_user，最后 ALTER TABLE org_unit 补 leader_user_id 外键。

create table role (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  description text,
  data_scope text not null check (data_scope in ('self', 'group', 'team', 'related', 'all')),
  is_default boolean not null default false,
  is_immutable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table permission (
  id bigint generated always as identity primary key,
  code text not null unique,
  menu_key text,
  action_key text,
  manual_code text,
  group_name text,
  sensitive boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table kpi_role (
  id bigint generated always as identity primary key,
  code text not null unique,
  floor_a numeric(8,2) not null,
  cap_a numeric(8,2) not null,
  floor_b numeric(8,2) not null,
  cap_b numeric(8,2) not null,
  floor_c numeric(8,2) not null,
  cap_c numeric(8,2) not null,
  floor_d numeric(8,2) not null,
  cap_d numeric(8,2) not null,
  redeemable_total numeric(8,2) not null,
  band_json jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table org_unit (
  id bigint generated always as identity primary key,
  type text not null check (type in ('team', 'group')),
  name text not null,
  parent_id bigint references org_unit(id) on delete restrict,
  leader_user_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

alter table org_unit
  add constraint fk_org_unit_leader
  foreign key (leader_user_id) references app_user(id) on delete restrict;

create table role_permission (
  id bigint generated always as identity primary key,
  role_id bigint not null references role(id) on delete restrict,
  permission_id bigint not null references permission(id) on delete restrict,
  unique (role_id, permission_id),
  created_at timestamptz not null default now()
);

create table user_role (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  role_id bigint not null references role(id) on delete restrict,
  is_primary boolean not null default false,
  unique (user_id, role_id),
  created_at timestamptz not null default now()
);

create table user_permission_override (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  permission_id bigint not null references permission(id) on delete restrict,
  effect text not null check (effect in ('grant', 'revoke')),
  reason text,
  granted_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table user_scope_override (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  scope text not null check (scope in ('self', 'group', 'team', 'related', 'all')),
  reason text,
  confirmed_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

~~~

### apps/api/src/modules/rbac/permission.service.ts
~~~
import { Inject, Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { resolveEffectivePermissions } from '@rdw/shared';
import { DbService } from '../../db/db.service';

type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const EFFECTIVE_ROLES_SQL = `
  SELECT r.code AS role_code,
         r.data_scope AS data_scope,
         r.is_immutable AS is_immutable,
         COALESCE(array_agg(p.code ORDER BY p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
    FROM (
           SELECT ur.role_id
             FROM user_role ur
            WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id
             FROM app_user au
            WHERE au.id = $1
              AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id AND r.is_active = true
    LEFT JOIN role_permission rp ON rp.role_id = r.id
    LEFT JOIN permission p ON p.id = rp.permission_id
   GROUP BY r.id, r.code, r.data_scope, r.is_immutable
   ORDER BY r.id
`;

const OVERRIDES_SQL = `
  SELECT p.code AS permission_code,
         upo.effect AS effect
    FROM user_permission_override upo
    JOIN permission p ON p.id = upo.permission_id
   WHERE upo.user_id = $1
   ORDER BY upo.id
`;

const SCOPE_OVERRIDE_SQL = `
  SELECT us.scope AS scope
    FROM user_scope_override us
   WHERE us.user_id = $1
   ORDER BY us.id DESC
   LIMIT 1
`;

interface RolePermissionRow {
  role_code: string;
  data_scope: DataScope;
  is_immutable: boolean;
  permissions: string[];
}

interface OverrideRow {
  permission_code: string;
  effect: 'grant' | 'revoke';
}

interface ScopeOverrideRow {
  scope: DataScope;
}

interface EffectivePermissions {
  permissions: string[];
  scopes: string[];
}

interface PermissionContext {
  roles: Array<{
    role: {
      code: string;
      isImmutable?: boolean;
      permissions: string[];
      dataScope: DataScope;
    };
  }>;
  overrides?: Array<{
    permission: string;
    effect: 'grant' | 'revoke';
  }>;
  scopeOverride?: {
    scope: DataScope;
  };
}

type PermissionCache = Map<number, EffectivePermissions>;

/**
 * 权限服务：汇聚用户的角色权限、个人覆盖与数据范围覆盖，
 * 并调用 shared 中的纯函数解析最终有效权限。
 *
 * 服务本身为单例，不保存跨请求缓存。请求级缓存通过 AsyncLocalStorage 提供；
 * AuthGuard 会在每个请求的 canActivate 中运行一次 PermissionService.runInRequestContext，
 * 同一请求内的多次 getEffectivePermissions 调用共享同一缓存。
 */
@Injectable()
export class PermissionService {
  private readonly requestCache = new AsyncLocalStorage<PermissionCache>();

  constructor(@Inject(DbService) private readonly db: DbService) {}

  async getEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const cache = this.requestCache.getStore();
    const cached = cache?.get(userId);
    if (cached) {
      return cached;
    }

    const effective = await this.loadEffectivePermissions(userId);
    cache?.set(userId, effective);
    return effective;
  }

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

  runInRequestContext<T>(fn: () => Promise<T>): Promise<T> {
    return this.requestCache.run(new Map(), fn);
  }

  private async loadEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const [roleRows, overrideRows, scopeRows] = await Promise.all([
      this.db.query<RolePermissionRow>(EFFECTIVE_ROLES_SQL, [userId]),
      this.db.query<OverrideRow>(OVERRIDES_SQL, [userId]),
      this.db.query<ScopeOverrideRow>(SCOPE_OVERRIDE_SQL, [userId]),
    ]);

    const context: PermissionContext = {
      roles: roleRows.rows.map((row) => ({
        role: {
          code: row.role_code,
          isImmutable: row.is_immutable,
          permissions: row.permissions,
          dataScope: row.data_scope,
        },
      })),
      overrides: overrideRows.rows.map((row) => ({
        permission: row.permission_code,
        effect: row.effect,
      })),
      scopeOverride: scopeRows.rows[0]
        ? { scope: scopeRows.rows[0].scope }
        : undefined,
    };

    const resolved = resolveEffectivePermissions(context);

    return {
      permissions: [...resolved.permissions].sort(),
      scopes: [resolved.dataScope],
    };
  }
}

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

### apps/api/src/modules/audit/audit.module.ts
~~~
import { Module } from '@nestjs/common';

import { AuditService } from './audit.service';

/**
 * 审计模块：提供审计日志写入服务。
 * DbModule 为全局模块，无需重复导入。
 */
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}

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

### apps/api/src/common/clock/clock.ts
~~~
/**
 * Clock 服务：统一业务时间来源。
 *
 * 业务代码不得直接 new Date() 或 Date.now()，
 * 一律通过 Clock 获取时间，便于测试注入固定时间。
 */

export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  /** 返回当前时间（或注入的固定时间）。 */
  now(): Date {
    return this.nowFn();
  }
}

/** 默认 Clock 单例。 */
export const clock = new Clock();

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