import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

type Method = 'GET' | 'POST' | 'DELETE';

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let managerId!: number;
let selfReviewerId!: number;
let noReviewerId!: number;
let submitterId!: number;

let submittedId = 0;
let draftId = 0;

const MANAGER = 'fx33_manager';
const SELF_REVIEWER = 'fx33_self_reviewer';
const NO_REVIEWER = 'fx33_no_reviewer';
const SUBMITTER = 'fx33_submitter';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: Method,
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
  orgUnitId: number | null = null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version, org_unit_id)
     VALUES ($1, $1, 'hash', 'active', $2, 0, $3)
     RETURNING id`,
    [username, roleId, orgUnitId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertOrgUnit(
  type: string,
  name: string,
  parentId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ($1, $2, $3) RETURNING id`,
    [type, name, parentId],
  );
  return result.rows[0]!.id;
}

async function createDemand(
  userId: number,
  username: string,
  title: string,
): Promise<number> {
  const res = await inject('POST', '/api/content', userId, username, {
    title,
    audience: '研发部',
    expectedAt: '2030-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number }>().id;
}

async function listIds(userId: number, username: string): Promise<number[]> {
  const res = await inject('GET', '/api/content', userId, username);
  expect(res.statusCode).toBe(200);
  return res
    .json<{ items: Array<{ id: number }> }>()
    .items.map((item) => item.id)
    .sort((a, b) => a - b);
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'content.request.create',
    'content.request.view',
    'content.request.review',
    'content.request.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const managerRole = await seedRole('fx33_manager_role', 'team');
  const selfReviewerRole = await seedRole('fx33_self_reviewer_role', 'self');
  const noReviewRole = await seedRole('fx33_no_review_role', 'team');
  const submitterRole = await seedRole('fx33_submitter_role', 'self');

  await grant(managerRole, 'content.request.create');
  await grant(managerRole, 'content.request.view');
  await grant(managerRole, 'content.request.review');
  await grant(managerRole, 'content.request.delete');

  await grant(selfReviewerRole, 'content.request.create');
  await grant(selfReviewerRole, 'content.request.view');
  await grant(selfReviewerRole, 'content.request.review');

  await grant(noReviewRole, 'content.request.create');
  await grant(noReviewRole, 'content.request.view');

  await grant(submitterRole, 'content.request.create');
  await grant(submitterRole, 'content.request.view');

  const teamA = await insertOrgUnit('team', 'TA', null);
  const teamB = await insertOrgUnit('team', 'TB', null);
  await insertOrgUnit('group', 'GA1', teamA);
  const groupB1 = await insertOrgUnit('group', 'GB1', teamB);

  managerId = await insertUser(MANAGER, managerRole, teamA);
  selfReviewerId = await insertUser(SELF_REVIEWER, selfReviewerRole, teamA);
  noReviewerId = await insertUser(NO_REVIEWER, noReviewRole, teamA);
  submitterId = await insertUser(SUBMITTER, submitterRole, groupB1);

  submittedId = await createDemand(
    submitterId,
    SUBMITTER,
    '范围外 SUBMITTED 需求',
  );
  draftId = await createDemand(submitterId, SUBMITTER, '范围外 DRAFT 需求');
  await db.pool.query(
    `UPDATE content_demand SET status = 'DRAFT' WHERE id = $1`,
    [draftId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('content review list', () => {
  it('team 范围且有 review 权限的经理可看到范围外 SUBMITTED，详情 200', async () => {
    const ids = await listIds(managerId, MANAGER);
    expect(ids).toContain(submittedId);

    const detail = await inject(
      'GET',
      `/api/content/${submittedId}`,
      managerId,
      MANAGER,
    );
    expect(detail.statusCode).toBe(200);
  });

  it('同样的经理看不到范围外 DRAFT/非 SUBMITTED 需求', async () => {
    const ids = await listIds(managerId, MANAGER);
    expect(ids).not.toContain(draftId);

    const detail = await inject(
      'GET',
      `/api/content/${draftId}`,
      managerId,
      MANAGER,
    );
    expect(detail.statusCode).toBe(404);
  });

  it('self 范围审核员列表和详情都看不到范围外 SUBMITTED', async () => {
    const ids = await listIds(selfReviewerId, SELF_REVIEWER);
    expect(ids).not.toContain(submittedId);

    const detail = await inject(
      'GET',
      `/api/content/${submittedId}`,
      selfReviewerId,
      SELF_REVIEWER,
    );
    expect(detail.statusCode).toBe(404);
  });

  it('无 review 权限的用户看不到范围外 SUBMITTED', async () => {
    const ids = await listIds(noReviewerId, NO_REVIEWER);
    expect(ids).not.toContain(submittedId);

    const detail = await inject(
      'GET',
      `/api/content/${submittedId}`,
      noReviewerId,
      NO_REVIEWER,
    );
    expect(detail.statusCode).toBe(404);
  });

  it('经理删除范围外 SUBMITTED 仍 404', async () => {
    const res = await inject(
      'DELETE',
      `/api/content/${submittedId}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(404);
  });
});
