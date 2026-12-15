import { randomBytes } from 'node:crypto';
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

let engineerRoleId!: number;
let managerRoleId!: number;
let noPermRoleId!: number;
let bossRoleId!: number;

let ownerAId!: number;
let ownerBId!: number;
let managerAId!: number;
let managerBId!: number;
let noPermUserId!: number;
let bossUserId!: number;

let periodId!: number;
let taskOwnerAId!: number;
let taskOwnerBId!: number;

const OWNER_A = 'reviewer_owner_a';
const OWNER_B = 'reviewer_owner_b';
const MANAGER_A = 'reviewer_manager_a';
const MANAGER_B = 'reviewer_manager_b';
const NO_PERM = 'reviewer_no_perm';
const BOSS = 'reviewer_boss';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST' | 'PUT',
  url: string,
  userId: number,
  username: string,
  payload?: Record<string, unknown>,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function insertRole(
  code: string,
  name: string,
  dataScope: string,
  permissions: string[],
): Promise<number> {
  const role = await db.pool.query<IdRow>(
    `INSERT INTO role
       (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $2, '', $3, false, false, true)
     RETURNING id`,
    [code, name, dataScope],
  );
  const roleId = role.rows[0]!.id;
  for (const permission of permissions) {
    await db.pool.query(
      `INSERT INTO role_permission (role_id, permission_id)
       SELECT $1, id FROM permission WHERE code = $2`,
      [roleId, permission],
    );
  }
  return roleId;
}

async function insertUser(
  username: string,
  roleId: number,
  managerId?: number,
): Promise<number> {
  const inserted = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const userId = inserted.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [userId, roleId],
  );
  if (managerId !== undefined) {
    // 团队范围按组织单元计算：与所属经理放在同一个团队
    await db.pool.query(
      `UPDATE app_user SET org_unit_id = (SELECT org_unit_id FROM app_user WHERE id = $1) WHERE id = $2`,
      [managerId, userId],
    );
  }
  return userId;
}

async function insertTask(ownerId: number): Promise<number> {
  const taskNo = `REV-${randomBytes(4).toString('hex')}`;
  const inserted = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, source_type, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, 7, 'P2', 'active',
        '2026-12-10', '2026-12-20', 1, 0, '[]'::jsonb, NULL, $3, $4)
     RETURNING id`,
    [taskNo, `任务 ${taskNo}`, ownerId, periodId],
  );
  return inserted.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
    `INSERT INTO permission (code)
     VALUES ('task.evidence'), ('acceptance.review'), ('*')
     ON CONFLICT (code) DO NOTHING`,
  );

  engineerRoleId = await insertRole('engineer', '工程师', 'self', [
    'task.evidence',
  ]);
  managerRoleId = await insertRole('manager', '经理', 'team', [
    'acceptance.review',
  ]);
  noPermRoleId = await insertRole('no_perm', '无权限', 'self', []);
  bossRoleId = await insertRole('boss', '老板', 'all', ['*']);

  const teamA = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', 'reviewer-team-a') RETURNING id`,
  );
  const teamB = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', 'reviewer-team-b') RETURNING id`,
  );
  managerAId = await insertUser(MANAGER_A, managerRoleId);
  managerBId = await insertUser(MANAGER_B, managerRoleId);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    teamA.rows[0]!.id,
    managerAId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    teamB.rows[0]!.id,
    managerBId,
  ]);
  ownerAId = await insertUser(OWNER_A, engineerRoleId, managerAId);
  ownerBId = await insertUser(OWNER_B, engineerRoleId, managerBId);
  noPermUserId = await insertUser(NO_PERM, noPermRoleId);
  bossUserId = await insertUser(BOSS, bossRoleId);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  taskOwnerAId = await insertTask(ownerAId);
  taskOwnerBId = await insertTask(ownerBId);

  await db.pool.query(
    `INSERT INTO task_evidence
       (task_id, version, text, links, attachment_ids, submitted_at, is_late,
        created_at, updated_at)
     VALUES
       ($1, 1, $2, '[]'::jsonb, '[]'::jsonb, now(), false, now(), now())`,
    [taskOwnerAId, '可读证据内容'.repeat(10)],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('evidence read by reviewer', () => {
  it('负责人可读自己的证据列表与指定版本', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence`,
      ownerAId,
      OWNER_A,
    );
    expect(list.statusCode).toBe(200);
    expect(
      list.json<{ items: Array<{ version: number }> }>().items,
    ).toMatchObject([{ version: 1 }]);

    const version = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence/1`,
      ownerAId,
      OWNER_A,
    );
    expect(version.statusCode).toBe(200);
    expect(version.json<{ version: number }>().version).toBe(1);
  });

  it('团队内经理可读本团队成员任务证据', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence`,
      managerAId,
      MANAGER_A,
    );
    expect(list.statusCode).toBe(200);
    expect(
      list.json<{ items: Array<{ version: number }> }>().items,
    ).toMatchObject([{ version: 1 }]);

    const version = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence/1`,
      managerAId,
      MANAGER_A,
    );
    expect(version.statusCode).toBe(200);
    expect(version.json<{ version: number }>().version).toBe(1);
  });

  it('另一团队经理读取范围外任务证据返回 404', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence`,
      managerBId,
      MANAGER_B,
    );
    expect(list.statusCode).toBe(404);
  });

  it('工程师读取其他工程师的任务证据返回 404', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerBId}/evidence`,
      ownerAId,
      OWNER_A,
    );
    expect(list.statusCode).toBe(404);
  });

  it('无 task.evidence 且无 acceptance.review 的用户返回 403', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence`,
      noPermUserId,
      NO_PERM,
    );
    expect(list.statusCode).toBe(403);
  });

  it('经理仍不能提交证据', async () => {
    const post = await inject(
      'POST',
      `/api/tasks/${taskOwnerAId}/evidence`,
      managerAId,
      MANAGER_A,
      { text: '证'.repeat(50) },
    );
    expect(post.statusCode).toBe(403);
  });
});

describe('boss evidence read', () => {
  it('BOSS 读取他人待验收任务的证据列表和指定版本均 200', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence`,
      bossUserId,
      BOSS,
    );
    expect(list.statusCode).toBe(200);
    expect(
      list.json<{ items: Array<{ version: number }> }>().items,
    ).toMatchObject([{ version: 1 }]);

    const version = await inject(
      'GET',
      `/api/tasks/${taskOwnerAId}/evidence/1`,
      bossUserId,
      BOSS,
    );
    expect(version.statusCode).toBe(200);
    expect(version.json<{ version: number }>().version).toBe(1);
  });

  it('工程师读取他人任务证据仍 404', async () => {
    const list = await inject(
      'GET',
      `/api/tasks/${taskOwnerBId}/evidence`,
      ownerAId,
      OWNER_A,
    );
    expect(list.statusCode).toBe(404);
  });
});
