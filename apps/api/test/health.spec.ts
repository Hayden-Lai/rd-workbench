import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/main';

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET'] as const;
type EnvKey = (typeof ENV_KEYS)[number];
const savedEnv: Partial<Record<EnvKey, string | undefined>> = {};

for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

function restoreEnv(): void {
  for (const key of ENV_KEYS) {
    const saved = savedEnv[key];
    if (saved === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved;
    }
  }
}

describe('health', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@127.0.0.1:1/rdw_test';
    process.env.JWT_SECRET = 'jwt-secret-16chars';
    process.env.APP_SECRET = 'app-secret-16chars';
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
    restoreEnv();
  });

  it('GET /api/health 返回 200 且 body.status==="ok"、响应头含 x-request-id', async () => {
    const res = await app.getHttpAdapter().getInstance().inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();

    const body = JSON.parse(res.body) as {
      status?: string;
      version?: string;
      db?: string;
    };
    expect(body.status).toBe('ok');
    expect(['up', 'down']).toContain(body.db);
  });
});
