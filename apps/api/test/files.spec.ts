import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { Clock } from '../src/common/clock/clock';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { AuthModule } from '../src/modules/auth/auth.module';
import { FilesModule } from '../src/modules/files/files.module';
import { FilesService } from '../src/modules/files/files.service';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { hashPassword } from '../src/modules/auth/password';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import { loadConfig } from '../src/config/env';

interface IdRow {
  id: number;
}

interface UserFixture {
  id: number;
  username: string;
}

@Module({
  imports: [DbModule, RbacModule, AuthModule, FilesModule],
  providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
})
class FilesTestModule {}

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'UPLOAD_DIR'] as const;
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

let db: TestDatabase;
let app: NestFastifyApplication;
let fastify: FastifyInstance;
let tmpDir: string;
let passwordHash: string;
let owner: UserFixture;
let editor: UserFixture;
let viewer: UserFixture;
let stranger: UserFixture;
let taskId: number;

let ownerCookie: string;
let editorCookie: string;
let viewerCookie: string;
let strangerCookie: string;

const BOUNDARY = '----rdwfilesboundary';

function cookieForUser(
  userId: number,
  username: string,
  tokenVersion = 1,
): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: tokenVersion });
  return `rdw_session=${token}`;
}

function createMultipartBody(
  fileName: string,
  mime: string,
  content: Buffer,
  fields: Record<string, string>,
): Buffer {
  const chunks: Buffer[] = [];

  chunks.push(Buffer.from(`--${BOUNDARY}\r\n`));
  chunks.push(
    Buffer.from(
      `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`,
    ),
  );
  chunks.push(Buffer.from(`Content-Type: ${mime}\r\n\r\n`));
  chunks.push(content);
  chunks.push(Buffer.from('\r\n'));

  for (const [name, value] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${BOUNDARY}\r\n`));
    chunks.push(Buffer.from(`Content-Disposition: form-data; name="${name}"\r\n\r\n`));
    chunks.push(Buffer.from(value));
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${BOUNDARY}--\r\n`));
  return Buffer.concat(chunks);
}

async function uploadBuffer(
  fileName: string,
  mime: string,
  content: Buffer,
  cookie: string,
  includeWriteHeader = true,
) {
  const payload = createMultipartBody(fileName, mime, content, {
    owner_type: 'task',
    owner_id: String(taskId),
  });

  return fastify.inject({
    method: 'POST',
    url: '/api/files/upload',
    headers: {
      cookie,
      ...(includeWriteHeader ? { 'x-requested-with': 'rdw' } : {}),
      'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
    },
    payload,
  });
}

async function downloadFile(
  id: number,
  cookie?: string,
) {
  return fastify.inject({
    method: 'GET',
    url: `/api/files/${id}/download`,
    headers: cookie ? { cookie } : {},
  });
}

async function insertRole(code: string, dataScope: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $2, $3)
     ON CONFLICT (code) DO NOTHING`,
    [code, code, dataScope],
  );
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
      WHERE code = $2`,
    [userId, code],
  );
}

async function insertUser(
  username: string,
  roleCode: string,
): Promise<UserFixture> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $2, $3, 1)
     RETURNING id`,
    [username, username, passwordHash],
  );
  const id = result.rows[0]?.id;
  if (!id) {
    throw new Error('插入测试用户失败');
  }

  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [id, roleCode],
  );

  return { id, username };
}

async function insertTask(ownerId: number): Promise<number> {
  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status)
     VALUES ($1, $2)
     RETURNING id`,
    ['2026-12', 'active'],
  );
  const periodId = periodResult.rows[0]?.id;
  if (!periodId) {
    throw new Error('插入 period 失败');
  }

  const taskResult = await db.pool.query<IdRow>(
    `INSERT INTO task (
       task_no, title, owner_id, category, work_type_code,
       work_type_snapshot, fixed_points, priority, status,
       start_date, due_date, plan_days, dod_snapshot, created_by, period_id
     ) VALUES (
       $1, $2, $3, $4, $5,
       $6::jsonb, $7, $8, $9,
       $10, $11, $12, $13::jsonb, $14, $15
     )
     RETURNING id`,
    [
      `T-FILE-${randomBytes(4).toString('hex')}`,
      '文件服务测试任务',
      ownerId,
      'A',
      'dev',
      '{"name":"开发"}',
      10,
      'P1',
      'active',
      '2026-12-01',
      '2026-12-31',
      2,
      '{"criteria":[]}',
      ownerId,
      periodId,
    ],
  );
  const id = taskResult.rows[0]?.id;
  if (!id) {
    throw new Error('插入 task 失败');
  }
  return id;
}

beforeAll(async () => {
  tmpDir = mkdtempSync(join(tmpdir(), 'rdw-files-'));
  process.env.UPLOAD_DIR = tmpDir;

  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  passwordHash = await hashPassword('TestPass123');

  const moduleRef = await Test.createTestingModule({
    imports: [FilesTestModule],
  })
    .overrideProvider(DB_POOL)
    .useValue(db.pool)
    .overrideProvider(Clock)
    .useValue(new Clock(() => new Date('2026-12-05T00:00:00Z')))
    .compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'test-request-id' }),
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  fastify = app.getHttpAdapter().getInstance();

  await insertRole('owner_role', 'self');
  await insertRole('all_role', 'all');
  await insertPermission('task.create');

  owner = await insertUser('files_owner', 'owner_role');
  editor = await insertUser('files_editor', 'all_role');
  viewer = await insertUser('files_viewer', 'all_role');
  stranger = await insertUser('files_stranger', 'owner_role');

  await grantPermission(editor.id, 'task.create');
  taskId = await insertTask(owner.id);

  ownerCookie = cookieForUser(owner.id, owner.username);
  editorCookie = cookieForUser(editor.id, editor.username);
  viewerCookie = cookieForUser(viewer.id, viewer.username);
  strangerCookie = cookieForUser(stranger.id, stranger.username);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  rmSync(tmpDir, { recursive: true, force: true });
  restoreEnv();
}, 120000);

describe('storage path', () => {
  it('默认存储根目录来自 UPLOAD_DIR', () => {
    const config = loadConfig({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      JWT_SECRET: 'a'.repeat(32),
      APP_SECRET: 'b'.repeat(32),
    });

    expect(config.UPLOAD_DIR).toBe('/www/devman/uploads');
  });

  it('上传按年月分子目录且 uuid 文件名', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('ok.png', 'image/png', png, ownerCookie);

    expect(res.statusCode).toBe(201);
    const body = res.json<{ stored_name: string }>();
    expect(body.stored_name).toMatch(/^2026\/12\/[0-9a-f-]{36}\.png$/);

    const absolute = join(tmpDir, body.stored_name);
    expect(existsSync(absolute)).toBe(true);
  });
});

describe('upload limits', () => {
  it('普通文件超过 20MB 抛 FILE_TOO_LARGE', async () => {
    const big = Buffer.alloc(21 * 1024 * 1024, 'a');
    const res = await uploadBuffer('big.txt', 'text/plain', big, ownerCookie);

    expect(res.statusCode).toBe(413);
    expect(res.json<{ code: string }>().code).toBe('FILE_TOO_LARGE');
  }, 30000);

  it('视频超过 100MB 抛 FILE_TOO_LARGE', async () => {
    const service = app.get(FilesService);
    const assertSize = (
      service as unknown as {
        assertSizeAllowed: (mime: string, size: number) => void;
      }
    ).assertSizeAllowed.bind(service);

    expect(() => assertSize('video/mp4', 101 * 1024 * 1024)).toThrow(
      '文件大小超出限制',
    );
  });

  it('类型不在白名单抛 FILE_TYPE_NOT_ALLOWED', async () => {
    const res = await uploadBuffer(
      'bad.exe',
      'application/x-msdownload',
      Buffer.from('abc'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });
});

describe('magic number', () => {
  it('伪造扩展名（jpg 但内容为文本）抛 FILE_TYPE_NOT_ALLOWED', async () => {
    const res = await uploadBuffer(
      'fake.jpg',
      'image/jpeg',
      Buffer.from('hello world'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('正确 PNG 魔数通过', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('ok.png', 'image/png', png, ownerCookie);

    expect(res.statusCode).toBe(201);
  });

  it('text/plain 跳过魔数校验，空文件也通过', async () => {
    const res = await uploadBuffer(
      'empty.txt',
      'text/plain',
      Buffer.alloc(0),
      ownerCookie,
    );

    expect(res.statusCode).toBe(201);
  });
});

describe('download authz', () => {
  let attachmentId: number;

  beforeAll(async () => {
    const res = await uploadBuffer(
      'hello.txt',
      'text/plain',
      Buffer.from('hello'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(201);
    attachmentId = res.json<{ id: number }>().id;
  });

  it('未登录下载返回 401', async () => {
    const res = await downloadFile(attachmentId);
    expect(res.statusCode).toBe(401);
    expect(res.json<{ code: string }>().code).toBe('AUTH_UNAUTHENTICATED');
  });

  it('无数据范围用户下载他人任务附件返回 404', async () => {
    const res = await downloadFile(attachmentId, strangerCookie);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('owner 下载成功且不需要 X-Requested-With', async () => {
    const res = await downloadFile(attachmentId, ownerCookie);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe('hello');
  });

  it('路径穿越 stored_name 被拒', async () => {
    const inserted = await db.pool.query<IdRow>(
      `INSERT INTO attachment (
         owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by
       ) VALUES (
         'task', $1, '../evil.txt', 'evil.txt', 'text/plain', 4, 'abc', $2
       )
       RETURNING id`,
      [taskId, owner.id],
    );
    const maliciousId = inserted.rows[0]?.id;
    if (!maliciousId) {
      throw new Error('插入恶意附件失败');
    }

    const res = await downloadFile(maliciousId, ownerCookie);
    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('可见但无写权用户上传返回 403', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('viewer.png', 'image/png', png, viewerCookie);

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('授予任务编辑权限的非 owner 上传返回 201', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('editor.png', 'image/png', png, editorCookie);

    expect(res.statusCode).toBe(201);
  });

  it('上传缺少 X-Requested-With 返回 422', async () => {
    const res = await uploadBuffer(
      'missing.txt',
      'text/plain',
      Buffer.from('x'),
      ownerCookie,
      false,
    );

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});
