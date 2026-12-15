# PRJ-05B 第 0 轮 product 提示词（2026-12-15 15:29:46 北京时间）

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

# PRJ-05B 前端项目列表页（Element Plus）、项目 API 客户端、路由与菜单
前端 PRJ-05B：项目列表页。新页面用 Element Plus（PRJ-05A 已引入：按需 import { ElTable, ElTableColumn, ElTag, ElProgress, ElInput, ElSelect, ElOption, ElButton, ElEmpty, ElSkeleton, ElAlert } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册）。风格照 docs/design/ui-guidelines.md 与 reference-products.md 的 Plane 风格（紧凑表格行、状态用彩色圆点/标签、主色 indigo 来自 CSS 变量），页面头部用现有 PageHeader 组件。

允许写：apps/web/src/api/projects.ts（新建）、apps/web/src/views/projects/ProjectListView.vue（新建）、apps/web/src/views/projects/ProjectListView.spec.ts（新建）、apps/web/src/router/index.ts（只新增 2 条路由）、apps/web/src/config/menu.ts（只新增 1 个菜单项）、apps/web/src/layouts/AppShell.vue（只在 MENU_GROUP_TITLES 加 projects: '工作'，在 menuIconPaths 加 projects 图标路径）。

1. api/projects.ts：只经 client.ts 的 get/post/patch/del。本任务只实现 listProjects(params?: {status?: string; keyword?: string}) → Promise<ProjectSummary[]> 与 getProject(id) → Promise<ProjectDetail>，类型字段名与后端 snake_case 一致（见 PRJ-02A 规格 4.1/4.2 示例，直接用 snake_case，不做转换），数字字段 Number() 归一化。后续任务会往这个文件追加函数，导出类型 ProjectSummary、ProjectDetail、ProjectMember、ProjectStatus = 'active'|'paused'|'completed'|'cancelled'。
2. 路由：{ path: 'projects', name: 'projects', component: () => import('../views/projects/ProjectListView.vue'), meta: { title: '项目', permission: 'project.view' } } 和 { path: 'projects/:id', name: 'project-detail', component: () => import('../views/projects/ProjectDetailView.vue'), meta: { title: '项目详情', permission: 'project.view' } }。ProjectDetailView.vue 是下一个任务，本任务**新建一个最小占位组件**（只显示 PageHeader「项目详情」和「建设中」）以免构建失败——占位文件路径 apps/web/src/views/projects/ProjectDetailView.vue 也加入允许范围。
3. 菜单：menu.ts 在「团队计划」之后新增 { key: 'projects', label: '项目', path: '/projects', permission: 'project.view' }。销售没有 project.view，菜单自然不显示。
4. 列表页布局：PageHeader 标题「项目」，副标题「项目只做协作与进度汇总，不做个人排名」；右侧「新建项目」按钮仅 hasPermission('project.create') 显示，本任务点击后只 emit/打开占位（下一个任务实现弹窗）——本任务按钮先不渲染也可以，二选一，写进 concerns。顶部一行：状态快捷标签（全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计）+ 关键词搜索框（回车或 300ms 防抖后重新请求 keyword）。表格列：编号（code，等宽字体）、名称（可点击，router-link 到 /projects/:id）、状态（彩色圆点+中文：进行中/已暂停/已完成/已取消）、PM（pm_name）、成员数、任务（task_accepted/task_total）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（plan_start ~ plan_end，无则「—」）、难度、优先级。行点击也跳详情。
5. 五态：加载中 ElSkeleton；错误 ElAlert 显示错误文案 + 「重试」按钮；空（无项目）ElEmpty「暂无项目」；筛选后空「没有符合条件的项目」；有数据表格。状态标签切换时前端过滤（不重复请求），关键词变化重新请求。
6. 测试 ProjectListView.spec.ts（describe 'project list view'）：vi.mock('../../api/projects')；挂载时用 RouterLinkStub 或真实 memory router；用例：加载后渲染 2 行（名称、编号、进度文本 83%）；点「已暂停」标签只剩 paused 项目；接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects；空数组显示「暂无项目」；无 project.create 权限不显示「新建项目」按钮（若实现了按钮）。session store 的权限设置方式照现有 spec 写法。Element Plus 组件在 jsdom 下查找用 class（.el-table__row 等）或 data-testid，写清楚。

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

### docs/design/ui-guidelines.md
~~~
# 研发工作台 UI 设计规范（改版用）

日期：2026-12-15。用户 12/15 决定：前端不再强制与老板提供的原型一致，改为现代 SaaS 后台风格；后端接口、请求参数和返回字段不变。
说明：按 12/11 流程第 3 步应先出 UI 设计稿；本次交付时间紧，用本规范和逐页截图审核代替设计稿（偏差已记入 progress.md）。

## 1. 调研来源

| 项目 | 技术栈 | 借鉴点 |
|---|---|---|
| Vben Admin 5（约 3.4 万星） | Vue3 + shadcn 风格 + Tailwind，monorepo | 布局拆成 layout-ui / menu-ui / tabs-ui；侧栏可折叠、折叠后只显示图标并带 tooltip；顶栏放面包屑、全屏、主题、用户下拉；语义化 CSS 变量（background / foreground / card / border / primary / muted）支持明暗两套 |
| Soybean Admin（约 1.5 万星） | Vue3 + Naive UI + UnoCSS | 布局模块化：global-sider、global-header、global-breadcrumb、global-tab、global-content；主题变量分层（primary/info/success/warning/error 各 50–950 色阶，container 与 layout 两种背景）；一键切换明暗；卡片式内容区 |
| vue-pure-admin（约 2.1 万星） | Vue3 + Element Plus | 侧栏 + 顶栏 + 多标签页；表格工具栏（刷新、密度、列设置）；通知下拉；整体紧凑、信息密度高 |
| Art Design Pro（约 6 千星） | Vue3 + Element Plus + Tailwind | 强调视觉与体验：圆角卡片、统计卡片（数值 + 趋势 + 图标）、待办列表、表格头部工具条、流畅的主题切换动画；工作台由「统计卡 + 图表 + 待办」组成 |
| shadcn-vue | Vue3 + Tailwind，复制源码式组件 | 中性色为主、细边框、少阴影；Button / Badge / Card / Table / Empty / Skeleton / Toast / Dialog 的简洁样式；Badge 用浅底深字表示状态 |

结论：这些后台的共同点是「左侧分组导航 + 顶栏（面包屑、通知、用户）+ 中性背景上的圆角卡片 + 表格工具条 + 明暗主题」。本项目按这个方向改，不引入新组件库（现有基础组件已覆盖，避免依赖变动带来的不稳定），但组件外观对齐 shadcn 风格。

## 2. 设计令牌（CSS 变量）

- 背景：页面底色用中性浅灰（如 #f8fafc / zinc-50），卡片和侧栏用白色；深色主题用 zinc-950 底、zinc-900 卡片。
- 文字：主文字 zinc-900，次要文字 zinc-500，弱化文字 zinc-400；深色主题反过来。
- 主色：只用一个主色（建议 zinc-900 黑或 blue-600），用于主按钮、选中菜单、链接；状态色：成功 green、警告 amber、危险 red、信息 blue，均用「浅底 + 深字」。
- 边框：1px 细边框（zinc-200），阴影最多用于弹层（下拉、对话框、toast）。
- 圆角：卡片 12px，按钮和输入框 8px，徽标胶囊形。
- 间距：4 / 8 / 12 / 16 / 24 / 32。页面内边距 24px，卡片内边距 16–20px。
- 字号：正文 14px，辅助 12px，页面标题 20px，卡片标题 16px，数字卡数值 28px。字体：Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif（不加载外部字体）。
- 动效：150–200ms，颜色和透明度过渡，不做大幅位移。

## 3. 布局外壳

- 左侧导航宽 240px，可折叠到 64px（只显示图标，悬停显示名称）；折叠状态记在 localStorage。
- 导航按分组排列，分组标题小号灰字：「工作」（工作台、我的计划与任务、团队计划、新建任务）、「审批与结算」（验收中心、结算中心、我的积分与结算）、「协作」（支持中心、内容需求、工作建议、消息中心）、「设置」（用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置）。菜单项 = 线性图标 + 文字，当前项用浅底 + 主色文字。菜单仍按角色和权限显示，不能比原来多露菜单。
- 顶栏高 56px：左侧折叠按钮 + 面包屑；右侧消息铃铛（带未读数）、明暗切换、用户菜单（姓名、角色、退出）。
- 内容区左右 24px 内边距；页面顶部统一用 PageHeader（标题 + 一句说明 + 右侧主操作）。
- 原右上角四套主题（青春 / 极蓝 / 暖砂 / 夜里）改为浅色、深色两种；旧的 data-theme 值要兼容映射，避免本地已存的旧值导致样式丢失。

## 4. 基础组件

- Button：primary（主色底白字）、secondary（白底细边框）、ghost（无底）、danger；尺寸 sm / md；加载中显示 spinner 并禁用。
- Card：白底、细边框、圆角 12px、无阴影；可带标题栏和右侧操作。
- Badge：状态徽标，浅底深字，按状态映射颜色（草稿灰、进行中蓝、待验收琥珀、已验收绿、退回/阻塞红、已关闭灰）。
- Table：表头吸顶、表头浅灰底、行悬停浅底、数字右对齐、操作列放行内文字按钮或「…」菜单；上方是筛选条（搜索、下拉、日期），下方是分页。
- EmptyState：图标 + 原因说明 + 下一步按钮（例如「暂无任务」+「新建任务」）。
- Skeleton：列表和卡片加载时显示灰色骨架块。
- Toast：右上角弹出，成功绿、失败红，3 秒自动消失。
- 对话框：危险操作（删除、驳回、作废、发布结算）必须二次确认，确认按钮用 danger。

## 5. 工作台

- 每个角色顶部一排关键数字卡（3–5 张）：标题、数值、单位，必要时附一句说明；卡片可点击进入对应列表。
- 下方左侧「我待处理」列表（待验收、待评估、待确认等，按角色不同），右侧「本月任务 / 通知」。
- BOSS 和经理看到全公司 / 团队范围的数据；工程师看到本人数据；销售看到支持单和内容需求。

## 6. 表单

- 标签在输入框上方，必填标红星；错误信息显示在字段下方。
- 表单底部操作区右对齐：取消（secondary）+ 提交（primary）。
- 日期范围继续使用现有 DateRangePicker。

## 7. 可用性要求

- 支持中心：内部人员（非销售）默认打开「内部支持」标签；销售默认「我提交的支持单」。
- 空状态不能只写「暂无数据」，要说明原因并给下一步。
- 权限不足时不显示按钮，而不是点了才报错；接口 403 的提示要说明是权限问题。
- 所有可点击元素有 hover 和 focus-visible 样式。

## 8. 审核要求

- 每批截 5 个角色的首页和关键页面，检查错位、遮挡、空白、文字溢出、深色主题对比度。
- 四项检查、冒烟测试、浏览器完整演示全部通过后才合入；按钮文字变化时同步更新 rd-ui 演示脚本。

~~~

### docs/design/reference-products.md
~~~
# 同类开源项目借鉴清单（第二批前端改版用）

日期：2026-12-15。星数通过 GitHub API 于 2026-12-15 查询。说明、功能描述取自各项目官方文档和 README（同日读取）。
通用后台框架（Vben、Soybean、vue-pure-admin、shadcn-vue）已在 `ui-guidelines.md` 里整理过，本文不重复，只看「研发项目管理 / 工单」类产品。
范围：只做前端设计借鉴，后端接口不变。
诚实说明：我只读到了文档和 README 的文字，没有亲自打开各产品的演示站点看真实界面；下面写的交互都来自文档文字描述。没读到的地方写「未核实」。

## 1. 项目概要（一项目一行）

| 项目 | 星数（2026-12-15） | 链接 | 一句话 | 是否读到相关文档 |
|---|---|---|---|---|
| Plane | 64,247 | https://github.com/makeplane/plane | 开源版 Jira / Linear；任务详情「左正文 + 右属性栏」，列表/看板/表格/日历/时间线五种布局，有 Intake（外部请求分诊） | 读了：工作项创建与编辑、详情页、评论与活动、布局、Intake、Your Work |
| Huly | 28,339（页面搜索摘要里为 28,271，以 API 为准） | https://github.com/hcengineering/platform | Linear / Jira / Slack 的一体化替代品，带收件箱 | 只读到 Inbox 文档；任务界面未核实 |
| OpenProject | 18,315 | https://github.com/opf/openproject | 老牌项目管理；工作包表格 + 右侧分屏详情，通知中心，Gantt 与看板 | 读了：视图、编辑、批量编辑、右键菜单、删除、通知中心 |
| Leantime | 12,225 | https://github.com/Leantime/leantime | 面向「非专业项目经理」的项目管理，主打简单易用；有「我的工作」首页截图（mywork） | 只读到 README；具体界面交互未核实 |
| Zammad | 6,199 | https://github.com/zammad/zammad | 开源客服工单系统；工单详情对话流，内部备注与对客回复分开，带 SLA | 读了：工单操作文档、SLA 配置文档 |
| Chatwoot | 41,473 | https://github.com/chatwoot/chatwoot | 开源客服台；回复与「私有备注」一键切换，琥珀色高亮 | 读了：官网功能页、私有备注功能页 |
| Vikunja | 6,362 | https://github.com/go-vikunja/vikunja | 轻量任务管理；列表 / 甘特 / 表格 / 看板四种视图，Quick Add Magic | 读了：官网 features、README |
| 禅道 ZenTao | 1,740（GitHub 镜像库 easysoft/zentaopms，国内主要在 gitee，那边星数未核实） | https://github.com/easysoft/zentaopms | 国内最常见的研发管理系统（产品、项目、测试、任务、Bug） | 只读到 README 的设计理念；界面交互未核实 |

只查了星数、没读文档的候选（不作为借鉴依据）：
- Focalboard 26,590。README 写明「目前无人维护」，不建议参考。
- Kanboard 10,011。
- Redmine 6,114（GitHub 镜像）。
- Taiga：taiga-back 仓库 858 星；Taiga 前后端分仓，总星数未核实。

## 2. 借鉴点 → 在我们哪个页面怎么用

### 2.1 任务详情页（TaskDetailView.vue）

1. **左正文、右属性栏（Plane）**
   - 来源：Plane 详情页：标题、描述在左，右侧栏按组可折叠，底部显示「创建人、创建时间、最后更新、完成时间」。
   - 我们怎么用：TaskDetailView 改成两栏。左边：标题、描述、证据附件、活动记录。右边：属性卡片，包含状态、负责人、人天、起止日期、类型、所属计划月份、组长，底部灰字写创建人、创建时间、更新时间。窄屏时右栏折到正文下面。
2. **点字段就地编辑（Plane、OpenProject）**
   - 来源：Plane「点标题即可改，点状态 / 优先级 / 负责人 / 日期即可改」，每次修改自动保存并记入活动。OpenProject「点任意字段修改，描述点对勾保存，其他字段回车保存，顶部出绿色提示」。
   - 我们怎么用：草稿和「未开始」状态的任务，右栏每个字段是一个可点的值：点标题变输入框、点日期弹日期选择、点负责人弹下拉。这直接解决用户的「还没设定完不能修改」。进行中任务只开放负责人、日期、人天备注等业务允许的字段，不允许的字段显示为普通文字，不显示编辑图标。每次保存弹一个 toast「已保存」。
3. **状态用徽标下拉切换（OpenProject）**
   - 来源：OpenProject「点当前状态，在下拉里选新状态」，不同类型的可选状态不同。
   - 我们怎么用：详情页顶部状态徽标做成按钮，点开只列出当前状态在当前角色下允许的下一个状态（草稿 → 开始；进行中 → 提交验收；待验收 → 通过 / 打回，仅经理或组长可见）。不允许的状态不出现，不要出现点了才报错。
4. **操作按钮：主操作放右上，次要放「…」菜单（Plane、OpenProject）**
   - 来源：Plane 头部放「审批 / 驳回」（在待审批时出现）、订阅、复制链接，「…」菜单里放复制、归档、移入回收站；OpenProject 的「…」菜单放复制、移动、删除。
   - 我们怎么用：PageHeader 右侧只放当前状态下最重要的一个按钮（草稿「开始」、进行中「提交验收」、待验收「通过」+「打回」）。「取消任务」「复制」放进「…」菜单。
5. **取消 / 删除的确认方式（Plane）**
   - 来源：Plane「移入回收站」点后只弹一个确认框，不要求填原因；已完成或已取消的才能归档；删除可在回收站恢复 60 天。
   - 我们怎么用：草稿和未开始任务取消，只弹确认框「确定取消这个任务吗？」，按钮「取消任务」用 danger 色，不必填原因。已开始的任务取消，弹窗里加一个选填的「原因」文本框，不填也能提交。后端若强制必填，需另行评估，这里只写前端交互。
6. **活动记录与评论分开（Plane）**
   - 来源：Plane「活动是系统写的、不可改；评论是用户写的、可编辑」，两者在同一时间线里穿插，评论框在底部，回车提交、Shift+回车换行。
   - 我们怎么用：详情页底部做一条时间线：系统事件（状态变更、改负责人、改日期）用灰色小字一行；评论 / 打回意见用带头像的气泡。评论框固定在时间线底部。
7. **描述历史版本、子任务进度条（Plane）**——本次不做，仅记录。

### 2.2 任务列表（MyWorkView、TeamPlanView）

8. **默认视图标签：「分配给我 / 我创建的 / 逾期 / 最近更新」（OpenProject）**
   - 来源：OpenProject 默认视图包括「全部未关闭、最近活动、最近创建、逾期、我创建的、分配给我」。
   - 我们怎么用：MyWorkView 顶部放一排标签：「全部 / 进行中 / 待验收 / 已逾期 / 草稿」，右侧显示数量；选中项记在 URL query。比起一堆下拉筛选，演示时一点就切换。
9. **列表可以按负责人 / 状态分组（Plane 的 List 布局）**
   - 来源：Plane 列表布局可按优先级、负责人、标签分组，组头可折叠。
   - 我们怎么用：TeamPlanView 增加「分组：按人 / 按状态」切换。按人分组时，组头显示「姓名 + 本月计划人天 / 已完成人天」，正好对应「按人天计量」。
10. **看板视图，拖卡片换状态（Plane、Vikunja、Leantime）**
    - 来源：这三个都有看板；Plane 文档写「拖卡片换列以更新状态」。
    - 我们怎么用：TeamPlanView 加「列表 / 看板」切换，看板四列（进行中、待验收、已验收、已取消）。但待验收 → 已验收必须走验收中心，不允许拖动直接通过；因此本批只做看板只读展示，拖动不做。
11. **快速新增：只输入标题回车（Plane Quick add、Vikunja Quick Add Magic）**
    - 来源：Plane 在列表底部「新建」，只填标题回车，其他字段用默认；还有创建后继续的「Create more」开关。
    - 我们怎么用：NewTaskView 保留完整表单；MyWorkView 列表底部加一行「+ 新建草稿」，输入标题回车，生成草稿任务，再进详情页补全。
12. **批量操作（OpenProject、Plane 表格）**
    - 来源：OpenProject 用 Ctrl / Shift 多选后右键批量编辑、批量删除；Plane 表格支持批量编辑。
    - 我们怎么用：AcceptanceView 表格第一列加勾选框，选中后表头上方浮出一条「已选 3 项  [批量通过] [取消选择]」。批量通过先弹确认框（现有「批量通过」已经有确认，沿用）。
13. **右键 / 「…」行菜单（OpenProject）**
    - 来源：右键或行尾「…」显示：打开详情、复制链接、复制 ID、复制、删除。
    - 我们怎么用：任务表格行尾加「…」菜单：打开详情、复制任务链接、取消任务（仅草稿 / 未开始）。

### 2.3 我的工作 / 收件箱 / 首页（DashboardView、NotificationsView、HomeView）

14. **「我的工作」顶部三个数字 + 按状态的分布（Plane Your Work）**
    - 来源：Plane Your Work 顶部显示「我创建的、分配给我的、我订阅的」数量，下面是按状态的工作量分布（未开始 / 进行中 / 已完成 / 已取消），再往下是最近活动。
    - 我们怎么用：工程师首页：数字卡「本月计划人天 / 已完成人天 / 待验收 / 已逾期」，下面一条按状态堆叠的横向进度条（草稿灰、进行中蓝、待验收琥珀、已验收绿），再往下「最近动态」。现有首页已经有数字卡，补上这条状态分布条和最近动态即可。
15. **通知中心：按任务聚合，点开在右侧分屏显示活动（OpenProject）**
    - 来源：OpenProject 通知中心每一行是一个有通知的工作包，右侧有未读数徽标；点一行在右边分屏打开活动，双击才全屏；左侧可按「被提到 / 分配给我 / 关注」过滤。
    - 我们怎么用：NotificationsView 做成左列表右预览：左边每行 = 一个任务或支持单 + 未读数，点击右侧显示最近几条变更和「去处理」按钮；左上角筛选「全部 / 待我处理 / 提到我」。
16. **收件箱：鼠标悬停显示快捷操作，圆形勾选归档（Huly）**
    - 来源：Huly 收件箱顶部分类（全部 / 任务 / 文档 / 私信 / 消息），悬停显示操作，圆形勾选即归档，右上角有「全部标为已读」。
    - 我们怎么用：消息中心每行右侧悬停出现「标为已读」，顶部「全部已读」按钮。
17. **Leantime 的「我的工作」首页**——README 里有截图文件名 mywork-v3.5.png，但我没有看到图，具体布局未核实，只作为「存在这种首页」的参考。

### 2.4 验收 / 评审流程（AcceptanceView）

18. **审批人在详情头部看到「通过 / 打回」，只在待审批状态出现（Plane）**
    - 来源：Plane 详情页头部「待你审批时才出现 Approve 和 Reject」。
    - 我们怎么用：验收详情抽屉的头部固定「通过」（primary）和「打回」（danger 次级）。非待验收状态、非经理 / 组长，这两个按钮根本不渲染。
19. **打回必须有意见，通过可以不填（通用做法，Plane 文档未明说，这条是我们自己的设计）**
    - 我们怎么用：打回弹窗里意见必填，通过弹窗只有确认和选填备注。
20. **证据区放在左侧正文，评审意见放在时间线（来自 Plane 详情页结构，应用是我们的推断）**
    - 我们怎么用：验收详情左边：任务说明、提交的证据（图片缩略图可点开、文件列表、链接）；右边属性栏：负责人、人天、提交时间；底部时间线里记录打回历史。

### 2.5 支持单详情（SupportDetailView）

21. **内部备注与对客回复分开，视觉上一眼可辨（Zammad、Chatwoot）**
    - 来源：Zammad 文章类型有「备注」「电话」「邮件」，备注默认内部可见，内部可见的显示为「淡红色虚线边框」，用锁图标切换可见性。Chatwoot 在回复和私有备注之间用 Alt+P 切换，私有备注用琥珀色高亮，并标注「仅团队可见」。
    - 我们怎么用：SupportDetailView 的对话流里，销售可见的「对客回复」是白底气泡；「内部评估」整块放在右侧或下方的一张琥珀浅底卡片里，卡片标题带锁图标和「仅内部可见，销售看不到」。销售角色根本不渲染这块（保持权限不变）。
22. **回复框顶部的模式切换标签（Chatwoot）**
    - 我们怎么用：回复框上方两个标签「回复提交人」和「内部备注」，切到内部备注时输入框背景变琥珀浅色，按钮文字变成「添加内部备注」。
23. **内部评估做成属性栏里的结构化字段（Zammad 的工单属性：组、优先级、负责人）**
    - 来源：Zammad 文档提到工单属性有组、优先级、负责人，改完要点底部「Update」按钮才生效；改标签和改标题除外。
    - 我们怎么用：右栏「处理人、根因、处理动作、验证、关联任务」五个字段，处理人是下拉，根因用单选，处理动作和验证是多行文本，关联任务是搜索选择。底部固定一条操作栏，有未保存改动时显示「保存评估」按钮。这样空字段也是一个明确的待填位置，不会整块空白。
24. **SLA 倒计时显示（Zammad 概念）**
    - 来源：Zammad 的 SLA 有三个时间：首次响应、后续更新、解决时间，到点就升级；pending / closed 状态不计时。
    - 我们怎么用：S1 / S2 / S3 等级徽标旁边，加一个小字「距首次响应还剩 2 小时」或红色「已超时 1 小时」。时限数值要用我们需求文档里的规则；如果需求里没写，就不要显示假数字，这条先不做。
25. **优先级、标签放在单列表行里（Chatwoot 会话列表概念）**——未读到具体界面，未核实，不用。

### 2.6 外部请求 / 内容需求 / 申诉（Plane Intake）

26. **Intake 流程：待处理 → 接受 / 拒绝 / 延后 / 标记重复（Plane）**
    - 来源：Plane Intake：外部提交先进「待处理」；管理员点「接受」，弹窗里可改详情并选状态，点「加入项目」；「拒绝」后进入已取消；「延后」选一个日期稍后再看；「标记重复」选一个已有任务。提交人（访客）只能看到自己提交的。
    - 我们怎么用：ContentDemandView 和申诉页：列表顶部标签「待处理 / 已延后 / 已关闭」；处理按钮「接受」「拒绝」；拒绝必须填理由，接受弹窗预填信息。提交人只看到自己提交的（和权限一致）。「延后」和「标记重复」这次不做。
27. **关闭窗口时问「保存草稿吗？」（Plane）**
    - 来源：Plane 新建弹窗里输入过内容后关闭，会问「保存到草稿 / 放弃 / 取消」。
    - 我们怎么用：NewTaskView、SupportNewView 有未提交的修改时，点返回或切换页面，弹出确认「有未保存的内容」，三个按钮：保存草稿、放弃、继续编辑。

### 2.7 空状态、确认弹窗的写法

28. **确认弹窗写成「动作 + 对象 + 后果」，按钮用动词（Plane）**
    - 来源：Plane「Move to trash」弹窗的确认按钮就叫「Move to trash」，不是「确定」；文档写明删除后可在回收站恢复 60 天。
    - 我们怎么用：全站确认弹窗按钮文字改成具体动词：「取消任务」「通过验收」「打回」「发布结算」，不用「确定」。正文写后果，例如「取消后任务不再计入本月人天，可以重新创建」。
29. **空状态说原因 + 给下一步（ui-guidelines 已有，这里补具体文案）**
    - 我们怎么用：我的任务空：「本月还没有任务」+ [新建任务]；验收中心空：「没有待验收的任务」，文字解释「工程师提交验收后会出现在这里」；支持单内部评估空：显示「尚未评估」+ [开始评估]，而不是空白。
30. **操作成功的反馈（OpenProject、Plane）**
    - 来源：OpenProject 保存后顶部出现绿色提示；Plane 创建后右下角提示并附「打开」链接。
    - 我们怎么用：toast 带链接，例如「已创建任务 T-123  [查看]」。

## 3. 下午演示前最值得改的 10 条（按优先级）

排序依据：用户今天点名的痛点 > 演示路线上必经页面 > 前端改动小、不动后端。

1. **任务详情页改成左正文、右属性栏，字段点一下行内编辑**（2.1 的 1、2 条；Plane、OpenProject）。草稿 / 未开始任务全部字段可改，直接回应用户「还没设定完不能修改」。
2. **取消草稿或未开始任务只弹一个确认框，不要求原因；已开始的任务取消，原因改选填**（2.1 的第 5 条；Plane）。直接回应用户「取消还需要原因」。
3. **全站确认弹窗的按钮改成具体动词，正文写后果；去掉浏览器自带的小输入框**（2.7 的第 28 条；Plane）。
4. **支持单详情：对客回复与「内部评估」分开，内部评估放琥珀浅底卡片，带锁图标和「仅内部可见」**（2.5 的 21 条；Zammad、Chatwoot）。
5. **内部评估五个字段做成右侧属性栏，空字段显示「尚未评估 [开始评估]」，底部有未保存提示的「保存评估」按钮**（2.5 的 23 条；Zammad）。演示时不会再出现整块空白。
6. **详情页顶部状态徽标做成下拉，只列出当前角色允许的下一个状态；主操作按钮放右上，次要的收进「…」菜单**（2.1 的 3、4 条；OpenProject、Plane）。
7. **验收详情头部固定「通过 / 打回」，打回意见必填，通过只确认；非待验收或无权限的角色不渲染按钮**（2.4 的 18、19 条；Plane）。
8. **我的任务列表顶部加快捷标签：全部 / 进行中 / 待验收 / 已逾期 / 草稿，带数量**（2.2 的第 8 条；OpenProject）。
9. **详情页底部活动时间线：系统事件灰色单行，评论 / 打回意见用气泡，评论框固定在底部**（2.1 的第 6 条；Plane）。
10. **工程师首页加按状态分布的堆叠进度条和「最近动态」；通知页做成「左列表右预览」**（2.3 的 14、15 条；Plane Your Work、OpenProject）。若时间不够，只做进度条。

## 4. 不建议这次做的

- 看板拖卡片换状态（待验收 → 已验收必须走验收流程，会绕过权限）。
- 描述历史版本、子任务、依赖、投票（需求里没有）。
- SLA 倒计时：需求里没写时限就不要造数字。
- 延后、标记重复（Intake）。
- Huly、Leantime、禅道的具体界面：这次没读到文档，不能当依据；下次要用的话需要打开演示站点实际看。

## 5. 来源（2026-12-15 读取）

- Plane：docs.plane.so 的 work-items/work-item-details、core-concepts/issues/overview、core-concepts/issues/layouts、communication-and-collaboration/comments-and-activity、core-concepts/intake、your-work
- OpenProject：openproject.org/docs/user-guide/work-packages/（视图、编辑、复制 / 移动 / 删除）与 notifications
- Zammad：user-docs.zammad.org 的 work-with-tickets；admin-docs.zammad.org 的 slas
- Chatwoot：chatwoot.com/features、chatwoot.com/features/private-notes
- Vikunja：vikunja.io/features；README
- Huly：docs.huly.io/communication/inbox；README
- Leantime、ZenTao、Focalboard：各仓库 README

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

### apps/web/src/api/work-types.ts
~~~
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

export async function listWorkTypeOptions(): Promise<WorkType[]> {
  const response = await get<WorkTypeOptionsResponse>('/work-types/options');
  return response.items.map(toWorkType);
}

export interface CreateWorkTypeInput {
  code: string;
  category: string;
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
}

export function createWorkType(data: CreateWorkTypeInput): Promise<WorkType> {
  return post<WorkTypeApiRow>('/work-types', {
    body: {
      code: data.code,
      category: data.category,
      name: data.name,
      fixed_points: data.fixedPoints,
      default_days: data.defaultDays,
      accept_mode: data.acceptMode,
    },
  }).then(toWorkType);
}

export interface UpdateWorkTypeInput {
  name?: string;
  fixedPoints?: number;
  defaultDays?: number;
  acceptMode?: string;
  isActive?: boolean;
}

export async function updateWorkType(
  id: number,
  data: UpdateWorkTypeInput,
): Promise<WorkType> {
  if (data.isActive !== undefined) {
    const updated = await patch<WorkTypeApiRow>(`/work-types/${id}/active`, {
      body: { isActive: data.isActive },
    });
    return toWorkType(updated);
  }
  const updated = await patch<WorkTypeApiRow>(`/work-types/${id}`, {
    body: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.fixedPoints !== undefined
        ? { fixed_points: data.fixedPoints }
        : {}),
      ...(data.defaultDays !== undefined
        ? { default_days: data.defaultDays }
        : {}),
      ...(data.acceptMode !== undefined
        ? { accept_mode: data.acceptMode }
        : {}),
    },
  });
  return toWorkType(updated);
}

export function deleteWorkType(id: number): Promise<void> {
  return del(`/work-types/${id}`);
}

~~~

### apps/web/src/router/index.ts
~~~
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';
import AppShell from '../layouts/AppShell.vue';
import { useSessionStore } from '../stores/session';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { public: true, title: '无权限访问' },
  },
  {
    path: '/',
    component: AppShell,
    redirect: '/dashboard',
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '工作台', permission: 'workbench.view' },
      },
      {
        path: 'my-work',
        name: 'my-work',
        component: () => import('../views/MyWorkView.vue'),
        meta: { title: '我的计划与任务', permission: 'mywork.view' },
      },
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
      {
        path: 'tasks/:id',
        name: 'task-detail',
        component: () => import('../views/TaskDetailView.vue'),
        meta: { title: '任务详情', permission: 'mywork.view' },
      },
      {
        path: 'acceptance',
        name: 'acceptance',
        component: () => import('../views/AcceptanceView.vue'),
        meta: { title: '验收中心', permission: 'acceptance.review' },
      },
      {
        path: 'settlement',
        name: 'settlement',
        component: () => import('../views/SettlementView.vue'),
        meta: { title: '结算中心', permission: 'settlement.view' },
      },
      {
        path: 'my-points',
        name: 'my-points',
        component: () => import('../views/MyPointsView.vue'),
        meta: { title: '我的积分与结算', permission: 'points.view' },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('../views/NotificationsView.vue'),
        meta: { title: '消息中心', permission: 'notification.view' },
      },
      {
        path: 'suggestions',
        name: 'suggestions',
        component: () => import('../views/SuggestionsView.vue'),
        meta: { title: '工作建议', permission: 'suggestions.view' },
      },
      {
        path: 'support',
        name: 'support',
        component: () => import('../views/support/SupportListView.vue'),
        meta: { title: '支持中心', permission: 'support.view' },
      },
      {
        path: 'support/new',
        name: 'support-new',
        component: () => import('../views/support/SupportNewView.vue'),
        meta: { title: '新建支持单', permission: 'support.create' },
      },
      {
        path: 'support/:id',
        name: 'support-detail',
        component: () => import('../views/support/SupportDetailView.vue'),
        meta: { title: '支持单详情', permission: 'support.view' },
      },
      {
        path: 'content-demand',
        name: 'content-demand',
        component: () => import('../views/ContentDemandView.vue'),
        meta: { title: '内容需求', permission: 'content.request.view' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
      {
        path: 'settings',
        component: () => import('../views/settings/SettingsLayout.vue'),
        meta: { title: '设置', permission: 'settings.view' },
        children: [
          {
            path: '',
            redirect: '/settings/users',
          },
          {
            path: 'users',
            name: 'settings-users',
            component: () => import('../views/settings/UsersView.vue'),
            meta: { title: '用户管理', permission: 'user.manage' },
          },
          {
            path: 'org-units',
            name: 'settings-org-units',
            component: () => import('../views/settings/OrgUnitsView.vue'),
            meta: { title: '组织管理', permission: 'user.manage' },
          },
          {
            path: 'roles',
            name: 'settings-roles',
            component: () => import('../views/settings/RolesView.vue'),
            meta: { title: '角色与权限', permission: 'role.manage' },
          },
          {
            path: 'work-types',
            name: 'settings-work-types',
            component: () => import('../views/settings/WorkTypesView.vue'),
            meta: { title: '工作类型', permission: 'config.admin' },
          },
          {
            path: 'params',
            name: 'settings-params',
            component: () => import('../views/settings/ParamsView.vue'),
            meta: { title: '规则参数', permission: 'config.admin' },
          },
          {
            path: 'calendar',
            name: 'settings-calendar',
            component: () => import('../views/settings/CalendarView.vue'),
            meta: { title: '工作日历', permission: 'config.admin' },
          },
          {
            path: 'init',
            name: 'settings-init',
            component: () => import('../views/settings/InitView.vue'),
            meta: { title: '初始化', permission: 'config.admin' },
          },
          {
            path: 'ai',
            name: 'settings-ai',
            component: () => import('../views/settings/AiSettingsView.vue'),
            meta: { title: 'AI 设置', permission: 'settings.ai' },
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    routes,
  });

  router.beforeEach(async (to) => {
    const sessionStore = useSessionStore();

    if (to.meta.public === true) {
      return true;
    }

    if (!sessionStore.isLoggedIn) {
      try {
        await sessionStore.fetchMe();
      } catch {
        return { path: '/login', query: { redirect: to.fullPath } };
      }

      if (!sessionStore.isLoggedIn) {
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }

    if (typeof to.meta.permission === 'string' && !sessionStore.hasPermission(to.meta.permission)) {
      return { path: '/403' };
    }

    return true;
  });

  return router;
}

export const router = createAppRouter(createWebHistory());

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    public?: boolean;
    permission?: string;
    requiresAuth?: boolean;
  }
}

~~~

### apps/web/src/config/menu.ts
~~~
export interface MenuItem {
  key: string;
  label: string;
  icon?: string;
  path: string;
  permission?: string;
  children?: MenuItem[];
  hidden?: boolean;
}

export const menuItems: MenuItem[] = [
  {
    key: 'dashboard',
    label: '工作台',
    path: '/dashboard',
    permission: 'workbench.view',
  },
  {
    key: 'my-work',
    label: '我的计划与任务',
    path: '/my-work',
    permission: 'mywork.view',
  },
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
  {
    key: 'task-detail',
    label: '任务详情',
    path: '/tasks/:id',
    permission: 'mywork.view',
    hidden: true,
  },
  {
    key: 'acceptance',
    label: '验收中心',
    path: '/acceptance',
    permission: 'acceptance.review',
  },
  {
    key: 'settlement',
    label: '结算中心',
    path: '/settlement',
    permission: 'settlement.view',
  },
  {
    key: 'my-points',
    label: '我的积分与结算',
    path: '/my-points',
    permission: 'points.view',
  },
  {
    key: 'notifications',
    label: '消息中心',
    path: '/notifications',
    permission: 'notification.view',
  },
  {
    key: 'suggestions/view',
    label: '工作建议',
    path: '/suggestions',
    permission: 'suggestions.view',
  },
  {
    key: 'support/view',
    label: '支持中心',
    path: '/support',
    permission: 'support.view',
  },
  {
    key: 'content-demand',
    label: '内容需求',
    path: '/content-demand',
    permission: 'content.request.view',
  },
  {
    key: 'support/new',
    label: '新建支持单',
    path: '/support/new',
    permission: 'support.create',
    hidden: true,
  },
  {
    key: 'profile',
    label: '个人中心',
    path: '/profile',
  },
  {
    key: 'settings',
    label: '设置',
    path: '/settings/users',
    permission: 'settings.view',
    children: [
      {
        key: 'settings-users',
        label: '用户管理',
        path: '/settings/users',
        permission: 'user.manage',
      },
      {
        key: 'settings-roles',
        label: '角色与权限',
        path: '/settings/roles',
        permission: 'role.manage',
      },
      {
        key: 'settings-work-types',
        label: '工作类型',
        path: '/settings/work-types',
        permission: 'config.admin',
      },
      {
        key: 'settings-params',
        label: '规则参数',
        path: '/settings/params',
        permission: 'config.admin',
      },
      {
        key: 'settings-calendar',
        label: '工作日历',
        path: '/settings/calendar',
        permission: 'config.admin',
      },
      {
        key: 'settings-init',
        label: '初始化',
        path: '/settings/init',
        permission: 'config.admin',
      },
      {
        key: 'settings-ai',
        label: 'AI 设置',
        path: '/settings/ai',
        permission: 'settings.ai',
      },
    ],
  },
];

~~~

### apps/web/src/layouts/AppShell.vue
~~~
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import ThemeSwitcher from '../components/base/ThemeSwitcher.vue';
import { menuItems, type MenuItem } from '../config/menu';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getUnreadCount } from '../api/notifications';

const SIDEBAR_COLLAPSED_KEY = 'rdw-sidebar-collapsed';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const pageTitle = computed(() => {
  const title = route.meta.title;
  return typeof title === 'string' ? title : '研发工作台';
});

const userMenuOpen = ref(false);

const unreadCount = ref(0);
const badgeText = computed(() =>
  unreadCount.value > 99 ? '99+' : String(unreadCount.value),
);

let unreadTimer: ReturnType<typeof setInterval> | null = null;

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 角标轮询失败不影响页面使用。
  }
}

onMounted(async () => {
  await refreshUnread();
  unreadTimer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (unreadTimer !== null) {
    clearInterval(unreadTimer);
    unreadTimer = null;
  }
});

function canSee(item: MenuItem): boolean {
  if (item.hidden === true) {
    return false;
  }
  if (!item.permission) {
    return true;
  }
  return hasPermission(item.permission);
}

function filterMenu(items: MenuItem[]): MenuItem[] {
  return items
    .filter(canSee)
    .map((item) => {
      if (item.children && item.children.length > 0) {
        return { ...item, children: filterMenu(item.children) };
      }
      return item;
    })
    .filter((item) => !item.children || item.children.length > 0);
}

const visibleMenuItems = computed(() => filterMenu(menuItems));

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

interface NavSection {
  id: string;
  title: string;
  items: MenuItem[];
}

const navSections = computed<NavSection[]>(() => {
  const sections: NavSection[] = [];
  const insertedGroups = new Set<string>();
  let currentTitle = '';
  let currentId = '';
  let currentItems: MenuItem[] = [];

  const flush = () => {
    if (currentItems.length === 0) {
      return;
    }
    sections.push({
      id: currentId || `section:${sections.length}`,
      title: currentTitle,
      items: currentItems,
    });
    currentItems = [];
  };

  for (const item of visibleMenuItems.value) {
    const groupTitle = MENU_GROUP_TITLES[item.key] ?? '';

    if (groupTitle) {
      if (!insertedGroups.has(groupTitle)) {
        flush();
        insertedGroups.add(groupTitle);
        currentTitle = groupTitle;
        currentId = `group:${groupTitle}`;
        currentItems = [item];
      } else if (currentTitle === groupTitle) {
        currentItems.push(item);
      } else {
        flush();
        currentTitle = groupTitle;
        currentId = `group:${groupTitle}`;
        currentItems = [item];
      }
      continue;
    }

    if (currentTitle !== '') {
      flush();
      currentTitle = '';
      currentId = `section:${sections.length}:${item.key}`;
      currentItems = [item];
    } else {
      if (currentItems.length === 0) {
        currentId = `section:${sections.length}:${item.key}`;
      }
      currentItems.push(item);
    }
  }

  flush();
  return sections;
});

const menuIconPaths: Record<string, string> = {
  dashboard: 'M3 10.75 12 3l9 7.75M5 9.5V21h14V9.5M9 21v-5h6v5',
  'my-work': 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 8h6M9 12h6M9 16h4',
  'team-plan': 'M17 20h4v-2a3 3 0 0 0-5.4-1.9M17 20h-4m4 0v-2m-4 2v-2M9 20H4v-2a3 3 0 0 1 5.4-1.9M9 20v-2M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'task-create': 'M12 5v14M5 12h14',
  acceptance: 'M5 12.5l4.5 4.5L19 7.5',
  settlement: 'M3 12h4l2-7 4 14 2-7h6',
  'my-points': 'M4 19V5m0 14h16M7 15l4-5 3 3 5-7',
  notifications: 'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0',
  'suggestions/view': 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.3V16h6v-.2c0-.9.4-1.7 1-2.3A6 6 0 0 0 12 3z',
  'support/view': 'M5 12a7 7 0 0 1 14 0v2.5M5 12v3H3v-3M19 12v3h2v-3M7 17h2m4 0h2',
  'content-demand': 'M6 2h9l5 5v15H6V2zM14 3v5h5M8 12h8M8 16h5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  'settings-users': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  'settings-roles': 'M12 3.5l7.5 4.5v8L12 20.5l-7.5-4.5v-8L12 3.5zM9 12l3 3 5-5',
  'settings-work-types': 'M4 6h16M6 10h4v8H6zM12 10h6v8h-6z',
  'settings-params': 'M4 8h16M4 16h16M7 8V4M17 8V4M7 16v4m10-4v4',
  'settings-calendar': 'M7 3v4M17 3v4M3 9h18M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  'settings-init': 'M12 3v18M16 7l4 2-4 8-4-8 4-2z',
  'settings-ai': 'M12 3a7 7 0 0 1 6 10H6a7 7 0 0 1 6-10zM9 16h6M10 20h4',
  profile: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  'task-detail': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM14 2v6h6M16 13H8M16 17H8',
  'support/new': 'M12 5v14M5 12h14',
};

function getMenuIconPath(key: string): string {
  return menuIconPaths[key] ?? '';
}

function hasMenuIcon(key: string): boolean {
  return Boolean(menuIconPaths[key]);
}

function readSidebarCollapsed(): boolean {
  try {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return stored === 'true' || stored === '1';
  } catch {
    return false;
  }
}

const collapsed = ref(readSidebarCollapsed());

function toggleSidebar(): void {
  collapsed.value = !collapsed.value;
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed.value));
  } catch {
    // localStorage 不可用时仅应用内存状态
  }
}

function toggleUserMenu(): void {
  userMenuOpen.value = !userMenuOpen.value;
}

function closeUserMenu(): void {
  userMenuOpen.value = false;
}

async function handleLogout(): Promise<void> {
  closeUserMenu();
  await sessionStore.logout();
  await router.replace('/login');
}
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--collapsed': collapsed }">
    <aside
      class="app-shell__sidebar"
      :class="{ 'app-shell__sidebar--collapsed': collapsed }"
    >
      <div class="app-shell__brand">
        <span class="app-shell__brand-mark" aria-hidden="true">研</span>
        <span class="app-shell__brand-text">研发工作台</span>
      </div>

      <nav class="app-shell__nav" aria-label="主导航">
        <template v-for="section in navSections" :key="section.id">
          <div v-if="section.title" class="app-shell__nav-group-title">{{ section.title }}</div>
          <template v-for="item in section.items" :key="item.key">
            <template v-if="item.children && item.children.length > 0">
              <RouterLink
                v-for="child in item.children"
                :key="child.key"
                :to="child.path"
                class="app-shell__nav-item app-shell__nav-item--child"
                :title="collapsed ? child.label : undefined"
              >
                <svg
                  v-if="hasMenuIcon(child.key)"
                  class="app-shell__nav-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path :d="getMenuIconPath(child.key)" />
                </svg>
                <svg v-else class="app-shell__nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span class="app-shell__nav-label">{{ child.label }}</span>
              </RouterLink>
            </template>
            <RouterLink
              v-else
              :to="item.path"
              class="app-shell__nav-item"
              :title="collapsed ? item.label : undefined"
            >
              <svg
                v-if="hasMenuIcon(item.key)"
                class="app-shell__nav-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path :d="getMenuIconPath(item.key)" />
              </svg>
              <svg v-else class="app-shell__nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span class="app-shell__nav-label">{{ item.label }}</span>
            </RouterLink>
          </template>
        </template>
      </nav>
    </aside>

    <div class="app-shell__body">
      <header class="app-shell__topbar">
        <div class="app-shell__topbar-left">
          <button
            type="button"
            class="app-shell__collapse-btn"
            :aria-label="collapsed ? '展开侧边栏' : '折叠侧边栏'"
            @click="toggleSidebar"
          >
            <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M4 12h10M4 18h16" />
            </svg>
          </button>
          <nav class="app-shell__breadcrumb" aria-label="面包屑">
            <span class="app-shell__breadcrumb-item">研发工作台</span>
            <span class="app-shell__breadcrumb-sep">/</span>
            <span class="app-shell__breadcrumb-item app-shell__breadcrumb-item--current app-shell__page-title">
              {{ pageTitle }}
            </span>
          </nav>
        </div>

        <div class="app-shell__actions">
          <RouterLink to="/notifications" class="app-shell__icon-btn" aria-label="消息中心">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
            <span v-if="unreadCount > 0" class="app-shell__badge">{{ badgeText }}</span>
          </RouterLink>
          <ThemeSwitcher />
          <div class="app-shell__user-menu">
            <button
              type="button"
              class="app-shell__user-menu-trigger"
              :aria-expanded="userMenuOpen"
              @click="toggleUserMenu"
            >
              <span class="app-shell__user-name">
                {{ sessionStore.user?.displayName ?? sessionStore.user?.username ?? '未登录' }}
              </span>
              <span class="app-shell__user-role">{{ sessionStore.roles?.[0] ?? '用户' }}</span>
            </button>
            <div v-if="userMenuOpen" class="app-shell__user-dropdown">
              <RouterLink
                to="/profile"
                class="app-shell__user-dropdown-item"
                @click="closeUserMenu"
              >
                个人中心
              </RouterLink>
              <button
                type="button"
                class="app-shell__user-dropdown-item app-shell__user-dropdown-item--danger"
                @click="handleLogout"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="app-shell__main">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
}

.app-shell__sidebar {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 20px;
  width: 216px;
  padding: 16px 12px;
  background: var(--sidebar);
  border-right: 1px solid var(--border);
  overflow-y: auto;
  transition: width var(--motion) var(--ease);
}

.app-shell--collapsed .app-shell__sidebar {
  width: 64px;
  padding-right: 10px;
  padding-left: 10px;
}

.app-shell__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 32px;
  padding: 0 8px;
}

.app-shell__brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: var(--r-sm);
  background: var(--accent);
  color: var(--accent-on);
  font-size: 14px;
  font-weight: 650;
}

.app-shell__brand-text {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.app-shell--collapsed .app-shell__brand {
  justify-content: center;
  padding: 0;
}

.app-shell--collapsed .app-shell__brand-text {
  display: none;
}

.app-shell__nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-shell__nav-group-title {
  margin-top: 12px;
  padding: 0 10px 4px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.app-shell__nav-group-title:first-child {
  margin-top: 0;
}

.app-shell--collapsed .app-shell__nav-group-title {
  height: 1px;
  padding: 0;
  margin: 6px 8px;
  overflow: hidden;
  background: var(--border);
  color: transparent;
  font-size: 0;
}

.app-shell--collapsed .app-shell__nav-group-title:first-child {
  display: none;
}

.app-shell__nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 10px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  font-size: 13.5px;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__nav-item:hover {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.app-shell__nav-item.router-link-active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}

.app-shell__nav-item--child {
  height: 34px;
  padding-left: 16px;
  font-size: 13px;
}

.app-shell__nav-icon {
  width: 18px;
  height: 18px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-shell__nav-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-shell--collapsed .app-shell__nav-item {
  justify-content: center;
  padding: 0;
}

.app-shell--collapsed .app-shell__nav-item--child {
  padding: 0;
}

.app-shell--collapsed .app-shell__nav-label {
  display: none;
}

.app-shell__body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.app-shell__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  padding: 0 24px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.app-shell__topbar-left {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.app-shell__collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: var(--r-md);
  color: var(--fg-2);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__collapse-btn:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.app-shell__breadcrumb {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 13px;
  white-space: nowrap;
}

.app-shell__breadcrumb-sep {
  color: var(--border-strong);
}

.app-shell__breadcrumb-item--current {
  color: var(--fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-shell__actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.app-shell__icon-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__icon-btn:hover {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.app-shell__badge {
  position: absolute;
  top: 1px;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--radius-pill);
  background: var(--state-danger);
  color: var(--accent-on);
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
}

.app-shell__user-menu {
  position: relative;
}

.app-shell__user-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 10px;
  border-radius: var(--r-md);
  background: transparent;
  color: var(--fg);
  transition: background var(--motion) var(--ease);
}

.app-shell__user-menu-trigger:hover {
  background: var(--surface-2);
}

.app-shell__user-name {
  font-size: 12.5px;
  font-weight: 550;
}

.app-shell__user-role {
  padding: 2px 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.app-shell__user-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  display: flex;
  min-width: 140px;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-pop);
}

.app-shell__user-dropdown-item {
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 8px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  font-size: 12px;
  text-decoration: none;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__user-dropdown-item:hover {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.app-shell__user-dropdown-item--danger {
  color: var(--state-danger);
}

.app-shell__main {
  min-width: 0;
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}
</style>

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

### apps/web/src/views/support/SupportListView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import Pagination from '../../components/table/Pagination.vue';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));

const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');
const items = ref<SupportTicket[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const priorityFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await listSupportTickets({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(priorityFilter.value ? { priority: priorityFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
      scope: activeTab.value === 'all' ? 'all' : 'mine',
    });
    items.value = response.items;
    total.value = response.total;
    page.value = response.page;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function switchTab(tab: 'mine' | 'all'): Promise<void> {
  if (activeTab.value === tab) return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

function openDetail(id: string): void {
  void router.push(`/support/${id}`);
}

onMounted(load);
</script>

<template>
  <section class="support-list">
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

    <BaseError
      v-if="!canView"
      description="无权限访问支持中心（403）"
    />

    <template v-else>
      <div class="support-tabs">
        <button
          type="button"
          class="support-tab"
          :class="{ 'support-tab--active': activeTab === 'mine' }"
          @click="switchTab('mine')"
        >
          我提交的支持单
        </button>
        <button
          v-if="!isSales"
          type="button"
          class="support-tab"
          :class="{ 'support-tab--active': activeTab === 'all' }"
          @click="switchTab('all')"
        >
          内部支持
        </button>
      </div>

      <div class="support-filters">
        <select v-model="statusFilter" aria-label="状态筛选" @change="load">
          <option value="">全部状态</option>
          <option value="pending_evaluation">待评估</option>
          <option value="claimed">已领取</option>
          <option value="processing">处理中</option>
          <option value="pending_rd_acceptance">待研发验收</option>
          <option value="pending_review">待审核</option>
          <option value="closed">已关闭</option>
          <option value="cancelled">已作废</option>
        </select>
        <select v-model="priorityFilter" aria-label="优先级筛选" @change="load">
          <option value="">全部优先级</option>
          <option value="P0">P0</option>
          <option value="P1">P1</option>
          <option value="P2">P2</option>
          <option value="P3">P3</option>
        </select>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索单号/客户/型号"
          @keyup.enter="load"
        />
      </div>

      <BaseLoading v-if="loading" size="lg" text="支持单加载中..." />
      <BaseError v-else-if="error" retryable :description="error" @retry="load" />
      <BaseEmpty v-else-if="items.length === 0" description="暂无支持单" />

      <template v-else>
        <div class="support-table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>单号</th>
                <th>客户</th>
                <th>型号</th>
                <th>问题摘要</th>
                <th>档位</th>
                <th>优先级</th>
                <th>状态</th>
                <th>期望时间</th>
                <th>提交人</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td class="ticket-no">{{ item.ticketNo }}</td>
                <td>{{ item.customer }}</td>
                <td>{{ item.model ?? '—' }}</td>
                <td class="issue-cell">{{ item.issue }}</td>
                <td><SupportTierTag :tier="item.tier" /></td>
                <td><SupportPriorityTag :priority="item.priority" /></td>
                <td><SupportStatusTag :status="item.status" /></td>
                <td>{{ item.expectedAt ?? '—' }}</td>
                <td>{{ item.submitterName || '—' }}</td>
                <td>
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    @click="openDetail(item.id)"
                  >
                    查看详情
                  </BaseButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Pagination
          :page="page"
          :page-size="pageSize"
          :total="total"
          @update:page="handlePageChange"
        />
      </template>
    </template>
  </section>
</template>

<style scoped>
.support-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.support-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.support-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.support-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.support-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--border);
}

.support-tab {
  padding: 7px 10px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 11.5px;
}

.support-tab--active {
  border-bottom-color: var(--accent);
  color: var(--accent);
}

.support-filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.support-filters select,
.support-filters input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.support-filters input {
  min-width: 210px;
}

.support-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.support-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.support-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.support-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.support-table tr:last-child td {
  border-bottom: 0;
}

.ticket-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.issue-cell {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

~~~

### apps/web/src/views/support/SupportListView.spec.ts
~~~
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

  it('研发显示两个页签，切换内部支持请求 scope=all', async () => {
    const wrapper = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(wrapper.text()).toContain('内部支持');

    const internal = wrapper
      .findAll('button')
      .find((button) => button.text() === '内部支持');
    await internal?.trigger('click');
    await flushPromises();
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('非销售角色默认打开内部支持并请求 scope=all', async () => {
    mountView(['engineer'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('销售角色默认打开我提交的支持单并请求 scope=mine', async () => {
    mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
  });
});

describe('support list states', () => {
  it('加载、空、错误、无权限状态', async () => {
    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['engineer'], ['support.view']);
    expect(loading.text()).toContain('支持单加载中');

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(empty.text()).toContain('暂无支持单');

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(failed.text()).toContain('加载支持单失败');

    mockedList.mockClear();
    const forbidden = mountView(['engineer'], []);
    await flushPromises();
    expect(forbidden.text()).toContain('无权限访问支持中心');
    expect(mockedList).not.toHaveBeenCalled();
  });
});

~~~

### docs/pages.md
~~~
# 页面清单（pages.md）

> 项目：研发工作台 · 月度工作与积分管理（rd-workbench）　状态：草稿，待用户确认　版本：v0.1　日期：2026-12-11
> 标注：`[原文]` 手册/老板文档/原型明确给出｜`[建议]` 总管补充的默认｜`[待确认 Qxx]` 见 open-questions.md。
> 页面来源：用 Chrome headless 逐角色打开 `docs/source/rd-workbench-prototype.html`，并解析其 JS 数据结构（导航、角色权限、设置分区）得到；原始提取结果在 `docs/reference/prototype-extract.json`。
> 编号：本项目页面按 P-01 起顺序编号。手册正文引用的页面号（P-104、P-223、P-601、P-617、P-202）来自手册配套 PRD，我们没有那份文件，只能按功能对应：P-104=项目详情（成员只读视图）→本表 P-08；P-223=计划变更预览（项目任务锁定后变更）→本表 P-08/P-19 的变更预览抽屉；P-601=用户管理→P-27；P-617=建议规则→P-38；P-202 手册未说明功能（待补，Q25）。

**页面总数：45 个独立页面**（P-01～P-45），另有 3 个全局组件（C-01～C-03，不计入页面数）。优先级分布（12/11 更新）：P0 22 个、P0b 2 个（P-06、P-39，第一批砍线）、P1 13 个、P2 8 个（口径见 mvp-scope.md）。

角色缩写：**工**=工程师　**组**=研发组长　**经**=研发经理　**B**=BOSS　**销**=销售。一个用户可有多个角色，菜单取并集 `[原文 §2.7]`。

## 1. 页面总览

| 编号 | 页面 | 原型路由 | 可见角色 | 优先级 | 手册章节 |
|---|---|---|---|---|---|
| P-01 | 登录页 | `login` | 未登录用户 | P0 | §0 角色；§8.5 企微；老板文档「视角切换必须去掉」 |
| P-02 | 工作台 | `workbench` | 工 组 经 B 销（内容按角色不同） | P0 | §8.3 实时分数；§8.4 工作建议；§11 管理节奏 |
| P-03 | 我的计划与任务 | `mywork` | 工 组 经 B | P0 | §4 月度计划；§3.5 容量；§5.1.4 WIP；§9.3 |
| P-04 | 任务详情 | `task/:id` | 任务负责人、验收人、上级、同项目成员（按数据范围） | P0 | §3.6；§5.1；§6；§7；§9.3 |
| P-05 | 新建任务 | `new-task` | 工（仅本人，需上级确认） 组 经 B | P0 | §3.6；§4.2–4.3 计划校验；§7.1 DoD 模板；§5.1.1 |
| P-06 | 工作建议 | `suggestions` | 工 组 经 B 销 | P0b | §8.4；§8.6；§12.4 |
| P-07 | 项目列表 | `projects` | 工 组 经 B（销售不可见） | P1 | §3.6；§2.3–2.4 |
| P-08 | 项目详情 | `project/:id` | 工 组 经 B（项目成员/PM/观察者范围） | P1 | §3.6 |
| P-09 | 内容团队池 | `content-pool` | 工 组 经 B | P1 | §5.3.1；§5.3.4 |
| P-10 | 内容需求 | `content-demand` | 工 组 经 B 销 | P0 | §5.3.4；§12.4 |
| P-11 | 我的社区 | `community` | 工 组（经 B 按授权，Q20） | P1 | §5.4 |
| P-12 | 支持中心 | `support` | 工 组 经 B 销 | P0 | §5.2 |
| P-13 | 新建支持单 | `support/new` | 工 组 经 B 销 | P0 | §5.2.2；§5.2.4 |
| P-14 | 支持单详情 | `support/:id（原型路由 sales-ops/support/:id）` | 工 组 经 B 销（销售只看有限状态） | P0 | §5.2；§2.6 |
| P-15 | 我的积分与结算 | `points` | 工 组 经 B（销售不可见） | P0 | §8.1–8.3；§3.7；§6.4 |
| P-16 | 申诉与调分 | `appeals` | 工 组 经 B | P1 | §10.2；§9.3 |
| P-17 | 消息中心 | `notification-center` | 全部角色 | P0 | §8.5；§12.6 通知模板 |
| P-18 | 个人中心 | `profile` | 全部角色 | P0 | §12.2 字段权限；§8.5 |
| P-19 | 计划与任务（团队/本组） | `team-plan（含 task-center 子页）` | 组（本组） 经 B | P0 | §4；§9；§2.3–2.4 |
| P-20 | 团队管理 | `team-admin` | 组（本组） 经 B | P1 | §2；§3.5；§14 |
| P-21 | 验收中心 | `acceptance` | 组（本组） 经 B（BOSS 为「验收复核」） | P0 | §7；§2.8；§5.4 |
| P-22 | 结算中心 | `settlement` | 经 B（组长不可发布） | P0 | §8.1；§7.4；§10.2 |
| P-23 | 异常看板 | `anomalies` | 组（本组） 经 B | P1 | §10.1；§5.1.5；§6.4 |
| P-24 | 报表 | `reports` | 经 B | P2 | §11.5；§14.2 组级报表 |
| P-25 | 经营总览 | `overview` | B | P2 | §11.5；§12.5 |
| P-26 | 系统设置 · 配置概览 | `settings?section=overview` | B | P2 | §12.5–12.6 |
| P-27 | 系统设置 · 用户管理 | `settings?section=users` | B | P0 | §2.7；§12.1 |
| P-28 | 系统设置 · 个人权限 | `settings?section=personal-permissions` | B | P1 | §2.7；§12.2 |
| P-29 | 系统设置 · 角色与权限 | `settings?section=roles` | B | P0 | §2.7；§12.1–12.2 |
| P-30 | 系统设置 · 组织与组 | `settings?section=org` | B | P2 | §14.1 |
| P-31 | 系统设置 · 工作类型与分值 | `settings?section=work-types` | B | P0 | §12.4–12.6；§15.2 |
| P-32 | 系统设置 · KPI 角色 | `settings?section=kpi` | B | P1 | §3.7 |
| P-33 | 系统设置 · DoD 模板 | `settings?section=dod` | B | P1 | §7.1；§12.6 |
| P-34 | 系统设置 · 规则参数 | `settings?section=params` | B | P0 | §12.4–12.5 |
| P-35 | 系统设置 · 规则版本 | `settings?section=versions` | B | P1 | §12.5 |
| P-36 | 系统设置 · 工作日历 | `settings?section=calendar` | B | P0 | §3.5；§12.6 |
| P-37 | 系统设置 · 通知模板 | `settings?section=notifications` | B | P2 | §8.5；§12.6 |
| P-38 | 系统设置 · 建议规则 | `settings?section=suggestions` | B | P1 | §8.4；§12.4 |
| P-39 | 系统设置 · AI 设置中心 | `settings?section=ai` | B | P0b | §8.6；§12.4 |
| P-40 | 系统设置 · 审计日志 | `settings?section=audit` | B | P1 | §2.5；§12.5 |
| P-41 | 系统设置 · 备份与恢复 | `settings?section=backup` | B | P2 | §2.5；§12 |
| P-42 | 系统设置 · 数据导出 | `settings?section=export` | B | P2 | §2.5；§12.4 |
| P-43 | 系统设置 · 初始化模板 | `settings?section=init` | B | P0 | §12.6 |
| P-44 | 系统设置 · 帮助中心 | `settings?section=help` | B | P2 | §15.1 |
| P-45 | 无权限提示页（403） | `forbidden` | 全部角色 | P0 | §12.2；原型「越权页面自动返回工作台」 |

## 2. 各角色默认菜单（来自原型，已按手册修正的项目标注）

原型的菜单由 `navForRole()` 与角色权限共同决定。下表是**默认角色**的侧栏，括号内是该角色看到的菜单名（同一页面不同角色名称不同）：

| 分组 | 工程师 | 研发组长 | 研发经理 | BOSS | 销售 |
|---|---|---|---|---|---|
| 工作 | 工作台、我的计划与任务、工作建议 | 工作台、我的计划与任务、工作建议 | 同左 | 同左 | 工作台、工作建议 |
| 团队/经营 | — | 组内计划与任务(P-19)、组内团队(P-20)、组内验收(P-21)、组内异常(P-23)、组内申诉(P-16) | 计划与任务、团队管理、验收中心、结算中心(P-22)、异常看板、申诉与调分 | 经营总览(P-25)、计划与任务、团队管理、验收复核、结算中心、异常看板、申诉与调分、报表(P-24)、系统设置(P-26~44) | — |
| 项目与内容 | 项目(P-07)、内容团队池(P-09)、内容需求(P-10)、我的社区(P-11)、支持中心(P-12) | 项目、新建任务(P-05)、内容团队池、内容需求、我的社区、支持中心 | 项目、新建任务、报表、内容团队池、内容需求、支持中心 | 项目、新建任务、内容团队池、销售内容需求、支持中心 | 支持提单(P-13)、我提交的支持单、待审核、内容需求 |
| 个人 | 我的积分与结算(P-15)、申诉与调分(P-16)、消息中心(P-17)、个人中心(P-18) | 我的积分与结算、消息中心、个人中心 | 同左 | 同左 | 消息中心、个人中心 |

注：①工程师的「新建任务」在原型里是「额外权限」入口（工作台/我的任务内有按钮），手册 §2.2 规定工程师自建 C/D/缺陷/改进任务需经理/组长确认 `[原文 §2.2]`。②「我的社区」对研发经理/BOSS 的默认可见性原型自相矛盾，见 Q20。③销售不看任何个人分数、验收、结算 `[原文 §2.6]`。

## 3. 页面明细

### P-01 登录页　`P0`
- **原型路由**：`login`　**可见角色**：未登录用户
- **主要内容与操作**：企业微信扫码区（真实对接见 Q01，默认灰显「未启用」）；本地账号+密码登录；保持登录；忘记密码（默认=联系管理员重置，Q06）；四套色调切换。**必须删除**原型的「快速进入演示视角」五个角色按钮；顶栏「视角」切换同样删除。
- **权限点**：无（公开）
- **手册章节**：§0 角色；§8.5 企微；老板文档「视角切换必须去掉」
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：原型登录名为邮箱 chenmo@tide.dev，用户管理里账号为 chen.mo，见 Q06。

### P-02 工作台　`P0`
- **原型路由**：`workbench`　**可见角色**：工 组 经 B 销（内容按角色不同）
- **主要内容与操作**：问候+月份徽标；4 张指标卡（工程师：本周到期/待验收/缺证据/被驳回；经理：待验收/高风险/待发布结算/验收完成%；BOSS：待审批规则/待验收/高风险/待发布结算；销售：我的支持单/待审核/研发处理中/已关闭）；今日/本周任务列表（按逾期→截止→优先级）；AI 每日建议前 2–3 条；我的进度（已确认/待确认/预计可得、A 完成率环、B/C/D 进度条）或团队进度（只汇总、无个人排名）；待办事项（不可忽略项标记）。快捷操作：新建任务、工作建议、写今日进展、进入验收中心。
- **权限点**：workbench（所有角色默认拥有）
- **手册章节**：§8.3 实时分数；§8.4 工作建议；§11 管理节奏
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：销售版只显示支持/内容进度，不显示任何研发分数、验收、结算。

### P-03 我的计划与任务　`P0`
- **原型路由**：`mywork`　**可见角色**：工 组 经 B
- **主要内容与操作**：月度计划头：计划状态（待确认/已锁定+版本号）、A 目标、A 计划分、容量/已排/缓冲余额/负荷%、文档最低、社区维护、非计分占比、计划校验提示；分类筛选标签（全部/支持/研发交付/客户支持/技术文档/社区互动/跨月）；三种视图：列表/日历/甘特图；状态/优先级/截止筛选；任务表（任务、类型、优先级、进度、人天、计划分、截止、状态、计划信息、操作）；操作：更新进度、查看验收、开始任务、新建任务、导出、变更记录、确认计划/提异议。
- **权限点**：mywork；new-task（新建）；变更记录查看
- **手册章节**：§4 月度计划；§3.5 容量；§5.1.4 WIP；§9.3
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：甘特图/日历视图 MVP 可仅做列表（Q03），frappe-gantt 放 P1。

### P-04 任务详情　`P0`
- **原型路由**：`task/:id`　**可见角色**：任务负责人、验收人、上级、同项目成员（按数据范围）
- **主要内容与操作**：头部：任务号、标题、计划分、状态、跨月标记；进度风险提示；任务信息（项目、优先级、工作分类、负责人、开发周期+人天+已锁定标记）；「申请调整周期」（负责人）/「编辑」（有权限者直接调整，需原因+通知+日志）；任务目标；DoD 勾选清单；任务完成度滑块（拖动调整）；结算验收区（阶段证据、固定分值、本月计入、验收后计分、交付说明≥50 字、证据链接、附件上传、保存草稿/提交验收）；跨月拆分显示（预分 80%/验收补 20%）；验收状态与评价（验收人、验收方式全验/抽检、驳回原因、领导评价≤500 字）；自审排除提示；任务记录（只追加审计）；调分申诉入口。
- **权限点**：mywork（负责人）；acceptance（验收）；appeals；project-task（项目任务编辑）
- **手册章节**：§3.6；§5.1；§6；§7；§9.3
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：原型演示数据里有「证据 45/48/49 字」仍可待验收，与手册 §7.1「≥50 字才能提交」冲突——实现以手册为准。

### P-05 新建任务　`P0`
- **原型路由**：`new-task`　**可见角色**：工（仅本人，需上级确认） 组 经 B
- **主要内容与操作**：表单：标题*、所属项目（可不属于项目）、优先级、基础类型*→二级工作分类*（带出计划分/默认周期/验收方式）、任务目标*、DoD 模板选择+DoD 逐行编辑*（至少 1 项，硬阻断）、进度（0/50/100，100%=补录并自动提交验收）、责任人*（工程师仅可选本人）、开发周期（0.5 天粒度、上午/下午）、任务预览侧栏；提交后写计划变更与审计；上级批量/一键操作自动排除自己的任务。
- **权限点**：new-task（且 canCreateTasks）；project-task（项目内建任务）
- **手册章节**：§3.6；§4.2–4.3 计划校验；§7.1 DoD 模板；§5.1.1
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：优先级下拉：原型是「普通/紧急」，手册是 P0–P3（Q14）。

### P-06 工作建议　`P0b`
- **原型路由**：`suggestions`　**可见角色**：工 组 经 B 销
- **主要内容与操作**：「生成本人建议」；规则/AI 来源标注、规则编号、提示词版本、置信度；筛选 全部/待确认/已采纳/已忽略；每条：标题、事实依据、数据来源、影响、操作（采纳并处理/依据/忽略/稍后提醒）；P0/P1 不可忽略；建议口径与生成审计说明；销售仅看客户支持提示。
- **权限点**：suggestions
- **手册章节**：§8.4；§8.6；§12.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：MVP 先上规则引擎版，AI 通道见 Q02。

### P-07 项目列表　`P1`
- **原型路由**：`projects`　**可见角色**：工 组 经 B（销售不可见）
- **主要内容与操作**：KPI 汇总（项目总数/关联任务/高风险提示/平均负荷）；月份进度条（编制/执行/验收/结算）；状态标签（全部/进行中/规划中/待审核/已关闭/已删除）；项目卡片（名称、编号、组、周期、状态、进度、任务完成/总数、成员、平均负荷、风险一句话、成员头像）；操作：新建项目、新建任务、查看项目。项目只做协作与进度汇总，不生成个人排名。
- **权限点**：projects；project-create / edit / delete / review / task / member / milestone / risk / archive
- **手册章节**：§3.6；§2.3–2.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：项目审核状态（待审核/退回/通过）是原型有而手册没有的概念，见 Q18。

### P-08 项目详情　`P1`
- **原型路由**：`project/:id`　**可见角色**：工 组 经 B（项目成员/PM/观察者范围）
- **主要内容与操作**：项目头（编号、组、周期、状态、负责人、组长）+ 整体进度、已验收任务数、成员数、平均负荷；项目任务表（任务、负责人、状态、进度、截止、计分、查看/去验收）；里程碑（添加、完成状态）；风险（登记）；变更记录；项目信息只读；操作：编辑项目、管理成员、归档、删除（软删）、新建任务。
- **权限点**：projects；project-edit / delete / member / milestone / risk / archive / task
- **手册章节**：§3.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：手册要求的 FS 前置、插入任务、暂停/恢复、附件、跨组待确认、变更预览（手册 P-223）原型未画，列 P2（Q18）。

### P-09 内容团队池　`P1`
- **原型路由**：`content-pool`　**可见角色**：工 组 经 B
- **主要内容与操作**：指标：待认领/已被认领/我的内容/开放分值；选题卡片（编号、标题、摘要、类型 C/D、分值、截止、标签、认领人）；筛选 全部/待认领/我认领的/长文档/社区主题；操作：认领选题（先到先得，认领即生成个人任务）、新增选题（有权限者）。
- **权限点**：content-pool；content-demand-claim
- **手册章节**：§5.3.1；§5.3.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-10 内容需求　`P0`
- **原型路由**：`content-demand`　**可见角色**：工 组 经 B 销
- **主要内容与操作**：指标：待评估/待认领/待审核/已交付；状态筛选（待评估、待认领、撰写中、待审核、已交付、已作废）；需求卡片（客户、类型、期望日期、负责人、状态）；销售：提交需求（评估前可修改/撤回）；有权限者：评估、指派、认领、提交审核、确认交付、退回、作废。提交人不能评估自己的需求；按钮按有效权限显示。
- **权限点**：content-demand；content-demand-create / delete / evaluate / review / assign / claim
- **手册章节**：§5.3.4；§12.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：评估超时提醒 2/5 工作日升级 BOSS（手册）为定时任务，P2。

### P-11 我的社区　`P1`
- **原型路由**：`community`　**可见角色**：工 组（经 B 按授权，Q20）
- **主要内容与操作**：D 任务状态（固定 3 分、2/3 条）；互动记录（日期、标题、渠道、链接、状态：已计入/待抽查/无效）；登记互动（渠道、链接、摘要）；可参与的社区主题（来自内容池）；抽查结果。
- **权限点**：community
- **手册章节**：§5.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：D 抽查：经理/组长每月 1 条/人，自己的记录由上级抽查；未抽查满足最低量自动通过。

### P-12 支持中心　`P0`
- **原型路由**：`support`　**可见角色**：工 组 经 B 销
- **主要内容与操作**：工程师/管理视图：待处理/我参与的/待审核标签；支持单表（编号、客户、提交时间、类型客户/内部、档位 S1/S2/S2L+分值、状态、处理人、响应时限）；筛选；新建支持单。销售视图：「我提交的支持单」+「待审核」。
- **权限点**：support；support-create / delete / evaluate / review / assign / claim
- **手册章节**：§5.2
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：状态机见 Q17。

### P-13 新建支持单　`P0`
- **原型路由**：`support/new`　**可见角色**：工 组 经 B 销
- **主要内容与操作**：客户支持表单（客户*、联系人、产品型号、版本、复现步骤、简短描述*、详细描述*≥20 字、优先级、关联产品、工作分类*、指定工程师（建议）、最迟回复时间*、是否转 FAQ/Wiki、附件）；内部支持表单（默认 W4 不计分，需要开发转 A、需要文档转 C）；提交后状态固定「待评估」；提交前检查（不重复提单）。
- **权限点**：support-create
- **手册章节**：§5.2.2；§5.2.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：手册 §2.6 要求销售提单字段：客户、型号、版本、问题、复现、期望时间、联系人，与原型一致。

### P-14 支持单详情　`P0`
- **原型路由**：`support/:id（原型路由 sales-ops/support/:id）`　**可见角色**：工 组 经 B 销（销售只看有限状态）
- **主要内容与操作**：支持单信息（负责人、首响、最迟回复、工作分类、计划分、关联任务/产品、客户期望、问题描述、联系人）；研发内部备注（仅研发可见）；关联任务与处理记录（证据：根因/动作/验证）；时间线；操作：领取、指派、档位审批（S2 经理）、提交验收、销售「审核通过/退回修改」。销售不展示内部备注、研发计分、验收与结算。
- **权限点**：support；support-review / assign / claim / evaluate
- **手册章节**：§5.2；§2.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：手册：客户确认在验收后；销售 7 天内可申请重开；同一问题第 3 次出现提示创建根因任务。

### P-15 我的积分与结算　`P0`
- **原型路由**：`points`　**可见角色**：工 组 经 B（销售不可见）
- **主要内容与操作**：月份条+阶段；实时四层分（已结算/本月已确认/本月待确认/最多可再得/预计上限，注明「过程参考，以结算为准」）；KPI 月度评价（绑定角色、各类底线缺口、等级）；本月反馈（两档：正常/关注，A 完成率 60%、A 占比 50% 关注线，B 最低 5，C 最低 4，D 3）；分数从哪里来（逐条下钻任务/来源/类别/分值/状态）；历史结算（版本、总分、反馈、发布时间，可展开）；A 目标进度环、已确认积分构成；结算状态（阶段、验收截止、发布窗口、版本、申诉窗口）；导出明细（仅本人，写审计）。BOSS 版额外含经营入口。
- **权限点**：points；score.self；export.personal
- **手册章节**：§8.1–8.3；§3.7；§6.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：原型把本月反馈称「三档」，实际只有 正常/关注（Q13）。

### P-16 申诉与调分　`P1`
- **原型路由**：`appeals`　**可见角色**：工 组 经 B
- **主要内容与操作**：统一入口，类型：调分申请、延期申请、周期调整申请、验收申诉、证据补充；状态 待处理/已处理；工程师：发起申请、查看进度；组长/经理/BOSS：处理（首个有权者生效，其余只读；申诉人不能处理自己的申诉；调分需 score.adjust；BOSS 可复核覆盖）；结算申诉窗口（Q08）。
- **权限点**：appeals；appeal-handle；score.adjust
- **手册章节**：§10.2；§9.3
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：周期变更申请按手册 §9.3：原因≥20 字、每任务最多 3 次、直属上级审批、自己不能自批，必须按类型走各自流程（Q16）。

### P-17 消息中心　`P0`
- **原型路由**：`notification-center`　**可见角色**：全部角色
- **主要内容与操作**：未读数；筛选 全部/未读/风险提醒/结算与验收；通知列表（点击跳转到相关页面）；全部已读；通知偏好入口；个人分数不出现在群发通知。通知渠道默认站内，企业微信见 Q01。
- **权限点**：notification-center
- **手册章节**：§8.5；§12.6 通知模板
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：站内通知 P0；企业微信推送 P2。

### P-18 个人中心　`P0`
- **原型路由**：`profile`　**可见角色**：全部角色
- **主要内容与操作**：快捷资料；账号信息（姓名、角色、数据范围、企业微信绑定状态、上次登录）；隐私与边界说明；通知偏好开关（站内、企微、每周摘要、个人分数仅本人可见=强制）；我的可见范围表；我的数据导出（导出我的任务/我的积分，仅本人）；修改密码（建议新增，原型无）。
- **权限点**：profile；export.personal
- **手册章节**：§12.2 字段权限；§8.5
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-19 计划与任务（团队/本组）　`P0`
- **原型路由**：`team-plan（含 task-center 子页）`　**可见角色**：组（本组） 经 B
- **主要内容与操作**：页内两个页签：成员计划 / 任务中心。成员计划：计划确认进度 x/12、待确认补充、待分配任务、风险、待验收；分组筛选；成员行（A 目标/A 计划、覆盖情况、负荷%、缓冲 x/y 人天、确认状态 已确认/待确认/有异议、查看/看申诉）；处理补充；变更记录；新建任务。任务中心：全团队任务列表、负责人/类别/状态筛选、批量操作（自动排除本人任务）、待分配任务指派。月初：编制/锁定计划（第 2 个工作日锁定、未确认 18:00 自动锁定）。
- **权限点**：team-plan；new-task
- **手册章节**：§4；§9；§2.3–2.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：「延期/调分申请不在计划页重复处理，统一去申诉与调分」是原型设计。

### P-20 团队管理　`P1`
- **原型路由**：`team-admin`　**可见角色**：组（本组） 经 B
- **主要内容与操作**：团队成员/平均负荷/计划待确认/待验收任务；成员与容量表（成员、角色、分组、计划状态、负荷/缓冲、本月任务/待验收）；分组筛选；待处理申诉入口；邀请成员、导出花名册（原型按钮）。不生成个人绩效排名。
- **权限点**：team-admin
- **手册章节**：§2；§3.5；§14
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：「邀请成员」与系统设置「用户管理」重叠，默认只保留查看，成员账号统一在 P-27 创建。

### P-21 验收中心　`P0`
- **原型路由**：`acceptance`　**可见角色**：组（本组） 经 B（BOSS 为「验收复核」）
- **主要内容与操作**：KPI：待验收/自己的任务（已自动排除）/本月已验收/高风险异常；自审排除提示条；标签 待验收/已处理；类别筛选 A/B/C/D；批量选择+批量通过（排除本人任务并提示数量）；表（任务、提交人、类别/分值、证据字数+附件数、提交时间、验收）；验收弹窗：证据查看、通过/不通过（必填驳回原因）、领导评价≤500 字；规则说明：关键任务全验、常规 20% 抽检、未抽中到截止自动通过（auto_pass）；D 抽查；首个有权者处理即生效，不逐层审批。
- **权限点**：acceptance
- **手册章节**：§7；§2.8；§5.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-22 结算中心　`P0`
- **原型路由**：`settlement`　**可见角色**：经 B（组长不可发布）
- **主要内容与操作**：结算批次（版本、草稿/已发布）；发布窗口；团队已确认/待确认/预计上限；发布阻断提示（待验收、高风险未闭环）；KPI 优秀/合格/未达标/未绑定统计；成员结算表（A 目标/完成率、已确认、待确认、最多可再得、预计上限、反馈、查看）；调分（发布前经理，发布后仅 BOSS，生成新版本）；生成草稿、发布结算、导出结算、结算规则；本月调分人次。
- **权限点**：settlement；score.adjust；export.team
- **手册章节**：§8.1；§7.4；§10.2
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：发布后生成不可变版本；BOSS 解锁重算留日志。

### P-23 异常看板　`P1`
- **原型路由**：`anomalies`　**可见角色**：组（本组） 经 B
- **主要内容与操作**：KPI：待处理异常/高风险/负荷高于关注线/待验收超时；类型标签（逾期、高风险、待验收超时、负荷、缺证据、关注）；异常列表（对象、负责人、发现时间、处理）；关注名单（原因与负荷，不含个人分数）；处理建议。异常只进入管理视图，不进入积分公式。
- **权限点**：anomalies
- **手册章节**：§10.1；§5.1.5；§6.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：手册 §10.1 异常类型共 15 种，原型只画了 6 种；全量清单见 requirements §10。

### P-24 报表　`P2`
- **原型路由**：`reports`　**可见角色**：经 B
- **主要内容与操作**：月份切换；研发经营摘要（预计积分池、已确认、验收完成、高风险）；积分池趋势（近 6 月，折线）；分组汇总表；积分结构（A/B/C/D）；验收与发布前置条件；月报结论；导出月报。只团队汇总，不含个人排名/个人明细分。
- **权限点**：reports；export.team
- **手册章节**：§11.5；§14.2 组级报表
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：图表用 ECharts（老板要求）。

### P-25 经营总览　`P2`
- **原型路由**：`overview`　**可见角色**：B
- **主要内容与操作**：全公司快照：在岗研发、预计积分池、验收完成、待发布结算；积分池趋势；团队积分结构；规则审批（待审规则版本，审批/驳回）；关注摘要；导出月报。仅 BOSS。
- **权限点**：overview（BOSS 固定）
- **手册章节**：§11.5；§12.5
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：规则审批逻辑属于 P-35，P-25 只是入口。

### P-26 系统设置 · 配置概览　`P2`
- **原型路由**：`settings?section=overview`　**可见角色**：B
- **主要内容与操作**：设置台外框（6 组 19 个分区导航，设置首页搜索）；配置健康（7 项上线前检查）；待生效配置；最近备份；审计条目；最近配置变更；常用操作入口。
- **权限点**：settings（仅 BOSS）
- **手册章节**：§12.5–12.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：设置台外框本身在 P0 的 P-27 一起做。

### P-27 系统设置 · 用户管理　`P0`
- **原型路由**：`settings?section=users`　**可见角色**：B
- **主要内容与操作**：用户表（姓名、账号、邮箱、手机、企微绑定、角色（多个）、KPI 角色、组织/组、状态、最近登录）；新增/编辑/停用/删除用户；分配主角色+附加角色；绑定 KPI 角色；重置密码；最后一个 BOSS 不可停用/删除；有历史数据的账号只能停用。
- **权限点**：settings；role.manage
- **手册章节**：§2.7；§12.1
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-28 系统设置 · 个人权限　`P1`
- **原型路由**：`settings?section=personal-permissions`　**可见角色**：B
- **主要内容与操作**：按用户展示角色权限数/个人授予−收回/最终权限；编辑个人权限（跟随角色/授予/收回，个人收回优先；BOSS 账号锁定；仅 BOSS 权限不可个人授予；覆盖到 team/all 数据范围需二次确认+原因+审计）。
- **权限点**：settings；role.manage
- **手册章节**：§2.7；§12.2
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-29 系统设置 · 角色与权限　`P0`
- **原型路由**：`settings?section=roles`　**可见角色**：B
- **主要内容与操作**：角色列表（成员数、数据范围、功能权限数、字段权限数、状态）；新增/复制/停用角色；角色详情：基本信息、功能权限（菜单权限+页面内操作权限，勾选动作自动补齐菜单）、数据范围（self/group/team/related/all）、字段权限（9 项）、菜单预览、恢复默认；BOSS 角色不可变；敏感权限二次确认+原因+审计。
- **权限点**：settings；role.manage
- **手册章节**：§2.7；§12.1–12.2
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：5 个默认角色权限矩阵见 requirements 与 reference/prototype-extract.json。

### P-30 系统设置 · 组织与组　`P2`
- **原型路由**：`settings?section=org`　**可见角色**：B
- **主要内容与操作**：部门/组树；新增组/编辑部门；负责人（必须是组内成员）；成员归属（一人只属一个组，跨组协作靠项目）。
- **权限点**：settings
- **手册章节**：§14.1
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：P0 用种子数据建好 研发中心/各组，页面后补。

### P-31 系统设置 · 工作类型与分值　`P0`
- **原型路由**：`settings?section=work-types`　**可见角色**：B
- **主要内容与操作**：基础类别（A/B/C/D/W4）与工作类型表；字段：类别、档位、固定分、默认人天、验收方式（全验/抽检）、抽检比例、长文档标记、审批要求、默认 DoD 模板、生效月、状态；规则：系统内置/被引用只能停用；历史任务保存 work_type_snapshot；关键规则修改需二次确认+原因+BOSS 审批；影响预览。
- **权限点**：settings
- **手册章节**：§12.4–12.6；§15.2
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：按手册 19 种工作类型（Q11）。

### P-32 系统设置 · KPI 角色　`P1`
- **原型路由**：`settings?section=kpi`　**可见角色**：B
- **主要内容与操作**：KPI 角色列表（A/B/C/D 底线（+上限、可兑换总分，Q12）、等级区间、绑定人数、状态）；新建/编辑/复制/停用；不可删除；用户绑定在 P-27；历史月评价快照不追溯。
- **权限点**：settings
- **手册章节**：§3.7
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-33 系统设置 · DoD 模板　`P1`
- **原型路由**：`settings?section=dod`　**可见角色**：B
- **主要内容与操作**：模板表（适用类型、交付/验收条目数、证据要求、默认/系统/自定义、引用数）；新增/编辑/复制/停用；系统模板只能停用；模板变更只影响新任务（任务保存快照）；A 5 类 + C 12 类默认模板。
- **权限点**：settings
- **手册章节**：§7.1；§12.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：P0 用种子数据，新建任务可选模板；管理页后补。

### P-34 系统设置 · 规则参数　`P0`
- **原型路由**：`settings?section=params`　**可见角色**：B
- **主要内容与操作**：参数表（键、当前值、范围、适用、生效月、状态 已生效/待生效、最近更新）：A 目标默认值、管理角色 A 目标、B 目标/最低、抽检比例、关键任务全验、跨月预分比例、缓冲比例、逾期宽限、申诉窗口、结算窗口、D 最低条数等；新增参数；编辑需原因；生效月机制，历史不回溯。
- **权限点**：settings；config.admin（= settings 菜单仅 BOSS）
- **手册章节**：§12.4–12.5
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：默认值按手册（Q08–Q10、Q15），不照搬原型演示值。

### P-35 系统设置 · 规则版本　`P1`
- **原型路由**：`settings?section=versions`　**可见角色**：B
- **主要内容与操作**：版本时间线（v1…v4，状态 待审批/已生效/已归档）；变更清单（前后值）；影响预览（月份/用户数/报表）；审批发布（必填原因）、驳回、回滚到上一版（生成新版本）；快照只追加。
- **权限点**：settings；config.admin
- **手册章节**：§12.5
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：P0 后端必须按 RuleVersion 存参数（生效月），页面后补。

### P-36 系统设置 · 工作日历　`P0`
- **原型路由**：`settings?section=calendar`　**可见角色**：B
- **主要内容与操作**：月历（工作日/休息/节假日/调休）；添加例外；发布日历；容量/截止/SLA 的数据来源；百度日历自动同步（原型有，默认不做，Q21）。
- **权限点**：settings
- **手册章节**：§3.5；§12.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：P0 范围：预置年度日历+例外增删+发布；无日历则容量/验收截止无法计算。

### P-37 系统设置 · 通知模板　`P2`
- **原型路由**：`settings?section=notifications`　**可见角色**：B
- **主要内容与操作**：按事件配置渠道、接收人、模板正文（变量 {{taskId}} {{taskTitle}} {{ownerName}} {{result}} {{period}}）；启用/停用；原型 9 个事件：任务分配/证据提交/验收结果/SLA 到期/计划变更/结算发布/每周待办摘要/建议提醒/工单超时升级。
- **权限点**：settings
- **手册章节**：§8.5；§12.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：P0/P1 通知用代码内置模板（种子数据），页面后补。

### P-38 系统设置 · 建议规则　`P1`
- **原型路由**：`settings?section=suggestions`　**可见角色**：B
- **主要内容与操作**：规则库列表（名称、类型、条件、阈值、频率、优先级、条数上限、适用角色、启停）；新增/编辑/复制/恢复默认；规则 = 结构化条件 + 提示词 + 输出约束；生成记录（运行批次、回退原因）；「生成全部账号建议」。预置规则：手册 11 条（原型 10 条）。
- **权限点**：settings
- **手册章节**：§8.4；§12.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：手册引用页面号 P-617。

### P-39 系统设置 · AI 设置中心　`P0b`
- **原型路由**：`settings?section=ai`　**可见角色**：B
- **主要内容与操作**：服务商（名称、协议 OpenAI 兼容、Base URL 仅 HTTPS 且禁内网、API Key 加密只写不读+掩码、超时/重试、测试连接、轮换）；模型（模型 ID、能力、上下文、默认）；功能路由（主/备模型）；提示词模板（字段白名单、版本发布/回滚、预览）；运行策略（开关、置信度阈值、每日生成时间、脱敏、保留期、降级策略）；调用/token/延迟统计。
- **权限点**：settings.ai（仅 BOSS）
- **手册章节**：§8.6；§12.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：默认预置 DeepSeek（https://api.deepseek.com）；是否真实调用见 Q02。

### P-40 系统设置 · 审计日志　`P1`
- **原型路由**：`settings?section=audit`　**可见角色**：B
- **主要内容与操作**：只追加、不可编辑删除；筛选（模块/关键词）；列：时间、操作人、模块、动作、对象、前后值、原因、生效月、结果；导出审计（导出本身也写审计）。
- **权限点**：settings；audit.view
- **手册章节**：§2.5；§12.5
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：审计「写入」在 P0 所有关键操作里同步实现。

### P-41 系统设置 · 备份与恢复　`P2`
- **原型路由**：`settings?section=backup`　**可见角色**：B
- **主要内容与操作**：备份策略（每日 02:00、保留 30 天、本地加密快照）；立即备份；快照列表；恢复演练；恢复二次确认（原型：双人复核）；全部写审计。
- **权限点**：settings；backup.restore
- **手册章节**：§2.5；§12
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：默认用 pg_dump + cron，页面只读展示（Q22）。

### P-42 系统设置 · 数据导出　`P2`
- **原型路由**：`settings?section=export`　**可见角色**：B
- **主要内容与操作**：按配置域导出 CSV（用户与角色、工作类型与分值、KPI 角色、DoD 模板等）；不含个人分数明细；导出日志+审计。
- **权限点**：settings；export.team
- **手册章节**：§2.5；§12.4
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。

### P-43 系统设置 · 初始化模板　`P0`
- **原型路由**：`settings?section=init`　**可见角色**：B
- **主要内容与操作**：完整性检查（7 项，缺失阻止「初始化完成」）；恢复默认模板（生成新版本，不覆盖历史）；初始化向导：首次上线只允许 BOSS 进设置页、业务页不可用，幂等重复执行；预置：5 角色、19 工作类型、分值、参数、工作日历、DoD 模板（A 5 类+C 12 类）、通知模板、建议规则、可选示例数据。
- **权限点**：settings
- **手册章节**：§12.6
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：「不允许空系统上线」是手册硬规则。

### P-44 系统设置 · 帮助中心　`P2`
- **原型路由**：`settings?section=help`　**可见角色**：B
- **主要内容与操作**：规则口径/公式/权限边界/常见问题（折叠问答，来自手册 §15.1）；搜索。
- **权限点**：settings
- **手册章节**：§15.1
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：静态内容，可直接由手册生成。

### P-45 无权限提示页（403）　`P0`
- **原型路由**：`forbidden`　**可见角色**：全部角色
- **主要内容与操作**：越权访问页面时显示「无权限访问」并提供返回工作台；原型菜单提示：切换后越权页面自动返回工作台。
- **权限点**：—
- **手册章节**：§12.2；原型「越权页面自动返回工作台」
- **状态要求**：加载 / 空 / 错误 / 无权限 / 提交中 五态均需实现（模板 §7）。
- **备注**：非独立菜单页，但需要存在。

## 4. 全局组件（不计入页面数）

| 编号 | 说明 |
|---|---|
| C-01 | 侧栏（按角色/有效权限生成菜单，分组可折叠，徽标计数，底部月份迷你卡） |
| C-02 | 顶栏（面包屑、全局搜索 ⌘K 搜任务/支持单、色调切换、消息铃铛、用户菜单；**不含视角切换**） |
| C-03 | 通用组件：抽屉、弹窗（二次确认+原因必填）、Toast、空/错误/加载/无权限状态、分页表格、筛选标签 |

## 5. 权限点总表（取自原型 `PERMISSION_GROUPS` 与 `FIELD_PERMISSIONS`）

功能权限分「菜单权限」（决定侧栏入口）和「功能权限」（页面内按钮）两类；勾选功能权限自动补齐对应菜单。字段权限 9 项。编码体系与手册的差异见 Q19。

| 分组 | 菜单权限 | 功能权限（页面内操作） |
|---|---|---|
| 工作与计划 | workbench、mywork、suggestions、new-task | — |
| 团队运营 | team-plan、team-admin、acceptance、settlement、anomalies、appeals | appeal-handle（处理申诉与调分） |
| 项目管理 | projects | project-create、project-edit、project-delete（软删）、project-review、project-task、project-member、project-milestone、project-risk、project-archive |
| 内容与支持 | content-pool、community、support、content-demand | content-demand-create/delete/evaluate/review/assign/claim；support-create/delete/evaluate/review/assign/claim |
| 经营与治理 | overview、reports、settings（仅 BOSS） | — |
| 个人 | points、notification-center、profile | — |
| 字段权限 | — | score.self（个人分数明细，锁定仅本人）、score.team（团队汇总）、score.adjust（调分，敏感）、export.personal、export.team、audit.view（仅 BOSS）、role.manage（仅 BOSS）、backup.restore（仅 BOSS）、settings.ai（仅 BOSS） |

### 默认角色权限矩阵（原型）

| 角色 | 数据范围 | 菜单/功能权限数 | 字段权限 | 备注 |
|---|---|---|---|---|
| 工程师 | self 仅本人 | 16 | score.self、export.personal | 含 content-demand-claim、support-create、support-claim |
| 研发组长 | group 本组 | 32 | score.self、score.team、export.personal | 含 appeal-handle、project-task、project-risk、内容需求全套动作、支持全套动作；**无 score.adjust** |
| 研发经理 | team 团队/中心 | 40 | + score.adjust、export.team | 项目全套 9 个动作、settlement、reports |
| BOSS | all 全部 | 43 | 全部 9 项 | 不可变（is_immutable），含 overview、settings |
| 销售 | related 本人相关 | 10 | export.personal | 仅 workbench、suggestions、support/创建/删除、content-demand/创建/删除、消息、个人中心 |
| 质量观察员（原型自定义示例） | team | 9 | score.team、export.team | 只读：reports、projects、project-risk、acceptance、anomalies、content-demand；手册 §2.7 也以它为例 |

## 6. 必须删除/改造的原型元素

1. 顶栏「视角」下拉（工程师/研发组长/研发经理/BOSS/销售）整体删除 `[原文 老板文档]`；多角色用户直接按并集菜单显示，不需要切换。
2. 登录页「快速进入演示视角」五个按钮删除（可只在开发环境用环境变量开关保留，生产构建不包含）`[建议]`。
3. 登录页预填的演示账号/密码（chenmo@tide.dev / Tide@2026）和侧栏底部「演示数据 · 全部页面」标签删除。
4. 原型里写死的月份（2026-11、第 14 天/30 天、距结算 18 天）改为按真实日期与工作日历计算。
5. 原型中「原型只记录文件名，不写入真实文件」类提示，改为真实上传（/www/devman/uploads）。

## UI 约定：日期范围选择框（需求变更 12/15 09:34）

- 所有成对的「开始 / 结束」日期输入，统一改成**一个**日期范围选择框（通用组件 DateRangePicker）。
- 点开日历后，第一次点击是开始日期，第二次点击是结束日期；第二次点到的日期早于开始日期时，按新的开始日期处理（重新开始选）。结束日期不能早于开始日期。
- 输入框显示「YYYY-MM-DD 至 YYYY-MM-DD」；键盘可用：Delete/Backspace 或「清除」按钮可清空。
- 对后台提交的字段名和格式不变（start/end 两个字段，YYYY-MM-DD），不改后台接口。
- 项目没有 UI 组件库（无 Element Plus 等），所以自建通用组件。
- 现状盘点：成对的开始/截止日期只有「新建任务」页（apps/web/src/views/NewTaskView.vue，开始日期 + 截止日期）。支持单新建「期望时间」、内容需求「期望完成时间」是单个日期；积分、结算、我的工作是单个月份选择，不属于成对日期，不改。任务详情没有编辑日期的入口。

~~~