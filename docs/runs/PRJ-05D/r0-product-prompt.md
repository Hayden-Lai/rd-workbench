# PRJ-05D 第 0 轮 product 提示词（2026-12-15 15:57:42 北京时间）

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

# PRJ-05D 前端项目新建/编辑弹窗、成员管理、状态操作
前端 PRJ-05D：在列表页与详情页加上写操作。Element Plus 按需引入（ElDialog, ElForm, ElFormItem, ElInput, ElSelect, ElOption, ElDatePicker, ElButton, ElCheckbox, ElMessage, ElMessageBox 等），Plane 风格。

允许写：apps/web/src/views/projects/ProjectFormDialog.vue（新建）、apps/web/src/views/projects/ProjectFormDialog.spec.ts（新建）、apps/web/src/views/projects/ProjectStatusDialog.vue（新建）、apps/web/src/views/projects/ProjectStatusDialog.spec.ts（新建）、apps/web/src/views/projects/ProjectListView.vue（只加「新建项目」按钮与弹窗挂载、成功后刷新列表）、apps/web/src/views/projects/ProjectDetailView.vue（只加头部操作按钮、成员页签的添加/移除、交付物勾选、弹窗挂载、成功后刷新）、apps/web/src/api/projects.ts（只追加函数与类型）。

1. api/projects.ts 追加：createProject、updateProject、deleteProject（PRJ-02B 规格 4.x）、listMemberOptions、addProjectMember、removeProjectMember（PRJ-02C 规格 4.1/4.3/4.4）、completeProject、reopenProject（PRJ-03A）、pauseProject、resumeProject、cancelProject（PRJ-03B），请求/响应字段与各规格完全一致。
2. ProjectFormDialog：props { mode: 'create'|'edit', project?: ProjectDetail }，emit saved(project)。字段：名称（必填 1–100）、描述、难度 S/M/L/XL、优先级 P0–P3、PM（下拉，选项来自 listMemberOptions）、成员（多选，同一选项源，新建时用；编辑时不显示成员多选，成员在成员页签管理）、计划开始/结束（日期，结束不早于开始，前端校验文案「结束日期不能早于开始日期」）、交付物（多行文本，一行一条，新建时提交为字符串数组；编辑时提交按后端规格的结构）。提交中按钮 loading；后端错误用 ElMessage.error 显示后端 message，422/409 不关闭弹窗。
3. 列表页：hasPermission('project.create') 才显示「新建项目」按钮；保存成功后 ElMessage.success「项目已创建」，跳转到 /projects/:id。
4. 详情页头部按钮（仅 detail.can_manage 为 true 时显示）：编辑、按状态显示：active → 暂停、完成、取消；paused → 恢复、取消；completed → 重新打开；cancelled → 无。另有「删除」放在更多菜单（ElDropdown），用 ElMessageBox.confirm 二次确认，成功后跳回 /projects。
5. ProjectStatusDialog：props { action: 'pause'|'resume'|'complete'|'reopen'|'cancel', project }，需要原因的操作（按 PRJ-03A/03B 规格，哪些必填原因、最少几个字照规格写）显示原因输入框；resume 若后端返回 needs_manual_adjust 列表（PRJ-03B 规格），弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」，不自动关闭，用户点「知道了」关闭。
6. 成员页签（can_manage 时）：「添加成员」按钮 → 选人 + 角色（成员/观察者）→ addProjectMember；每行「移除」→ ElMessageBox.confirm → removeProjectMember；PM 行不显示移除。后端 422 文案（例如成员还有未完成任务）直接 ElMessage.error 显示。
7. 概览页交付物：can_manage 且项目 active/paused 时每条前面是 ElCheckbox，勾选即 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示。
8. 测试：每个新组件至少覆盖必填校验、日期校验、提交参数正确、后端错误不关闭弹窗、needs_manual_adjust 展示；列表页/详情页已有测试不得删改，只可追加用例，追加 can_manage=false 时不显示操作按钮、create 权限不足不显示新建按钮。
不准动：后端、router、menu、AppShell、client.ts。
注意：PRJ-03A/03B 的规格在参考资料里，若规格中接口路径或字段有出入，以 PRJ-02B/02C/03A/03B 各规格第 10 节修正为准。

## 参考资料（原文）
### /workspace/projects/rd-diag/prj/specs/PRJ-02A.md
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

### /workspace/projects/rd-diag/prj/specs/PRJ-03A.md
~~~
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

~~~

### /workspace/projects/rd-diag/prj/specs/PRJ-03B.md
~~~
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

~~~

### /workspace/projects/rd-diag/prj/specs/PRJ-05B.md
~~~
# PRJ-05B 前端项目列表页（Element Plus）、项目 API 客户端、路由与菜单

## 1 目标与范围

本任务只做前端，不改后端接口、请求参数和返回字段。

目标：
1. 新建项目 API 客户端 `apps/web/src/api/projects.ts`，只实现 `listProjects` 和 `getProject` 两个函数。
2. 新建项目列表页 `apps/web/src/views/projects/ProjectListView.vue`，用 Element Plus 组件，风格照 `docs/design/ui-guidelines.md` 与 `docs/design/reference-products.md` 的 Plane 风格。
3. 新建项目列表页测试 `apps/web/src/views/projects/ProjectListView.spec.ts`。
4. 在路由里新增 `projects` 和 `projects/:id` 两条路由。
5. 在菜单里新增「项目」菜单项。
6. 在 `AppShell.vue` 里给「项目」菜单加分组标题和图标。
7. 新建最小占位组件 `apps/web/src/views/projects/ProjectDetailView.vue`，避免构建失败。

**不在本任务内**：项目详情页的完整实现、新建项目弹窗、项目创建/编辑/删除接口调用。这些是后续任务。

**口径（不得改）**：
- 列表页副标题固定为「项目只做协作与进度汇总，不做个人排名」。
- 状态快捷标签：全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计。
- 状态标签切换时前端过滤，不重复请求；关键词变化重新请求。
- 关键词搜索：回车或 300ms 防抖后重新请求 `keyword`。
- 表格列：编号（code，等宽字体）、名称（可点击，router-link 到 `/projects/:id`）、状态（彩色圆点+中文）、PM（pm_name）、成员数、任务（task_accepted/task_total）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（plan_start ~ plan_end，无则「—」）、难度、优先级。
- 行点击也跳详情。
- 五态：加载中 ElSkeleton；错误 ElAlert 显示错误文案 + 「重试」按钮；空（无项目）ElEmpty「暂无项目」；筛选后空「没有符合条件的项目」；有数据表格。
- 「新建项目」按钮：本任务二选一——渲染但点击只 emit/打开占位，或者不渲染。**本规格选择：渲染按钮，但点击后只弹一个占位提示（不做弹窗）**。按钮仅 `hasPermission('project.create')` 时显示。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 新建 | 项目 API 客户端，只实现 `listProjects` 和 `getProject` |
| `apps/web/src/views/projects/ProjectListView.vue` | 新建 | 项目列表页，Element Plus 组件 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 新建 | 列表页测试 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 新建 | 最小占位组件，只显示 PageHeader「项目详情」和「建设中」 |
| `apps/web/src/router/index.ts` | 修改 | 只新增 2 条路由：`projects` 和 `projects/:id` |
| `apps/web/src/config/menu.ts` | 修改 | 只新增 1 个菜单项：`projects` |
| `apps/web/src/layouts/AppShell.vue` | 修改 | 只在 `MENU_GROUP_TITLES` 加 `projects: '工作'`，在 `menuIconPaths` 加 `projects` 图标路径 |

**明确不准动的文件**：
- `apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/components/` 下所有文件
- `apps/web/src/views/support/` 下所有文件
- `apps/web/src/views/` 下除 `projects/` 目录外的所有文件
- `apps/web/src/router/index.ts` 中除新增 2 条路由外的所有内容
- `apps/web/src/config/menu.ts` 中除新增 1 个菜单项外的所有内容
- `apps/web/src/layouts/AppShell.vue` 中除 `MENU_GROUP_TITLES` 和 `menuIconPaths` 两处新增外的所有内容
- 后端所有文件
- `packages/shared/` 下所有文件

## 3 现有代码原文摘录

### 3.1 后端接口响应示例（PRJ-02A 规格 4.1/4.2，原文）

出处：`docs/specs/PRJ-02A.md`

**GET /projects 响应 200**：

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

**GET /projects/:id 响应 200**：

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

### 3.2 client.ts 的 get 函数签名（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}
```

`RequestOptions` 接口（原文）：

```typescript
export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}
```

### 3.3 work-types.ts 的 API 客户端写法（原文，照这个风格写 projects.ts）

出处：`apps/web/src/api/work-types.ts`

```typescript
import { del, get, patch, post } from './client';

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

export interface WorkType {
  id: number;
  code: string;
  name: string;
  category: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
  dodTemplate: DodTemplateItem[];
  isSystem?: boolean;
  isActive?: boolean;
}

interface WorkTypeApiRow {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
  is_system?: boolean;
  is_active?: boolean;
  dod_template?: Array<{
    deliverable?: string;
    criteria?: string;
    evidence_req?: string;
    evidenceReq?: string;
  }>;
}

interface WorkTypeListResponse {
  items: WorkTypeApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

interface WorkTypeOptionsResponse {
  items: WorkTypeApiRow[];
}

function toWorkType(row: WorkTypeApiRow): WorkType {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    fixedPoints: row.fixed_points,
    defaultDays: row.default_days,
    acceptMode: row.accept_mode,
    dodTemplate: (row.dod_template ?? []).map((item) => ({
      deliverable: item.deliverable ?? '',
      criteria: item.criteria ?? '',
      evidenceReq: item.evidence_req ?? item.evidenceReq ?? '',
    })),
    isSystem: row.is_system ?? false,
    isActive: row.is_active ?? true,
  };
}

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}
```

### 3.4 路由现有 children 数组（原文，只摘录需要对照的部分）

出处：`apps/web/src/router/index.ts`

```typescript
{
  path: 'team-plan',
  name: 'team-plan',
  component: () => import('../views/TeamPlanView.vue'),
  meta: { title: '团队计划', permission: 'team_plan.view' },
},
{
  path: 'tasks/new',
  name: 'task-new',
  component: () => import('../views/NewTaskView.vue'),
  meta: { title: '新建任务', permission: 'task.create' },
},
```

### 3.5 菜单现有「团队计划」项（原文）

出处：`apps/web/src/config/menu.ts`

```typescript
{
  key: 'team-plan',
  label: '团队计划',
  path: '/team-plan',
  permission: 'team_plan.view',
},
{
  key: 'task-create',
  label: '新建任务',
  path: '/tasks/new',
  permission: 'task.create',
},
```

### 3.6 AppShell.vue 的 MENU_GROUP_TITLES（原文）

出处：`apps/web/src/layouts/AppShell.vue`

```typescript
const MENU_GROUP_TITLES: Record<string, string> = {
  dashboard: '工作',
  'my-work': '工作',
  'team-plan': '工作',
  'task-create': '工作',
  acceptance: '审批与结算',
  settlement: '审批与结算',
  'my-points': '审批与结算',
  notifications: '协作',
  'suggestions/view': '协作',
  'support/view': '协作',
  'content-demand': '协作',
  settings: '设置',
};
```

### 3.7 AppShell.vue 的 menuIconPaths（原文，只摘录开头和结尾）

出处：`apps/web/src/layouts/AppShell.vue`

```typescript
const menuIconPaths: Record<string, string> = {
  dashboard: 'M3 10.75 12 3l9 7.75M5 9.5V21h14V9.5M9 21v-5h6v5',
  'my-work': 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 8h6M9 12h6M9 16h4',
  'team-plan': 'M17 20h4v-2a3 3 0 0 0-5.4-1.9M17 20h-4m4 0v-2m-4 2v-2M9 20H4v-2a3 3 0 0 1 5.4-1.9M9 20v-2M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'task-create': 'M12 5v14M5 12h14',
  // ... 中间省略 ...
  'support/new': 'M12 5v14M5 12h14',
};
```

### 3.8 session store 的 hasPermission（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
},
```

### 3.9 SupportListView.spec.ts 的测试写法（原文，照这个风格写测试）

出处：`apps/web/src/views/support/SupportListView.spec.ts`

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));

import SupportListView from './SupportListView.vue';
import { listSupportTickets } from '../../api/support';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listSupportTickets);

const ITEMS: SupportTicket[] = [
  {
    id: '1',
    ticketNo: 'ST-20261214-0001',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2026-12-20',
    contact: '张三',
    priority: 'P1',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '销售一',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(SupportListView, { global: { plugins: [pinia] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({
    items: ITEMS,
    page: 1,
    pageSize: 20,
    total: 1,
  });
});

describe('support list roles', () => {
  it('销售仅显示我提交的页签，请求 scope=mine 且无分数列', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).not.toContain('内部支持');
    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
  });
});
```

### 3.10 PageHeader 组件（原文，从现有页面引用方式确认）

出处：`apps/web/src/views/support/SupportListView.vue` 的头部写法（本任务列表页头部照此风格，但用 PageHeader 组件）

```html
<header class="support-head">
  <div>
    <h1>支持中心</h1>
    <p class="support-subtitle">客户支持单提交、处理与验收</p>
  </div>
  <BaseButton
    v-if="canCreate"
    type="button"
    variant="primary"
    size="sm"
    @click="router.push('/support/new')"
  >
    新建支持单
  </BaseButton>
</header>
```

**注意**：任务大纲要求「页面头部用现有 PageHeader 组件」。PageHeader 组件的具体 props 以 `apps/web/src/components/` 下实际文件为准。如果 PageHeader 组件不存在或 props 不明确，按以下方式处理：在 `ProjectListView.vue` 里用 `<PageHeader title="项目" subtitle="项目只做协作与进度汇总，不做个人排名" />`，右侧按钮通过默认插槽传入。**写代码前先打开 `apps/web/src/components/` 确认 PageHeader 的实际文件名和 props**。

### 3.11 Element Plus 按需导入方式（任务大纲原文）

出处：任务大纲

```
按需 import { ElTable, ElTableColumn, ElTag, ElProgress, ElInput, ElSelect, ElOption, ElButton, ElEmpty, ElSkeleton, ElAlert } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册
```

## 4 接口定义

### 4.1 listProjects

- **函数签名**：

```typescript
export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]>
```

- **HTTP 请求**：`GET /projects`，query 参数 `status`、`keyword`，只传非空值。
- **响应**：后端返回 `{ items: ProjectSummary[] }`，函数返回 `response.items`。
- **字段归一化**：数字字段用 `Number()` 归一化。具体字段见下方类型定义。

**请求示例**：

```typescript
// 无参数
await listProjects();

// 带状态
await listProjects({ status: 'active' });

// 带关键词
await listProjects({ keyword: '研发' });

// 带状态和关键词
await listProjects({ status: 'paused', keyword: '网关' });
```

**响应示例**（后端返回，函数内部处理后返回 items）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 getProject

- **函数签名**：

```typescript
export async function getProject(id: number): Promise<ProjectDetail>
```

- **HTTP 请求**：`GET /projects/:id`。
- **响应**：后端直接返回 `ProjectDetail` 对象，函数返回该对象。
- **字段归一化**：数字字段用 `Number()` 归一化。

**请求示例**：

```typescript
await getProject(1);
```

**响应示例**（后端返回，函数内部处理后返回）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 4.3 类型定义

```typescript
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  show_points: boolean;
  members: ProjectMember[];
}
```

**归一化规则**：
- `id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count` 用 `Number()` 归一化。
- `plan_start`、`plan_end`、`paused_at` 为 `null` 时保持 `null`，为字符串时保持字符串。
- `can_manage`、`show_points`、`is_pm`、`done` 用 `Boolean()` 归一化。
- `deliverables`、`members` 为数组时保持数组，为 `undefined` 或 `null` 时用 `[]`。

## 5 权限矩阵

| 角色 | 是否发请求 | 是否显示菜单 | 是否显示「新建项目」按钮 | 说明 |
|---|---|---|---|---|
| 销售 | 不发请求 | 不显示 | 不显示 | 无 `project.view` 权限，路由守卫拦截，菜单自然不显示 |
| 工程师（有 project.view） | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| 工程师（无 project.view） | 不发请求 | 不显示 | 不显示 | 路由守卫拦截 |
| 组长 | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| 经理 | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| BOSS | 发请求 | 显示 | 显示（`*` 包含 project.create） | 列表页正常显示 |
| 本项目 PM | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |

**说明**：
- 菜单显示由 `menu.ts` 的 `permission: 'project.view'` 控制，`AppShell.vue` 的 `canSee` 函数过滤。
- 路由守卫由 `router/index.ts` 的 `meta.permission: 'project.view'` 控制。
- 「新建项目」按钮由 `hasPermission('project.create')` 控制，`hasPermission` 来自 `usePermission` composable 或 `sessionStore.hasPermission`。
- 前端隐藏不等于安全，后端独立鉴权（PRJ-02A 已实现）。

## 6 业务规则与边界情况

### 6.1 状态快捷标签

- 标签列表固定为：全部、进行中、已暂停、已完成、已取消。
- 对应状态值：全部（无筛选）、进行中（`active`）、已暂停（`paused`）、已完成（`completed`）、已取消（`cancelled`）。
- 数量统计：基于**当前已加载的全部项目**（即 `listProjects()` 返回的完整列表，不含 status 筛选）在前端统计。
- 数量显示在标签文字后面，例如「进行中 3」。
- 切换标签时**前端过滤**，不重新请求接口。
- 默认选中「全部」。

**算例**：
- 已加载项目：`[active, active, paused, completed, cancelled]`
- 「全部」数量 = 5
- 「进行中」数量 = 2
- 「已暂停」数量 = 1
- 「已完成」数量 = 1
- 「已取消」数量 = 1
- 点击「已暂停」后，表格只显示 1 行（paused 项目）。

### 6.2 关键词搜索

- 输入框 placeholder：「搜索项目名称或编号」。
- 触发方式：回车（`@keyup.enter`）或 300ms 防抖（`@input` 后 300ms 无新输入则触发）。
- 触发后重新请求 `listProjects({ keyword })`，`keyword` 为 trim 后的值，空字符串不传。
- 防抖实现：用 `setTimeout` + `clearTimeout`，组件卸载时 `clearTimeout`。
- 关键词变化时，状态标签**保持当前选中状态**，但数量统计基于**新加载的全部项目**重新计算。

**算例**：
- 当前选中「进行中」，输入「研发」后触发请求 `listProjects({ keyword: '研发' })`。
- 返回 3 个项目：`[active, active, paused]`。
- 「全部」数量 = 3，「进行中」数量 = 2，「已暂停」数量 = 1，其他为 0。
- 表格显示 2 行（进行中且匹配「研发」的项目）。

### 6.3 状态筛选与关键词的组合

- 状态筛选在前端做，关键词筛选在后端做。
- 请求参数：`listProjects({ keyword })` 只传 keyword，不传 status。
- 前端过滤：`filteredProjects = allProjects.filter(p => activeStatus === 'all' || p.status === activeStatus)`。
- 关键词变化时重新请求，状态标签保持当前选中。

### 6.4 五态判断条件

按以下顺序判断：

1. **加载中**：`loading === true` → 显示 `ElSkeleton`（`<el-skeleton :rows="6" animated />`）。
2. **错误**：`loading === false && error !== ''` → 显示 `ElAlert`（type="error"，显示 error 文案）+ 「重试」按钮（`ElButton`，点击后重新调用 `load()`）。
3. **空（无项目）**：`loading === false && error === '' && allProjects.length === 0` → 显示 `ElEmpty`，description「暂无项目」。
4. **筛选后空**：`loading === false && error === '' && allProjects.length > 0 && filteredProjects.length === 0` → 显示 `ElEmpty`，description「没有符合条件的项目」。
5. **有数据**：`loading === false && error === '' && filteredProjects.length > 0` → 显示表格。

### 6.5 表格列

| 列 | 字段 | 显示方式 |
|---|---|---|
| 编号 | `code` | 等宽字体（`font-family: var(--font-mono)`），可点击跳详情 |
| 名称 | `name` | `router-link` 到 `/projects/:id`，可点击 |
| 状态 | `status` | 彩色圆点 + 中文：进行中（active，蓝）、已暂停（paused，琥珀）、已完成（completed，绿）、已取消（cancelled，灰） |
| PM | `pm_name` | 纯文本 |
| 成员数 | `member_count` | 纯文本，数字右对齐 |
| 任务 | `task_accepted/task_total` | 纯文本，格式 `3/10` |
| 进度 | `progress` | `ElProgress` 线形，`stroke-width="6"`，显示百分比（`<el-progress :percentage="row.progress" :stroke-width="6" />`） |
| 周期 | `plan_start` ~ `plan_end` | 有值显示 `2025-01-01 ~ 2025-03-31`，无值（null）显示「—」 |
| 难度 | `difficulty` | 纯文本 |
| 优先级 | `priority` | 纯文本 |

**行点击跳详情**：`<el-table @row-click="handleRowClick">`，`handleRowClick(row)` 里 `router.push(\`/projects/${row.id}\`)`。名称列的 router-link 点击时阻止冒泡（`@click.stop`），避免重复跳转。

### 6.6 状态圆点颜色

用 CSS 变量，不写硬编码色值：

| 状态 | 中文 | CSS 变量 |
|---|---|---|
| `active` | 进行中 | `var(--state-info)`（蓝） |
| `paused` | 已暂停 | `var(--state-warning)`（琥珀） |
| `completed` | 已完成 | `var(--state-success)`（绿） |
| `cancelled` | 已取消 | `var(--muted)`（灰） |

**注意**：如果现有 CSS 变量名不是 `--state-info`、`--state-warning`、`--state-success`、`--muted`，以 `apps/web/src/styles/` 下实际定义的变量名为准。写代码前先确认。

### 6.7 新建项目按钮

- 仅 `hasPermission('project.create')` 时渲染。
- 点击后本任务只弹一个占位提示（例如 `ElMessage.info('新建项目功能即将上线')` 或简单的 alert），**不做弹窗**。
- 如果 `ElMessage` 不在允许导入的组件列表里，用 `window.alert('新建项目功能即将上线')` 或直接不响应点击。**本规格选择：点击后不响应（按钮存在但无操作），在代码注释里写明「下一个任务实现弹窗」**。

### 6.8 边界情况

- `plan_start` 或 `plan_end` 为 `null` 时，周期列显示「—」。
- `progress` 为 0 时，`ElProgress` 显示 0%，不报错。
- `task_total` 为 0 时，任务列显示 `0/0`。
- `member_count` 为 0 时，成员数列显示 `0`。
- 接口返回空数组 `[]` 时，显示「暂无项目」。
- 接口 reject 时，显示错误文案和「重试」按钮。
- 组件卸载时清理防抖 timer。

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectListView.spec.ts`

**Mock 方式**：
- `vi.mock('../../api/projects', () => ({ listProjects: vi.fn(), getProject: vi.fn() }))`
- `vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }), RouterLink: RouterLinkStub }))`
- 用 `createPinia` + `setActivePinia` + `useSessionStore().$patch({ roles, permissions })` 设置权限。
- Element Plus 组件在 jsdom 下查找用 class（`.el-table__row` 等）或 `data-testid`。**本规格选择：在模板里给关键元素加 `data-testid`**，测试里用 `wrapper.find('[data-testid="..."]')` 查找。

**前置数据**：

```typescript
const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '网关项目',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
  },
];
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `project list view > 加载后渲染 2 行` | `mockedListProjects.mockResolvedValue(PROJECTS)`，挂载，`await flushPromises()` | `wrapper.findAll('.el-table__row').length === 2`；`wrapper.text()` 包含「PRJ-001」「研发工作台」「83%」「张三」「3/10」 |
| 2 | `project list view > 点「已暂停」标签只剩 paused 项目` | 同上，挂载后点击「已暂停」标签 | `wrapper.findAll('.el-table__row').length === 1`；`wrapper.text()` 包含「网关项目」；`wrapper.text()` 不包含「研发工作台」 |
| 3 | `project list view > 接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects` | `mockedListProjects.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(PROJECTS)`，挂载，`await flushPromises()` | 第一次：`wrapper.text()` 包含错误文案；`wrapper.find('[data-testid="retry-button"]')` 存在。点击重试，`await flushPromises()`：`mockedListProjects` 被调用 2 次；`wrapper.findAll('.el-table__row').length === 2` |
| 4 | `project list view > 空数组显示「暂无项目」` | `mockedListProjects.mockResolvedValue([])`，挂载，`await flushPromises()` | `wrapper.text()` 包含「暂无项目」 |
| 5 | `project list view > 无 project.create 权限不显示「新建项目」按钮` | `mockedListProjects.mockResolvedValue(PROJECTS)`，`mountView(['engineer'], ['project.view'])`，`await flushPromises()` | `wrapper.find('[data-testid="create-project-button"]')` 不存在 |
| 6 | `project list view > 有 project.create 权限显示「新建项目」按钮` | `mockedListProjects.mockResolvedValue(PROJECTS)`，`mountView(['manager'], ['project.view', 'project.create'])`，`await flushPromises()` | `wrapper.find('[data-testid="create-project-button"]')` 存在 |
| 7 | `project list view > 关键词搜索触发重新请求` | `mockedListProjects.mockResolvedValue(PROJECTS)`，挂载，`await flushPromises()`，在搜索框输入「研发」并触发回车 | `mockedListProjects` 被调用 2 次，第二次参数包含 `{ keyword: '研发' }` |

**测试触发方式**：
- 点击标签：`await wrapper.find('[data-testid="status-tab-paused"]').trigger('click')`。
- 点击重试：`await wrapper.find('[data-testid="retry-button"]').trigger('click')`。
- 搜索框输入：`await wrapper.find('[data-testid="keyword-input"]').setValue('研发')`，然后 `await wrapper.find('[data-testid="keyword-input"]').trigger('keyup.enter')`。
- 防抖测试（可选）：用 `vi.useFakeTimers()` + `vi.advanceTimersByTime(300)`。

**已有用例不得删除**：本任务只新增测试文件，不修改任何已有测试文件。

## 8 明确不准动的地方

1. **`apps/web/src/api/client.ts`**：不修改。
2. **`apps/web/src/stores/session.ts`**：不修改。
3. **`apps/web/src/composables/usePermission.ts`**：不修改。
4. **`apps/web/src/components/` 下所有文件**：不修改。
5. **`apps/web/src/views/support/` 下所有文件**：不修改。
6. **`apps/web/src/views/` 下除 `projects/` 目录外的所有文件**：不修改。
7. **`apps/web/src/router/index.ts`**：只新增 2 条路由，其他内容不动。
8. **`apps/web/src/config/menu.ts`**：只新增 1 个菜单项，其他内容不动。
9. **`apps/web/src/layouts/AppShell.vue`**：只在 `MENU_GROUP_TITLES` 加 `projects: '工作'`，在 `menuIconPaths` 加 `projects` 图标路径，其他内容不动。
10. **后端所有文件**：不修改。
11. **`packages/shared/` 下所有文件**：不修改。
12. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 存在，导出 `listProjects`、`getProject`、`ProjectSummary`、`ProjectDetail`、`ProjectMember`、`ProjectStatus` 类型。
2. `listProjects` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects`，query 参数只传非空值。
3. `getProject` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects/:id`。
4. 类型字段名与后端 snake_case 一致（`pm_id`、`pm_name`、`member_count`、`task_total`、`task_accepted`、`plan_start`、`plan_end`、`can_manage`、`show_points`、`user_id`、`display_name`、`member_role`、`is_pm`、`open_task_count`、`paused_at`、`created_at`），不做 camelCase 转换。
5. 数字字段用 `Number()` 归一化。
6. `apps/web/src/views/projects/ProjectListView.vue` 存在，用 Element Plus 按需导入（`ElTable`、`ElTableColumn`、`ElTag`、`ElProgress`、`ElInput`、`ElSelect`、`ElOption`、`ElButton`、`ElEmpty`、`ElSkeleton`、`ElAlert`），并 import 对应 `element-plus/es/components/<name>/style/css`。
7. 列表页头部用 PageHeader 组件，标题「项目」，副标题「项目只做协作与进度汇总，不做个人排名」。
8. 状态快捷标签：全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计。
9. 状态标签切换时前端过滤，不重复请求；关键词变化重新请求。
10. 关键词搜索：回车或 300ms 防抖后重新请求 `keyword`。
11. 表格列完整：编号（等宽字体）、名称（router-link 到 `/projects/:id`）、状态（彩色圆点+中文）、PM、成员数、任务（`task_accepted/task_total`）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（`plan_start ~ plan_end`，无则「—」）、难度、优先级。
12. 行点击跳详情。
13. 五态齐全：加载中 ElSkeleton；错误 ElAlert + 重试按钮；空 ElEmpty「暂无项目」；筛选后空 ElEmpty「没有符合条件的项目」；有数据表格。
14. 「新建项目」按钮仅 `hasPermission('project.create')` 时显示。
15. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，只显示 PageHeader「项目详情」和「建设中」。
16. `apps/web/src/router/index.ts` 新增 2 条路由：`projects`（`meta: { title: '项目', permission: 'project.view' }`）和 `projects/:id`（`meta: { title: '项目详情', permission: 'project.view' }`）。
17. `apps/web/src/config/menu.ts` 在「团队计划」之后新增 `{ key: 'projects', label: '项目', path: '/projects', permission: 'project.view' }`。
18. `apps/web/src/layouts/AppShell.vue` 的 `MENU_GROUP_TITLES` 加 `projects: '工作'`，`menuIconPaths` 加 `projects` 图标路径。
19. `apps/web/src/views/projects/ProjectListView.spec.ts` 存在，第 7 节列出的 7 个用例全部通过。
20. 没有修改第 8 节列出的任何不准动的文件。
21. 测试命令 `pnpm --filter @rdw/web test -t "project list view"` 全部通过。
22. 构建命令 `pnpm --filter @rdw/web build` 无报错。
## 10 总管审核修正（优先级高于上文）
1. 状态圆点颜色用现有变量：active → var(--accent)，paused → var(--warn)，completed → var(--success)，cancelled → var(--muted)。等宽字体若 tokens.css 没有 --font-mono，就用 ui-monospace, SFMono-Regular, Menlo, monospace 字体栈（这是字体不是颜色，允许）。
2. 允许范围额外包含占位文件 apps/web/src/views/projects/ProjectDetailView.vue（只放 PageHeader「项目详情」+「建设中」文字），下一个任务会整体替换。
3. ElTable 在 jsdom 下若 .el-table__row 不渲染（宽度为 0 导致），测试改为给每行名称单元格加 data-testid="project-row-name" 并按它计数；写手自行选择能稳定通过的方式，写进 concerns。
4. 「新建项目」按钮点击暂不响应，代码注释写明「PRJ-05D 实现弹窗」。

~~~

### apps/web/AGENTS.md
~~~
# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。

## 1. 基本约定
- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。

## 2. UI 方针（照搬原型）
- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
- 每个页面实现五态：加载、空、错误、无权限、提交中。
- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。

## 3. 权限与路由
- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。

## 4. 表单与交互规则（来自手册）
- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。

## 5. 测试
- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。

## 6. 目录
`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。

~~~

### apps/web/src/api/client.ts
~~~
const BASE_URL = '/api';

/** 本地中文兜底文案：错误体不可解析或缺少 message 时使用。 */
const FALLBACK_MESSAGES_ZH: Record<string, string> = {
  INTERNAL_ERROR: '服务器内部错误，请稍后重试',
  VALIDATION_FAILED: '请求参数校验失败',
  AUTH_UNAUTHENTICATED: '未登录或登录已过期',
  AUTH_INVALID_CREDENTIALS: '账号或密码错误',
  AUTH_LOCKED: '账号已被锁定',
  PERM_FORBIDDEN: '没有操作权限',
  NOT_FOUND: '资源不存在',
  CONFLICT_DUPLICATE: '数据重复',
  CONFLICT_VERSION: '数据已被修改，请刷新后重试',
  RATE_LIMITED: '操作过于频繁，请稍后再试',
};

const DEFAULT_MESSAGE_ZH = '请求失败，请稍后重试';

/** 统一错误体结构（后端 ADR-0006）。 */
interface ApiErrorBody {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  requestId?: unknown;
}

/** 统一 API 错误，携带后端错误码与请求 ID。 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;

  constructor(params: {
    code: string;
    message: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

/** 401 时的默认处理：跳转登录页。 */
function defaultOnUnauthorized(): void {
  window.location.assign('/login');
}

let onUnauthorized: () => void = defaultOnUnauthorized;

/** 替换 401 处理回调（测试用）。 */
export function setOnUnauthorized(handler: () => void): void {
  onUnauthorized = handler;
}

/** 恢复默认 401 处理回调。 */
export function resetOnUnauthorized(): void {
  onUnauthorized = defaultOnUnauthorized;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`;
  if (!query) {
    return url;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 从本地中文文案表取兜底文案。 */
function fallbackMessage(code: string): string {
  return FALLBACK_MESSAGES_ZH[code] ?? DEFAULT_MESSAGE_ZH;
}

async function parseErrorBody(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    const parsed: unknown = await response.json();
    if (isRecord(parsed)) {
      body = parsed;
    }
  } catch {
    body = undefined;
  }

  const code = pickString(body?.code) ?? 'INTERNAL_ERROR';
  const message = pickString(body?.message) ?? fallbackMessage(code);
  const requestId = pickString(body?.requestId);
  const details = isRecord(body?.details) ? body.details : undefined;

  return new ApiError({
    code,
    message,
    status: response.status,
    details,
    requestId,
  });
}

/** 唯一 HTTP 出口：所有请求经此发起。 */
export async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const init: RequestInit = {
    method,
    credentials: 'include',
    headers,
  };

  if (method !== 'GET') {
    headers['X-Requested-With'] = 'rdw';
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
  }

  if (options.signal) {
    init.signal = options.signal;
  }

  const response = await fetch(buildUrl(path, options.query), init);

  if (response.status === 401) {
    // 先触发登录跳转回调，再抛出错误，避免跳转后继续执行后续逻辑。
    onUnauthorized();
    throw await parseErrorBody(response);
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json();
  return data as T;
}

export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export async function postForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'rdw' },
    body: formData,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw await parseErrorBody(response);
  }
  if (!response.ok) {
    throw await parseErrorBody(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const data: unknown = await response.json();
  return data as T;
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}

~~~

### apps/web/src/stores/session.ts
~~~
import type { RoleCode } from '@rdw/shared';
import { defineStore } from 'pinia';
import {
  getMe as getMeApi,
  login as loginApi,
  logout as logoutApi,
  type LoginPayload,
  type LoginResponse,
  type MeResponse,
} from '../api/auth';

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && ROLE_CODES.includes(value);
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function parseScopes(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const scopes: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') {
      scopes[key] = item;
    }
  }
  return scopes;
}

function parseSessionUser(value: unknown): SessionUser {
  if (!isRecord(value)) {
    throw new Error('无效的用户响应');
  }

  const id = value.id;
  const username = value.username;
  const displayName = value.displayName;
  const mustChangePassword = value.mustChangePassword;

  if (
    typeof id !== 'number' ||
    typeof username !== 'string' ||
    typeof displayName !== 'string' ||
    typeof mustChangePassword !== 'boolean'
  ) {
    throw new Error('无效的用户字段');
  }

  return { id, username, displayName, mustChangePassword };
}

function parseMeResponse(value: unknown): {
  user: SessionUser;
  roles: RoleCode[];
  permissions: string[];
  scopes: Record<string, string>;
} {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('无效的 /auth/me 响应');
  }

  return {
    user: parseSessionUser(value.user),
    roles: Array.isArray(value.roles) ? value.roles.filter(isRoleCode) : [],
    permissions: parseStringArray(value.permissions),
    scopes: parseScopes(value.scopes),
  };
}

export const useSessionStore = defineStore('session', {
  state: () => ({
    user: null as SessionUser | null,
    roles: [] as RoleCode[],
    permissions: [] as string[],
    scopes: {} as Record<string, string>,
    loading: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async fetchMe(): Promise<void> {
      this.loading = true;
      try {
        const data: MeResponse = await getMeApi();
        const parsed = parseMeResponse(data);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }
    },
    async login(payload: LoginPayload): Promise<void> {
      this.loading = true;
      try {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};

        const loginResponse: LoginResponse = await loginApi(payload);
        this.user = parseSessionUser(loginResponse.user);

        if (Array.isArray(loginResponse.roles)) {
          this.roles = loginResponse.roles.filter(isRoleCode);
        }

        const meData: MeResponse = await getMeApi();
        const parsed = parseMeResponse(meData);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }

      const { router } = await import('../router');
      await router.push('/');
    },
    async logout(): Promise<void> {
      try {
        await logoutApi();
      } catch {
        // 即使服务端登出失败也清理本地状态，避免残留登录态。
      } finally {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
      }

      try {
        const { router } = await import('../router');
        await router.push('/login');
      } catch {
        // 路由跳转失败不抛出，避免本地清理后被误判为登出失败。
      }
    },
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
  },
});

~~~

### tools/prompts/spec-checklist.md
~~~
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

~~~