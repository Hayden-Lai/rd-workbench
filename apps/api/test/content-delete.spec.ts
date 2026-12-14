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

let engineerId!: number;
let otherEngineerId!: number;
let managerId!: number;
let teamMemberId!: number;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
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
  return id;
}

async function createDemand(
  userId: number,
  username: string,
  title: string,
): Promise<number> {
  const res = await inject('POST', '/api/content', userId, username, {
    title,
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number }>().id;
}

async function insertDraftDemand(
  submitterId: number,
  title: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO content_demand
       (demand_no, title, audience, expected_at, kind, refs, format,
        submitter_id, status, version, created_at, updated_at)
     VALUES ($1, $2, '研发部', '2026-12-31', 'ARTICLE', '[]', '图文',
             $3, 'DRAFT', 1, now(), now())
     RETURNING id`,
    [`CD-DELETE-${title}`, title, submitterId],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'content.request.create',
    'content.request.view',
    'content.request.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('delete_engineer', 'self');
  const noDeleteRole = await seedRole('delete_no_perm', 'self');

  await grant(engineerRole, 'content.request.create');
  await grant(engineerRole, 'content.request.view');
  await grant(engineerRole, 'content.request.delete');
  await grant(noDeleteRole, 'content.request.create');
  await grant(noDeleteRole, 'content.request.view');

  engineerId = await insertUser('delete_engineer_user', engineerRole);
  otherEngineerId = await insertUser('delete_other_engineer', noDeleteRole);

  const managerRole = await seedRole('delete_manager_role', 'team');
  await grant(managerRole, 'content.request.create');
  await grant(managerRole, 'content.request.view');
  await grant(managerRole, 'content.request.delete');
  managerId = await insertUser('delete_manager_user', managerRole);

  const teamMemberRole = await seedRole('delete_team_member_role', 'self');
  await grant(teamMemberRole, 'content.request.create');
  await grant(teamMemberRole, 'content.request.view');
  teamMemberId = await insertUser('delete_team_member_user', teamMemberRole);

  const unit = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (name) VALUES ($1) RETURNING id`,
    ['content-delete-team'],
  );
  const unitId = unit.rows[0]!.id;
  await db.pool.query(
    `UPDATE app_user SET org_unit_id = $1 WHERE id = $2`,
    [unitId, managerId],
  );
  await db.pool.query(
    `UPDATE app_user SET org_unit_id = $1 WHERE id = $2`,
    [unitId, teamMemberId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('content delete', () => {
  it('草稿可删且写审计', async () => {
    const demandId = await insertDraftDemand(engineerId, '可删除草稿');
    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(res.statusCode).toBe(204);

    const audit = await db.pool.query(
      `SELECT action, target_type, target_id, before
         FROM audit_log
        WHERE action = 'content.request.delete'
          AND target_id = $1`,
      [String(demandId)],
    );
    expect(audit.rows).toHaveLength(1);
    expect(audit.rows[0]!.action).toBe('content.request.delete');
    expect(audit.rows[0]!.target_type).toBe('content_demand');
    expect(audit.rows[0]!.before).not.toBeNull();

    const detail = await inject(
      'GET',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(detail.statusCode).toBe(404);
  });

  it('已指派不可删', async () => {
    const demandId = await createDemand(engineerId, 'delete_engineer_user', '已指派需求');
    await db.pool.query(
      `UPDATE content_demand SET status = 'ASSIGNED', claimer_id = $2 WHERE id = $1`,
      [demandId, otherEngineerId],
    );
    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('无 content.request.delete 403', async () => {
    const demandId = await insertDraftDemand(otherEngineerId, '无权限删除');
    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      otherEngineerId,
      'delete_other_engineer',
    );
    expect(res.statusCode).toBe(403);
  });

  it('范围外 404', async () => {
    const demandId = await insertDraftDemand(otherEngineerId, '范围外删除');
    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(res.statusCode).toBe(404);
  });

  it('删除后详情 404', async () => {
    const demandId = await insertDraftDemand(engineerId, '删除后详情');
    const del = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(del.statusCode).toBe(204);

    const detail = await inject(
      'GET',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(detail.statusCode).toBe(404);
  });
});

describe('content delete scope', () => {
  it('经理对范围外他人 SUBMITTED 需求删除返回 404 且记录仍在', async () => {
    const demandId = await createDemand(
      otherEngineerId,
      'delete_other_engineer',
      '经理范围外提交需求',
    );

    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      managerId,
      'delete_manager_user',
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');

    const row = await db.pool.query(
      `SELECT id FROM content_demand WHERE id = $1`,
      [demandId],
    );
    expect(row.rows).toHaveLength(1);
  });

  it('提交人删自己的 DRAFT 返回 204', async () => {
    const demandId = await insertDraftDemand(engineerId, 'scope-self-draft');
    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      engineerId,
      'delete_engineer_user',
    );
    expect(res.statusCode).toBe(204);

    const row = await db.pool.query(
      `SELECT id FROM content_demand WHERE id = $1`,
      [demandId],
    );
    expect(row.rows).toHaveLength(0);
  });

  it('经理删本团队成员的 SUBMITTED 返回 204', async () => {
    const demandId = await createDemand(
      teamMemberId,
      'delete_team_member_user',
      '经理删团队成员需求',
    );

    const res = await inject(
      'DELETE',
      `/api/content/${demandId}`,
      managerId,
      'delete_manager_user',
    );
    expect(res.statusCode).toBe(204);

    const row = await db.pool.query(
      `SELECT id FROM content_demand WHERE id = $1`,
      [demandId],
    );
    expect(row.rows).toHaveLength(0);
  });
});
