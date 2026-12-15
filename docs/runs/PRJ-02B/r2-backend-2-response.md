# PRJ-02B 第 2 轮 backend 原始回复（2026-12-15 16:59:57 北京时间）

<details><summary>思考过程</summary>

We need respond with fixed files. Only files in allowed range can be modified. We have previous files. Need fix lint errors:

1. projects.service.ts: line 254 lastError assigned never used. We need remove lastError variable and assignment. The for loop currently:
```
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
...
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            lastError = error;
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
```
Remove let lastError; and assignment. But be careful TS strict no unused. So:
```
      for (let attempt = 0; attempt < 3; attempt += 1) {
...
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }
```
This is fine.

2. test file: bossId and groupLeaderId declared and assigned but never used. Remove declarations and assignments. In beforeAll, lines:
```
  bossId = await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
...
```
Remove `let bossId!: number;` and `let groupLeaderId!: number;` and assignments. But those variables are not used. We still need bossRole and groupLeaderRole assigned? groupLeaderRole used? It is used only in seedRole? Actually `const groupLeaderRole = await seedRole('group_leader', 'group'); await grant(groupLeaderRole, 'project.view');` and then `groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);`. If remove groupLeaderId, we still need groupLeaderRole? The assignment to groupLeaderId is the only use of groupLeaderRole after grant. But `const groupLeaderRole` itself used in seedRole and grant, so keep `const groupLeaderRole`. But if we remove `groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);` then groupLeaderRole is used. yes it is used in that removed line? Wait removed line uses groupLeaderRole; if removed, groupLeaderRole still used in `grant(groupLeaderRole, 'project.view')`. So keep. For bossRole, used in seedRole and grant, no bossId use needed; `bossRole` still used in grant. Actually if removed `bossId = await insertUser(BOSS, bossRole);`, then bossRole used only in grant? It is declared as const bossRole = await seedRole(...); then `await grant(bossRole, '*');`; that's use. So no unused. But do we need insert boss user for any tests? Tests do not use boss user. Removing is okay for test behavior? The test cases do not use boss. The spec maybe had boss for matrix but no test. It's okay. But removing `bossId` might affect nothing. We should remove declaration and assignment. However `BOSS` const may then be unused if we remove `insertUser(BOSS, bossRole)`. BOSS constant used only in that call? In test file `const BOSS = 'write_boss';` and `BOSS` only used in `bossId = await insertUser(BOSS, bossRole);`. If remove, `BOSS` becomes unused. Need remove `BOSS` const too. Similarly `GROUP_LEADER` constant used only in groupLeaderId assignment; remove it too. But `GROUP_LEADER` maybe also used as username? It is only in assignment. So remove both constants. Wait groupLeaderId variable unused but GROUP_LEADER used in assignment. Remove both. But `GROUP_LEADER` may be used elsewhere? Check test: `groupLeaderId` no use, `GROUP_LEADER` no other. So remove.

Also note managerId used. eAId etc used.

Need ensure no lint warnings? Warnings from other files not ours. But overall lint may pass with warnings? They ask lint; warnings don't fail? The command `pnpm lint` likely configured warnings not errors? In previous output had 3 errors and 6 warnings, command failed because errors. Warnings okay. So fix errors.

Need output full files: controller, dto, module unchanged? The task says only allowed. We can output changed files only? Output format says "然后每个文件一个块，整文件内容" for files wrote. We need output changed files. We could output service and test, maybe others unchanged not necessary. But previous output had all files; this time we need fix two files. To be safe, output the two modified files only. But script might drop missing? It says only write blocks; if files unchanged from previous, no need. However maybe they expect all allowed files? They say "每个文件一个块，整文件内容" for files we wrote. We can output service and test only because only those changed. But the previous working tree includes all already. The script will overwrite those two. Fine.

But we must include full content. We'll output service with no lastError, test with removed boss/group. Ensure test still correct.

Let's inspect test current to ensure no other issues. We need produce full test. Let's reconstruct with removals.

Current test beginning:
```
let bossId!: number;
let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
```
Remove bossId and groupLeaderId.

Constants:
```
const BOSS = 'write_boss';
const MANAGER = 'write_manager';
const GROUP_LEADER = 'write_group_leader';
...
```
Remove BOSS and GROUP_LEADER.

In beforeAll:
```
  bossId = await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
```
Remove bossId and groupLeaderId assignment.

But then `const bossRole = await seedRole('boss', 'all'); await grant(bossRole, '*');` still there, but bossRole used in grant. However is `bossRole` itself used beyond grant? No. Wait it is used only in grant, but grant is an operation, no variable use? The variable bossRole is used as argument to grant; that counts. So okay. But we no longer insert boss user. Is that okay? Maybe tests rely on role creation for permission? Not boss. fine.

What about `salesRole`? sales user inserted, used. `groupLeaderRole` created and granted but no user now? Actually groupLeaderRole still created and role_permission grant, but no user assigned. That's fine. But is `groupLeaderRole` used after we remove assignment? It is used in grant only. So okay. We could remove groupLeaderRole and seedRole too because no group_leader tests? But that would remove role entirely. Not necessary and maybe future tests? There are no group leader tests in write spec. But no harm keeping role. The variable must be used; grant uses it. Fine.

But wait we remove `GROUP_LEADER` constant but `insertUser` function uses roleId; no issue.

Now check linter: `const bossRole` used in `await grant(bossRole, '*');`, yes.

Now service fix.

Let's generate full service content. Need ensure no other issue: line number 254. We'll modify.

Service full content from previous, with the two-line removal:
```
      let lastError: unknown;
      for ...
```
and catch:
```
            lastError = error;
```
Remove.

Be careful no trailing `lastError` in throw. It's `throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');`.

Now output.

Need include JSON metadata status DONE, files list. Concerns maybe note that removed unused variables. Self_review.

Let's craft.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.service.ts","apps/api/test/projects-write.spec.ts"],"needs":[],"concerns":[],"self_review":"已修复上一轮 lint 错误：删除 projects.service.ts 中未使用的 lastError 变量及赋值；删除 projects-write.spec.ts 中未使用的 bossId、groupLeaderId 变量及其对应 BOSS、GROUP_LEADER 常量。未改动其他文件，符合写入范围；SQL 仍参数化，时间仍使用 Clock；未新增任何依赖或错误码。"}
```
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
<<<FILE path="apps/api/test/projects-write.spec.ts">>>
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
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let salesId!: number;
let periodId!: number;

let projectAId!: number;
let projectBId!: number;
let projectEId!: number;

const MANAGER = 'write_manager';
const EA = 'write_ea';
const EB = 'write_eb';
const EC = 'write_ec';
const ED = 'write_ed';
const SALES = 'write_sales';

let taskSeq = 0;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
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

async function insertTask(
  projectId: number,
  ownerId: number,
  status: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `WTASK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 10, 'P2', $5, '2025-01-01', '2025-01-10', 1.0, 0, '[]'::jsonb, $3, $6)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, ownerId, projectId, status, periodId],
  );
  return result.rows[0]!.id;
}

async function countProjects(): Promise<number> {
  const result = await db.pool.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM project`,
  );
  return result.rows[0]!.count;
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

  managerId = await insertUser(MANAGER, managerRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eCId = await insertUser(EC, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects write', () => {
  it('工程师 POST /projects 返回 403', async () => {
    const res = await inject('POST', '/api/projects', eAId, EA, {
      name: '项目X',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales POST /projects 返回 403', async () => {
    const res = await inject('POST', '/api/projects', salesId, SALES, {
      name: '项目X',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员', async () => {
    const res = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目A',
      pm_id: eAId,
      member_ids: [eBId],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      code: string;
      members: Array<{ user_id: number; is_pm: boolean }>;
    }>();
    expect(body.code).toBe('PRJ-001');
    projectAId = body.id;
    expect(body.members).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ user_id: eAId, is_pm: true }),
        expect.objectContaining({ user_id: eBId, is_pm: false }),
      ]),
    );
  });

  it('再建一个不传 code 的项目自动生成 PRJ-002', async () => {
    const res = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目B',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{ id: number; code: string }>();
    expect(body.code).toBe('PRJ-002');
    projectBId = body.id;
  });

  it('传重复 code 返回 409', async () => {
    const res = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目C',
      code: 'PRJ-001',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('member_ids 含 sales 返回 400 且项目未创建', async () => {
    const before = await countProjects();
    const res = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目D',
      pm_id: eAId,
      member_ids: [salesId],
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
    const after = await countProjects();
    expect(after).toBe(before);
  });

  it('deliverables 去空格去空行', async () => {
    const res = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目E',
      pm_id: eAId,
      deliverables: ['  a ', '', 'b'],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    projectEId = body.id;
    expect(body.deliverables).toEqual([
      { text: 'a', done: false },
      { text: 'b', done: false },
    ]);
  });

  it('eA(PM) PATCH 改名返回 200', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eAId,
      EA,
      { name: '项目A改' },
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ name: string }>();
    expect(body.name).toBe('项目A改');
  });

  it('eB(成员) PATCH 返回 403', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eBId,
      EB,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD(非成员) PATCH 返回 404', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eDId,
      ED,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('PATCH 空 body 返回 400', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eAId,
      EA,
      {},
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('PATCH deliverables 勾选 done=true 生效', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eAId,
      EA,
      { deliverables: [{ text: 'a', done: true }] },
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    expect(body.deliverables[0]?.done).toBe(true);
  });

  it('PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403', async () => {
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eAId,
      EA,
      { pm_id: eCId },
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      members: Array<{ user_id: number; is_pm: boolean }>;
    }>();
    expect(body.members).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ user_id: eCId, is_pm: true }),
        expect.objectContaining({ user_id: eAId, is_pm: false }),
      ]),
    );

    const denied = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eAId,
      EA,
      { name: 'y' },
    );
    expect(denied.statusCode).toBe(403);
    expect(denied.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('项目 completed 后 PATCH 返回 422', async () => {
    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      projectAId,
    ]);
    const res = await inject(
      'PATCH',
      `/api/projects/${projectAId}`,
      eCId,
      EC,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('有 active 任务的项目 DELETE 返回 422', async () => {
    await insertTask(projectBId, eAId, 'active');
    const res = await inject(
      'DELETE',
      `/api/projects/${projectBId}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('空项目 manager DELETE 返回 204，之后 GET 返回 404', async () => {
    const created = await inject('POST', '/api/projects', managerId, MANAGER, {
      name: '项目F',
      pm_id: eAId,
    });
    expect(created.statusCode).toBe(201);
    const projectFId = created.json<{ id: number }>().id;

    const deleted = await inject(
      'DELETE',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(deleted.statusCode).toBe(204);

    const after = await inject(
      'GET',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(after.statusCode).toBe(404);
    expect(after.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 是 PM 但没有 project.delete 权限 DELETE 返回 403', async () => {
    const res = await inject(
      'DELETE',
      `/api/projects/${projectEId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});

<<<END>>>