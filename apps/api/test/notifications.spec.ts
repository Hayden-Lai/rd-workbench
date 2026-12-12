import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { AuthModule } from '../src/modules/auth/auth.module';
import { hashPassword } from '../src/modules/auth/password';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { NotificationsModule } from '../src/modules/notifications/notifications.module';
import { NotificationService } from '../src/modules/notifications/notification.service';
import { WeComChannel } from '../src/modules/notifications/channels/wecom.channel';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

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

interface IdRow {
  id: number;
}

interface NotificationListItem {
  id: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

interface NotificationListResponse {
  items: NotificationListItem[];
  page: number;
  pageSize: number;
  total: number;
}

interface UnreadCountResponse {
  count: number;
}

let db!: TestDatabase;
let app!: NestFastifyApplication;
let passwordHash = '';
let userA!: { id: number; username: string };
let userB!: { id: number; username: string };

function getFastify(): FastifyInstance {
  return app.getHttpAdapter().getInstance();
}

async function insertPermission(code: string): Promise<void> {
  await db.pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function grantPermission(userId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO user_permission_override (user_id, permission_id, effect)
     SELECT $1, id, 'grant'
       FROM permission
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, code],
  );
}

async function insertUser(username: string): Promise<{ id: number; username: string }> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $2, $3, 1)
     RETURNING id`,
    [username, username, passwordHash],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

function cookieForUser(userId: number, username: string): string {
  const fastify = getFastify();
  const token = fastify.jwt.sign({ sub: userId, username, tv: 1 });
  return `rdw_session=${token}`;
}

beforeAll(async () => {
  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  passwordHash = await hashPassword('TestPass123');

  const moduleRef = await Test.createTestingModule({
    imports: [DbModule, RbacModule, AuthModule, NotificationsModule],
    providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
  })
    .overrideProvider(DB_POOL)
    .useValue(db.pool)
    .compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'test-request-id' }),
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();

  await insertPermission('notification.view');

  userA = await insertUser('notify_user_a');
  userB = await insertUser('notify_user_b');
  await grantPermission(userA.id, 'notification.view');
  await grantPermission(userB.id, 'notification.view');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  restoreEnv();
}, 120000);

describe('notify inbox', () => {
  it('发送通知后仅本人可见，已读与全部已读按本人数据生效', async () => {
    const service = app.get(NotificationService);
    const fastify = getFastify();

    await service.send('task.assigned', userA.id, {
      taskTitle: '通知测试任务',
      dueDate: '2026-12-31',
    });

    const listA = await fastify.inject({
      method: 'GET',
      url: '/api/notifications?page=1&pageSize=20',
      headers: { cookie: cookieForUser(userA.id, userA.username) },
    });
    expect(listA.statusCode).toBe(200);
    const bodyA = listA.json<NotificationListResponse>();
    expect(bodyA.total).toBe(1);
    expect(bodyA.items).toHaveLength(1);
    expect(bodyA.items[0]?.event).toBe('task.assigned');

    const listB = await fastify.inject({
      method: 'GET',
      url: '/api/notifications?page=1&pageSize=20',
      headers: { cookie: cookieForUser(userB.id, userB.username) },
    });
    expect(listB.statusCode).toBe(200);
    expect(listB.json<NotificationListResponse>()).toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });

    const notificationId = bodyA.items[0]?.id;
    expect(notificationId).toBeTypeOf('number');

    const otherRead = await fastify.inject({
      method: 'POST',
      url: `/api/notifications/${notificationId}/read`,
      headers: { cookie: cookieForUser(userB.id, userB.username) },
    });
    expect(otherRead.statusCode).toBe(404);
    expect(otherRead.json<{ code: string }>().code).toBe('NOT_FOUND');

    await fastify.inject({
      method: 'POST',
      url: `/api/notifications/${notificationId}/read`,
      headers: { cookie: cookieForUser(userA.id, userA.username) },
    });

    const unreadAfterRead = await fastify.inject({
      method: 'GET',
      url: '/api/notifications/unread-count',
      headers: { cookie: cookieForUser(userA.id, userA.username) },
    });
    expect(unreadAfterRead.json<UnreadCountResponse>()).toEqual({ count: 0 });

    await service.send('task.assigned', userA.id, {
      taskTitle: '第二条通知',
      dueDate: '2026-12-31',
    });

    const readAll = await fastify.inject({
      method: 'POST',
      url: '/api/notifications/read-all',
      headers: { cookie: cookieForUser(userA.id, userA.username) },
    });
    expect(readAll.statusCode).toBe(204);

    const unreadAfterAll = await fastify.inject({
      method: 'GET',
      url: '/api/notifications/unread-count',
      headers: { cookie: cookieForUser(userA.id, userA.username) },
    });
    expect(unreadAfterAll.json<UnreadCountResponse>()).toEqual({ count: 0 });
  });
});

describe('wecom disabled', () => {
  it('企微渠道默认 disabled 且站内通知仍写入', async () => {
    const service = app.get(NotificationService);
    const wecom = app.get(WeComChannel);

    await db.pool.query(
      `INSERT INTO notification_template (event, title_tpl, body_tpl, channel, enabled)
       VALUES ($1, $2, $3, 'wecom', true)
       ON CONFLICT (event) DO UPDATE
          SET channel = 'wecom',
              enabled = true,
              title_tpl = EXCLUDED.title_tpl,
              body_tpl = EXCLUDED.body_tpl`,
      ['evidence.submitted', '证据已提交', '任务「{{taskTitle}}」的证据已提交。'],
    );

    await expect(wecom.send('evidence.submitted', userA.id, {})).resolves.toEqual({
      status: 'disabled',
    });

    await expect(
      service.send('evidence.submitted', userA.id, { taskTitle: '企微占位测试' }),
    ).resolves.toEqual({ status: 'sent' });

    const result = await db.pool.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM notification
        WHERE user_id = $1
          AND event = 'evidence.submitted'`,
      [userA.id],
    );
    expect(result.rows[0]?.count).toBe('1');
  });
});

describe('notify rules', () => {
  it('免打扰时段内普通事件跳过，豁免事件不受免打扰限制', async () => {
    const service = app.get(NotificationService);
    const quietUser = await insertUser('quiet_user');

    await db.pool.query(
      `UPDATE app_user
          SET notify_quiet_hours = $1::jsonb
        WHERE id = $2`,
      [JSON.stringify({ start: '00:00', end: '23:59' }), quietUser.id],
    );

    await expect(
      service.send('task.assigned', quietUser.id, { taskTitle: '免打扰任务' }),
    ).resolves.toEqual({ status: 'skipped' });

    for (const event of ['p0p1.alert', 'settlement.published', 'appeal.result'] as const) {
      await expect(service.send(event, quietUser.id, {})).resolves.toEqual({
        status: 'sent',
      });
    }

    const result = await db.pool.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM notification
        WHERE user_id = $1`,
      [quietUser.id],
    );
    expect(result.rows[0]?.count).toBe('3');
  });

  it('同一建议事件 24 小时内不重复发送', async () => {
    const service = app.get(NotificationService);
    const dedupUser = await insertUser('dedup_user');

    await expect(
      service.send('suggestion.reminder', dedupUser.id, { suggestion: '第一条建议' }),
    ).resolves.toEqual({ status: 'sent' });

    await expect(
      service.send('suggestion.reminder', dedupUser.id, { suggestion: '第二条建议' }),
    ).resolves.toEqual({ status: 'skipped' });

    const result = await db.pool.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM notification
        WHERE user_id = $1
          AND event = 'suggestion.reminder'`,
      [dedupUser.id],
    );
    expect(result.rows[0]?.count).toBe('1');
  });
});
