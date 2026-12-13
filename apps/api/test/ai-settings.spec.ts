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
let bossId!: number;
let engineerId!: number;

function cookie(userId: number, username: string): string {
  return `rdw_session=${fastify.jwt.sign({ sub: userId, username, tv: 0 })}`;
}

async function inject(
  method: 'GET' | 'PATCH',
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

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0) RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('settings.ai') ON CONFLICT (code) DO NOTHING`,
  );
  const bossRole = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('boss', 'BOSS', '', 'all', true, true, true) RETURNING id`,
  );
  const bossRoleId = bossRole.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = 'settings.ai'`,
    [bossRoleId],
  );
  const engineerRole = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('engineer', '工程师', '', 'self', true, false, true) RETURNING id`,
  );
  bossId = await insertUser('ai_settings_boss', bossRoleId);
  engineerId = await insertUser('ai_settings_engineer', engineerRole.rows[0]!.id);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('ai models and routes', () => {
  it('返回 DeepSeek 预置模型（1M 上下文）', async () => {
    const res = await inject('GET', '/api/ai/models', bossId, 'ai_settings_boss');
    expect(res.statusCode).toBe(200);
    const models = res.json<Array<{ modelId: string; contextWindow: number }>>();
    const flash = models.find((item) => item.modelId === 'deepseek-flash');
    const pro = models.find((item) => item.modelId === 'deepseek-v4-pro');
    expect(flash?.contextWindow).toBe(1000000);
    expect(pro?.contextWindow).toBe(1000000);
  });

  it('总开关默认关闭，可切换并持久化', async () => {
    const before = await inject('GET', '/api/ai/routes', bossId, 'ai_settings_boss');
    const route = before
      .json<Array<{ feature: string; enabled: boolean }>>()
      .find((item) => item.feature === 'suggestions');
    expect(route?.enabled).toBe(false);

    const toggled = await inject(
      'PATCH',
      '/api/ai/routes/suggestions',
      bossId,
      'ai_settings_boss',
      { enabled: true },
    );
    expect(toggled.statusCode).toBe(200);
    expect(toggled.json<{ enabled: boolean }>().enabled).toBe(true);

    const after = await inject('GET', '/api/ai/routes', bossId, 'ai_settings_boss');
    expect(
      after
        .json<Array<{ feature: string; enabled: boolean }>>()
        .find((item) => item.feature === 'suggestions')?.enabled,
    ).toBe(true);
  });

  it('无 settings.ai 权限返回 403', async () => {
    const res = await inject(
      'GET',
      '/api/ai/models',
      engineerId,
      'ai_settings_engineer',
    );
    expect(res.statusCode).toBe(403);
  });
});
