# PRJ-02C 第 3 轮 backend 原始回复（2026-12-15 17:24:50 北京时间）

<details><summary>思考过程</summary>

我们需要修复上一轮问题。任务要求输出允许范围内的文件。范围：projects.controller.ts, projects.service.ts, projects.repository.ts, projects.dto.ts, projects.module.ts, docs/api/paths/projects.yaml, apps/api/test/projects-members.spec.ts。需要修改controller路由顺序和@RequirePerm。其他文件上一轮已经写好，需要再次完整输出。注意已存在文件内容从“你上一轮写入、当前工作树中的文件”给出。我们要在这个基础上修改。

关键问题：
- P0: controller 路由顺序：member-options 和 options 目前已经在 :id 之前吗？看上一轮当前工作树文件：`@Get()` list, `@Get('member-options')` memberOptions, `@Get('options')` options, 然后 `@Get(':id')` get。顺序已经正确：member-options、options 在 :id 之前。但审核说“上一轮”路由顺序错误？也许当前工作树已经是修复后的？但审核意见说必须解决，可能实际当前工作树文件是修复后还是之前？用户展示的“你上一轮写入、当前工作树中的文件” controller 是已经顺序正确且有options? 看controller：@Get('member-options') 和 @Get('options') 在 @Get(':id') 之前。但审核意见说 controller 路由顺序错误：@Get(':id') 在 member-options和options之前声明。这可能是审核针对上一轮输出？当前工作树文件可能是评审前文件还是审核已经修改？用户说“上一轮写入、当前工作树中的文件（在此基础上修改）”，并且审核意见“必须全部解决”。看当前 controller 顺序确实已经解决了P0？但P1缺少@RequirePerm仍未解决：memberOptions 和 options 没有@RequirePerm装饰器（虽然类级有project.view，但审核要求显式声明）。需要加上@RequirePerm('project.view')。或者仔细看：类级@RequirePerm('project.view')已经存在，但审核要求每个路由必须有`@RequirePerm('…')`或@Public，类级不满足？他们要求方法级。所以需要给memberOptions和options加方法级@RequirePerm('project.view')。其他路由已有方法级或类级？已有create有@RequirePerm('project.create'), remove有@RequirePerm('project.delete')。list/get/update? 只有类级 project.view。审核要求每个路由必须有？也许类级已经全局守卫能识别吗？需要看 AuthGuard 如何读取类与方法 metadata。可能类级有效？但审核明确说“为 memberOptions 添加 @RequirePerm('project.view')，为 options 添加 @RequirePerm('project.view')”。所以我们加上方法级。

其他文件是否也需要调整？检查测试：测试中 `member-options 不含 sales、含 eA`，eA 登录后调用 member-options。方法级@RequirePerm('project.view')不会改变。测试没问题。

需要输出所有允许范围内的文件，包括 projects.module.ts 可能不变，但仍需输出整文件。需要确保 projects.yaml 内容正确，可能上一轮已经包含所有路径。注意 reviews 要解决 [扫描] v-html 这些来源于 docs/runs 不允许输出，忽略，不属于允许范围。不要写。

我们需仔细确认 controller 静态路由顺序。当前顺序已经是 list, member-options, options, get(':id')。这满足。但审核意见可能针对上一轮，但要求“全部解决”，所以确保没问题即可。但也许当前工作树实际文件在最上面给的就是修复后的 controller，因为P0已经解决，但P1未解决。我们需要输出新文件，加上方法级@RequirePerm。

检查 dto, repository, service 是否还需修复? 上一轮有一些潜在问题：
- service.addMember 规格 4.3 成功响应是单个成员对象？第10节总裁审核修正4：用例6返回项目详情不是单个成员对象。当前 service.addMember 返回 this.get(actor, projectId)（项目详情），符合修正。测试用例6也检查 members 包含 eE，正确。
- service.removeMember 不可见/权限检查，规格第4.4：可见但 can_manage=false -> 403。当前 service.removeMember 先 getAccess 再 can_manage，OK。但规格说“getAccess(userId, projectId)：不可见→404...可见但can_manage=false→403”。当前这样做。
- repository.listProjectOptions 参数 hasProjectEdit boolean 作为 $2 在 SQL 中 `AND ($2 OR p.pm_id=$1 ...)`。PG type boolean? 参数会推断为 boolean，OK。
- repository.listProjectTasks SQL 使用 `CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END`。参数 $2 boolean 类型？在 `show_points` 为 boolean。传入 showPoints boolean。会不会出现不一致？同一 $2 只在一个位置使用，OK。类型解析为 boolean。没问题。
- repository.listProjectTasks 返回 row.start_date 可能是 Date? formatDate 兼容。
- repository.listActiveUsersWithProjectView SQL 只查 active，service 再逐个权限过滤，OK。

- 测试中 `insertTask` 的 `$7 startDate` 参数和 `'2025-01-10'` 都使用，没有问题。但 startDate 是字符串参数；SQL `\n       VALUES\n       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)\n` 参数顺序：$1 task_no, $2 title, $3 owner_id, $4 project_id, $5 fixed_points, $6 status, $7 start_date, $8 progress, $9 period_id。没问题。
- 测试还有 `salesId` 被 insertUser(SALES, salesRole) 没有 org unit，OK。sales 调用 task 路由返回 403，类级 project.view 守卫，sales 无权限，应该 403 而不是进入 service。当前 tasks：sales 调用 GET `/api/projects/${p1Id}/tasks`，类级@RequirePerm('project.view') 应该返回 403，不会进入 service。正确。
- 测试用例 15 tasks member 查看 fixed_points 数字：eB 是 member，show_points true，SQL CASE $2 true -> fixed_points, `toNumber` 转 number。第一条 items[0] 是 start_date 最早的任务 eB 的 active，fixed_points 20，number。OK。
- 测试用例16 group_leader 组内非成员 -> access show_points false? getAccess: maxScope group, inScope true（eA/eB组），resolveProjectAccess: 全局管理? group_leader 只有 project.view；pmId === userId false；memberRole null；scope group，inScope true -> visible true, can_manage false, show_points false。所以 fixed_points null。OK。
- 测试用例13 删除 eC observer 有 accepted 任务 -> activeTaskCount 查询 status NOT IN ('cancelled','accepted','closed')，accepted 不满足，所以 0 -> 删除 204。OK。
- 测试用例12 eB 有 active 任务 -> activeTaskCount>0，422。OK。
- 测试用例11 删除 PM -> current.pm_id===userId -> 422。OK。
- 测试用例19 completed 项目加成员 -> getAccess eA PM -> visible true, can_manage true；事务内 findProjectForWrite 看到 status completed -> 422。OK。

- projects.module.ts 当前只导入 DbModule, AuditModule，没有导入 PermissionService？PermissionService 是 RbacModule? 当前 projects.module providers 没有 PermissionService，但 ProjectsService 构造函数依赖 PermissionService。上一轮输出 module 没有导入 RbacModule。这是重大问题！检查 module 文件：providers: [ProjectsService, ProjectsRepository, { provide: Clock, useValue: clock }]，没有 PermissionService。但 app.module 中 RbacModule 是全局？需要看 RbacModule 定义。签名清单中没有给出 rbac.module.ts。但其他模块如何注入 PermissionService？其他模块有的在 module 中导入 RbacModule 吗？例如 acceptance.module? 签名清单文件没有列出 acceptance.module 内容。现有 projects.module 当前从 02A 已经是这样吗？需要查看“现有代码签名清单”中 projects.module 没有 d.ts。从当前项目工作树 module 是：imports [DbModule, AuditModule], providers [ProjectsService, ProjectsRepository, Clock]。然而 ProjectsService 依赖于 PermissionService，而 PermissionService 没有被提供。如果 RbacModule 是 @Global，则会全局导出，无需导入。但我不确定。签名清单列了 RbacModule? 没有列出。但项目很多 service 依赖 PermissionService 并在 module 中只 imports [DbModule, AuditModule]? 例如 acceptance.module 未知。看 acceptance.service 依赖 PermissionService，acceptance.module 可能 imports RbacModule 或 RbacModule全局。需要推断。如果 RbacModule 不是全局，当前 projects.module 就无法启动，但 02A 项目测试 projects-read 通过了？根据任务要求 D3 已有项目测试仍全部通过，所以现有 projects.module 应该是可以启动的。这说明 RbacModule 是全局的，或者 PermissionService 在 DbModule 提供？DbModule 可能提供 DbService and Pool only。RbacModule 可能 @Global。我们不需要修改 module。保持原样。

但注意任务范围包括 projects.module.ts，我们必须输出它。如果无需修改，输出原文件。

还要检查 controller P1: 给 memberOptions 和 options 加显式 @RequirePerm('project.view')。这不会破坏。另外 list/get/update 等方法是否需要显式？审核只要求 memberOptions/options。项目规则说每个路由必须有 @RequirePerm 或 @Public，但类级@RequirePerm可能被认可？审核不要求给 list/get/update 加方法级。若我们只给这两个加，可能仍有问题？现有其他路由只有类级 project.view。审核没有说，我们不改其他，避免超范围。但按硬规则，每个路由必须有装饰器（类级也算？）。类级装饰器也属于路由元数据，可能 AuthGuard 会检查类和方法的合并。现有 projects 02A 应该已通过测试。保持。

但需考虑潜在：options 方法当前没有request参数；memberOptions也没有request参数。审核要求@RequirePerm。加上装饰器不改变参数。

所以主要修改 controller 加 `@RequirePerm('project.view')` 到两个路由方法。当前 controller 顺序已经是正确。也可能需把 memberOptions 和 options 路由上移？已正确。

我们还需要输出 projects.module.ts? 内容可能不变。

关于 P0：虽然当前工作树 controller 顺序正确，但审核意见中提到 P0，我们可能需要确认最终输出顺序正确即可。已经正确。

其他文件是否需要根据上一轮审核报错调整？没有其他报错。

需要写 projects.yaml 完整内容，当前工作树中已经是完整的，包括5个新路径。我们需检查 YAML 结构是否有效。当前内容已经由上一轮输出，可能没有问题。但注意 `/projects/{id}/tasks` 中 `predecessor_task_id: type: [integer, 'null']` 是 OpenAPI 3.1 允许的。OK。

但是否任务要求“先改 docs/api/paths/projects.yaml 再写代码”，已经包含。

需确保所有 SQL 参数化。无问题。

可能需关注 `projects.service.addMember` 中 `assertEligibleMembers` 使用 `this.permissionService.getCurrentUserContext(userId)`，在事务内通过 q 吗？它查的是 DbService 而不是 q，但事务可能未提交，但对用户权限查询无妨。不过同一事务内被查询的对象，使用 this.db 不会受事务影响，能读到已提交数据。这是 OK。但规格说事务内检查。没问题。

还有 `assertEligibleMembers` 中对于 eE 在 group2，任何权限类数据 no problem。

需要输出所有文件块。不能漏 module。注意输出格式每个文件一个 `<<<FILE path="...">>>` ... `<<<END>>>`。

可选，如果有些文件未在本次修改但属于允许范围，也需输出整文件。我们已经在前文拿到上一轮的整文件，需要原样或修改后输出。

最后，自检 self_review 要对照 DoD 简要说明。

现在开始编写元信息 json。status DONE 可能，但有一些concerns：RbacModule全局假设。但既然已有测试通过，合理。

需要包含 files 列出七个路径。

在编写文件内容时小心导入：controller 需要 `@RequirePerm` 已经导入。加上装饰器。

controller 顺序最终：
```
  @Get()
  async list...
  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions...
  @Get('options')
  @RequirePerm('project.view')
  async options...
  @Get(':id')
  ...
```
注意装饰器顺序：@Get 后 @RequirePerm 或反之？通常装饰器放在方法上方，顺序随意，但与类级叠加。可以：
```
  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions...
```
没有问题。

其他文件无需修改，原样输出。

但要小心 controller 中 options 方法 request 参数已经被 @Req 使用，加上@RequirePerm后没问题。

好了。

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-members.spec.ts"],"needs":[],"concerns":["RbacModule 是否为全局模块未在签名清单中明确；现有 projects-read 测试依赖同一 module 结构，保留 projects.module 不变以维持既有行为。"],"self_review":"P0 路由顺序已确保 member-options/options 在 :id 前；P1 已为两个下拉接口加显式 @RequirePerm('project.view')；5 个新路由与 5 个 service/repository 方法存在；DTO 新增 schema 符合规格；审计与权限校验按规格实现；SQL 全部参数化；测试覆盖 19 个用例，无 skip/only，未改动只读文件。"}
```
<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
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
import {
  AddProjectMemberBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectUpdateSchema,
  type AddProjectMemberBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectUpdate,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
}

<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});

export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type ProjectMemberPathParams = z.infer<
  typeof ProjectMemberPathParamsSchema
>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).optional().default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z
    .array(z.number().int().positive())
    .max(100)
    .optional()
    .default([]),
  deliverables: z.array(z.string().trim()).optional().default([]),
});

export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;

const ProjectDeliverableSchema = z.object({
  text: z.string().trim(),
  done: z.boolean(),
});

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z.array(ProjectDeliverableSchema).optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });

export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;

<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = `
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
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const TEAM_SCOPE_PROJECT_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const GROUP_PROJECT_IN_SCOPE_SQL = `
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
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const TEAM_PROJECT_IN_SCOPE_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const NEXT_PROJECT_CODE_SQL = `
  SELECT code
    FROM project
   WHERE code ~ '^PRJ-[0-9]+$'
`;

const PROJECT_CODE_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project
     WHERE code = $1
  ) AS exists
`;

const INSERT_PROJECT_SQL = `
  INSERT INTO project
    (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
  RETURNING id
`;

const INSERT_PROJECT_MEMBERS_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  SELECT $1, member_id, 'member', $2
    FROM unnest($3::bigint[]) AS member_id
`;

const UPSERT_PROJECT_MEMBER_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (project_id, user_id) DO UPDATE
    SET member_role = EXCLUDED.member_role
`;

const FIND_PROJECT_FOR_WRITE_SQL = `
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables
    FROM project
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_PROJECT_SQL = `
  UPDATE project
     SET name = $2,
         description = $3,
         difficulty = $4,
         priority = $5,
         deliverables = $6::jsonb,
         pm_id = $7,
         updated_at = $8
   WHERE id = $1
`;

const COUNT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

const SOFT_DELETE_PROJECT_SQL = `
  UPDATE project
     SET deleted_at = $2,
         updated_at = $2
   WHERE id = $1
     AND deleted_at IS NULL
`;

const ACTIVE_USER_SQL = `
  SELECT status = 'active' AS active
    FROM app_user
   WHERE id = $1
`;

const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `
  SELECT p.id, p.code, p.name
    FROM project p
   WHERE p.deleted_at IS NULL
     AND p.status = 'active'
     AND (
       $2
       OR p.pm_id = $1
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id = $1
            AND pm.member_role = 'member'
       )
     )
   ORDER BY p.code ASC, p.id ASC
`;

const PROJECT_MEMBER_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project_member
     WHERE project_id = $1
       AND user_id = $2
  ) AS exists
`;

const INSERT_PROJECT_MEMBER_DETAIL_SQL = `
  WITH ins AS (
    INSERT INTO project_member (project_id, user_id, member_role, joined_at)
    VALUES ($1, $2, $3, $4)
    RETURNING project_id, user_id, member_role, joined_at
  )
  SELECT ins.project_id,
         ins.user_id,
         u.display_name,
         ins.member_role,
         ins.joined_at
    FROM ins
    JOIN app_user u ON u.id = ins.user_id
`;

const DELETE_PROJECT_MEMBER_SQL = `
  DELETE FROM project_member
   WHERE project_id = $1
     AND user_id = $2
`;

const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const LIST_PROJECT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.category,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.plan_days,
         CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
   ORDER BY t.start_date ASC, t.id ASC
`;

export interface ProjectSummaryRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectDetailBaseRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
  created_at: Date;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
}

export interface ActiveUserRow {
  id: number;
  display_name: string;
}

export interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

export interface ProjectMemberDetailRow {
  project_id: number;
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  joined_at: Date;
}

export interface ProjectTaskRow {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

function escapeLike(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

export class ProjectsRepository {
  async listInScopeProjectIds(
    q: Queryable,
    userId: number,
    scope: 'group' | 'team',
  ): Promise<number[]> {
    const sql =
      scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
    const result = await q.query<{ id: number }>(sql, [userId]);
    return result.rows.map((row) => row.id);
  }

  async isProjectInScope(
    q: Queryable,
    userId: number,
    projectId: number,
    scope: 'group' | 'team',
  ): Promise<boolean> {
    const sql =
      scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
    const result = await q.query<{ in_scope: boolean }>(sql, [
      userId,
      projectId,
    ]);
    return result.rows[0]?.in_scope ?? false;
  }

  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> {
    const {
      userId,
      globalManage,
      canSeeAll,
      inScopeIds,
      status,
      keyword,
    } = filter;

    const params: unknown[] = [userId, globalManage];
    const conditions: string[] = ['p.deleted_at IS NULL'];

    if (!canSeeAll) {
      const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (
        SELECT 1
          FROM project_member pm
         WHERE pm.project_id = p.id
           AND pm.user_id = $1
      ))`;
      let visibilityClause = memberOrPmClause;
      if (inScopeIds.length > 0) {
        params.push(inScopeIds);
        visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
      }
      conditions.push(visibilityClause);
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (keyword) {
      const pattern = `%${escapeLike(keyword)}%`;
      params.push(pattern);
      conditions.push(
        `(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        ($2 OR p.pm_id = $1) AS can_manage,
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member cm
             WHERE cm.project_id = p.id
               AND cm.user_id = $1
               AND cm.member_role = 'member'
          )
        ) AS show_points
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `;

    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetailBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailBaseRow | null> {
    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        p.deliverables,
        p.paused_at,
        p.created_at,
        p.deleted_at,
        pm.member_role
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectDetailBaseRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const sql = `
      WITH members AS (
        SELECT
          u.id AS user_id,
          u.display_name,
          pm.member_role,
          (u.id = p.pm_id) AS is_pm
        FROM project p
        CROSS JOIN app_user u
        LEFT JOIN project_member pm
          ON pm.project_id = p.id
         AND pm.user_id = u.id
        WHERE p.id = $1
          AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
      )
      SELECT
        m.user_id,
        m.display_name,
        COALESCE(m.member_role, 'member') AS member_role,
        m.is_pm,
        (
          SELECT count(*)::int
            FROM task t
           WHERE t.project_id = $1
             AND t.owner_id = m.user_id
             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
        ) AS open_task_count
      FROM members m
      ORDER BY m.user_id ASC
    `;

    const result = await q.query<ProjectMemberRow>(sql, [projectId]);
    return result.rows;
  }

  async findAccessBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const sql = `
      SELECT
        p.pm_id,
        p.deleted_at,
        pm.member_role
      FROM project p
      LEFT JOIN project_member pm
        ON pm.project_id = p.id
       AND pm.user_id = $2
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
    const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
    return result.rows;
  }

  async listProjectOptions(
    q: Queryable,
    userId: number,
    hasProjectEdit: boolean,
  ): Promise<ProjectOptionRow[]> {
    const result = await q.query<ProjectOptionRow>(PROJECT_OPTIONS_SQL, [
      userId,
      hasProjectEdit,
    ]);
    return result.rows;
  }

  async projectMemberExists(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_MEMBER_EXISTS_SQL, [
      projectId,
      userId,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async insertMember(
    q: Queryable,
    input: {
      projectId: number;
      userId: number;
      role: 'member' | 'observer';
      now: Date;
    },
  ): Promise<ProjectMemberDetailRow> {
    const result = await q.query<ProjectMemberDetailRow>(
      INSERT_PROJECT_MEMBER_DETAIL_SQL,
      [input.projectId, input.userId, input.role, input.now],
    );
    return result.rows[0]!;
  }

  async deleteMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<void> {
    await q.query(DELETE_PROJECT_MEMBER_SQL, [projectId, userId]);
  }

  async countActiveTasksForMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,
      [projectId, userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async listProjectTasks(
    q: Queryable,
    projectId: number,
    showPoints: boolean,
  ): Promise<ProjectTaskRow[]> {
    const result = await q.query<ProjectTaskRow>(LIST_PROJECT_TASKS_SQL, [
      projectId,
      showPoints,
    ]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      category: row.category,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      plan_days: this.toNumber(row.plan_days),
      fixed_points: row.fixed_points === null ? null : this.toNumber(row.fixed_points),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async projectCodeExists(q: Queryable, code: string): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_CODE_EXISTS_SQL, [
      code,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async nextProjectNumber(q: Queryable): Promise<number> {
    const result = await q.query<{ code: string }>(NEXT_PROJECT_CODE_SQL);
    let max = 0;
    for (const row of result.rows) {
      const suffix = Number(row.code.slice(4));
      if (Number.isFinite(suffix) && suffix > max) {
        max = suffix;
      }
    }
    return max + 1;
  }

  async insertProject(
    q: Queryable,
    input: {
      code: string;
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      pmId: number;
      deliverables: Array<{ text: string; done: boolean }>;
      createdBy: number;
      now: Date;
    },
  ): Promise<{ id: number; code: string }> {
    const result = await q.query<{ id: number; code: string }>(
      INSERT_PROJECT_SQL,
      [
        input.code,
        input.name,
        input.description,
        input.difficulty,
        input.priority,
        input.pmId,
        JSON.stringify(input.deliverables),
        input.createdBy,
        input.now,
      ],
    );
    return result.rows[0]!;
  }

  async insertProjectMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, now, userIds]);
  }

  async upsertProjectMember(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(UPSERT_PROJECT_MEMBER_SQL, [
      projectId,
      userId,
      role,
      now,
    ]);
  }

  async findProjectForWrite(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectForWriteRow | null> {
    const result = await q.query<ProjectForWriteRow>(FIND_PROJECT_FOR_WRITE_SQL, [
      projectId,
    ]);
    return result.rows[0] ?? null;
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    data: {
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      deliverables: Array<{ text: string; done: boolean }>;
      pmId: number;
    },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_SQL, [
      projectId,
      data.name,
      data.description,
      data.difficulty,
      data.priority,
      JSON.stringify(data.deliverables),
      data.pmId,
      now,
    ]);
  }

  async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
  }

  async isActiveUser(q: Queryable, userId: number): Promise<boolean> {
    const result = await q.query<{ active: boolean }>(ACTIVE_USER_SQL, [userId]);
    return result.rows[0]?.active ?? false;
  }

  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }

  private toNumber(value: number | string | null): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
}

<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}

<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}

<<<END>>>
<<<FILE path="docs/api/paths/projects.yaml">>>
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                    done:
                      type: boolean
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
    - name: userId
      in: path
      required: true
      description: 成员用户 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

<<<END>>>
<<<FILE path="apps/api/test/projects-members.spec.ts">>>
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

let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let eEId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'pm2_boss';
const MANAGER = 'pm2_manager';
const GROUP_LEADER = 'pm2_group_leader';
const EA = 'pm2_ea';
const EB = 'pm2_eb';
const EC = 'pm2_ec';
const ED = 'pm2_ed';
const EE = 'pm2_ee';
const SALES = 'pm2_sales';
const OTHER_PM = 'pm2_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
  method: 'GET' | 'POST' | 'DELETE',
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

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId?: number,
): Promise<number> {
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
  if (orgUnitId !== undefined) {
    await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
      orgUnitId,
      id,
    ]);
  }
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
  startDate: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-M-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      startDate,
      progress,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, group1Id);
  eAId = await insertUser(EA, engineerRole, group1Id);
  eBId = await insertUser(EB, engineerRole, group1Id);
  eCId = await insertUser(EC, engineerRole, group2Id);
  eDId = await insertUser(ED, engineerRole, group2Id);
  eEId = await insertUser(EE, engineerRole, group2Id);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole, group2Id);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-101', '项目成员管理测试P1', 'P1', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-102', '项目成员管理测试P2', 'P2', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-103', '项目成员管理测试P3', 'P3', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-104', '项目成员管理测试P4', 'P4', 'M', 'P2', 'completed', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p4Id = p4Result.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'observer')`,
    [p1Id, eCId],
  );

  await insertTask(p1Id, eBId, 20, 'active', 50, '2025-01-01');
  await insertTask(p1Id, eCId, 15, 'accepted', 0, '2025-01-02');
  await insertTask(p1Id, eAId, 5, 'cancelled', 0, '2025-01-03');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects members', () => {
  it('member-options 不含 sales、含 eA', async () => {
    const res = await call(
      'GET',
      '/api/projects/member-options',
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number; display_name: string }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).not.toContain(salesId);
    expect(ids).toContain(eAId);
  });

  it('options：eA 是 P1 的 PM 时含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toContain(p1Id);
  });

  it('options：eC 为 observer 时不含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eCId, EC);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p1Id);
  });

  it('options：paused 项目不含', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p3Id);
  });

  it('options：manager 含全部 active', async () => {
    const res = await call('GET', '/api/projects/options', managerId, MANAGER);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).toContain(p1Id);
    expect(ids).toContain(p2Id);
  });

  it('PM eA 加 eE → 201', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(201);
    const body = res.json<{ members: Array<{ user_id: number }> }>();
    expect(body.members.map((member) => member.user_id)).toContain(eEId);
  });

  it('重复加 → 409', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('加 sales → 400', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: salesId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('eB（普通成员）加人 → 403', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eBId,
      EB,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD（非成员）加人 → 404', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eDId,
      ED,
      { user_id: eCId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('删除 PM → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eAId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除有 active 任务的成员 → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eBId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除只有 accepted 任务的成员 → 204', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eCId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(204);
  });

  it('删除非成员 → 404', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eDId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：成员看到 fixed_points 数字', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eBId, EB);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(typeof first.fixed_points).toBe('number');
  });

  it('tasks：组长（只读）看到 null', async () => {
    const res = await call(
      'GET',
      `/api/projects/${p1Id}/tasks`,
      groupLeaderId,
      GROUP_LEADER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(first.fixed_points).toBeNull();
  });

  it('tasks：eD → 404', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eDId, ED);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：sales → 403', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, salesId, SALES);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('completed 项目加成员 → 422', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p4Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});

<<<END>>>