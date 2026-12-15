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
