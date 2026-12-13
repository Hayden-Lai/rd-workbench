import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import {
  validateBaseUrl,
  type DnsLookup,
} from '../src/modules/ai/providers/providers.ssrf';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
let bossId!: number;
let engineerId!: number;

const BOSS = 'ai_boss';
const ENGINEER = 'ai_engineer';

const publicLookup: DnsLookup = async () => [
  { address: '93.184.216.34', family: 4 },
];

function cookie(userId: number, username: string): string {
  return `rdw_session=${fastify.jwt.sign({ sub: userId, username, tv: 0 })}`;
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

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, token_version)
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

async function createProvider(
  name: string,
  apiKey = 'sk-test-1234',
): Promise<{ id: number; apiKey: string }> {
  const res = await inject('POST', '/api/ai/providers', bossId, BOSS, {
    name,
    protocol: 'openai',
    baseUrl: 'https://example.com',
    apiKey,
    enabled: false,
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number; apiKey: string }>();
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
  bossId = await insertUser(BOSS, bossRoleId);
  engineerId = await insertUser(ENGINEER, engineerRole.rows[0]!.id);
}, 120000);

afterAll(async () => {
  vi.unstubAllGlobals();
  await app?.close();
  await db?.drop();
}, 120000);

describe('ai key write only', () => {
  it('接口只返回掩码，数据库只存密文', async () => {
    const created = await createProvider('DeepSeek Test');
    expect(created.apiKey).toBe('****1234');

    const list = await inject('GET', '/api/ai/providers', bossId, BOSS);
    const items = list.json<Array<{ apiKey: string }>>();
    expect(items.find((item) => item.apiKey === '****1234')).toBeDefined();

    const row = await db.pool.query<{
      api_key_ciphertext: string;
      key_last4: string;
    }>(
      `SELECT api_key_ciphertext, key_last4 FROM ai_provider WHERE id = $1`,
      [created.id],
    );
    expect(row.rows[0]?.api_key_ciphertext).not.toBe('sk-test-1234');
    expect(row.rows[0]?.key_last4).toBe('1234');
  });
});

describe('ai ssrf guard', () => {
  const rejected = [
    'http://example.com',
    'https://127.0.0.1',
    'https://10.0.0.1',
    'https://192.168.1.1',
    'https://169.254.169.254',
    'https://localhost',
    'https://foo.local',
    'https://[fc00::1]',
    'https://[fe80::1]',
    'https://[::1]',
  ];

  it('拒绝非 HTTPS 与内网地址', async () => {
    for (const url of rejected) {
      await expect(validateBaseUrl(url, publicLookup)).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
      });
    }
  });

  it('接受公网 HTTPS 地址', async () => {
    await expect(
      validateBaseUrl('https://example.com', publicLookup),
    ).resolves.toBeUndefined();
    await expect(
      validateBaseUrl('https://api.deepseek.com', publicLookup),
    ).resolves.toBeUndefined();
  });

  it('创建服务商时内网地址返回 400', async () => {
    const res = await inject('POST', '/api/ai/providers', bossId, BOSS, {
      name: 'SSRF Bad',
      baseUrl: 'https://127.0.0.1',
      apiKey: 'sk-x',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});

describe('ai test connection', () => {
  it('BOSS 可测试连接并写审计，无权限用户 403', async () => {
    const provider = await createProvider('Connection Test');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200 })),
    );
    const tested = await inject(
      'POST',
      `/api/ai/providers/${provider.id}/test`,
      bossId,
      BOSS,
    );
    expect(tested.statusCode).toBe(200);
    const body = tested.json<{ ok: boolean; latencyMs: number }>();
    expect(body.ok).toBe(true);
    expect(typeof body.latencyMs).toBe('number');

    const audit = await db.pool.query<{ after: Record<string, unknown> }>(
      `SELECT after FROM audit_log
        WHERE action = 'ai.provider.test' AND target_id = $1`,
      [String(provider.id)],
    );
    expect(audit.rows[0]).toBeDefined();
    expect(JSON.stringify(audit.rows[0]?.after)).not.toContain('sk-test');

    const forbidden = await inject(
      'POST',
      `/api/ai/providers/${provider.id}/test`,
      engineerId,
      ENGINEER,
    );
    expect(forbidden.statusCode).toBe(403);
  });

  it('外部返回 500 时 ok=false', async () => {
    const provider = await createProvider('Connection Fail');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500 })),
    );
    const tested = await inject(
      'POST',
      `/api/ai/providers/${provider.id}/test`,
      bossId,
      BOSS,
    );
    expect(tested.statusCode).toBe(200);
    const body = tested.json<{ ok: boolean; error?: string }>();
    expect(body.ok).toBe(false);
    expect(body.error).toContain('500');
  });
});

describe('ai preset', () => {
  it('未配置 Key 的预置服务商不能启用，列表掩码为 ****', async () => {
    const preset = await db.pool.query<IdRow>(
      `INSERT INTO ai_provider
         (name, protocol, base_url, api_key_ciphertext, key_last4, enabled)
       VALUES ('DeepSeek Preset', 'openai', 'https://api.deepseek.com', NULL, NULL, false)
       RETURNING id`,
    );
    const id = preset.rows[0]!.id;

    const enable = await inject(
      'PATCH',
      `/api/ai/providers/${id}`,
      bossId,
      BOSS,
      { enabled: true },
    );
    expect(enable.statusCode).toBe(400);

    const list = await inject('GET', '/api/ai/providers', bossId, BOSS);
    const found = list
      .json<Array<{ id: number; apiKey: string }>>()
      .find((item) => item.id === id);
    expect(found?.apiKey).toBe('****');
  });
});
