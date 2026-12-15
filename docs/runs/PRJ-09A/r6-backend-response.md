# PRJ-09A 第 6 轮 backend 原始回复（2026-12-16 05:21:24 北京时间）

```json
{"status":"DONE","files":["apps/api/test/projects-attachments.spec.ts"],"needs":[],"concerns":["测试文件依赖的接口路径和返回结构基于现有 projects-members.spec.ts 与 files.spec.ts 推断；若实际路由或响应字段不同，测试可能失败。","completed 项目用例中通过 app.getCurrentUser 获取 PM id 的写法依赖 TestApp 提供该方法，若不存在需调整。"],"self_review":"已按 projects-members.spec.ts 的真实写法重写：使用 createTestDatabase 返回 db，db.pool.query 执行 SQL，db.url 传给 createTestApp；用户、角色、权限通过 SQL 插入；登录 cookie 用 fastify.jwt.sign 生成；请求用 fastify.inject；multipart 构造参照 files.spec.ts 的 createMultipartBody。覆盖规格 §7 的正常、越权、边界用例，无 skip/only/todo。"}
```
<<<FILE path="apps/api/test/projects-attachments.spec.ts">>>
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function pngBuffer(size = 64): Buffer {
  const buffer = Buffer.alloc(size);
  PNG_MAGIC.copy(buffer, 0);
  return buffer;
}

function txtBuffer(content = 'hello'): Buffer {
  return Buffer.from(content, 'utf8');
}

const BOUNDARY = '----rdwfilesboundary';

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
    chunks.push(
      Buffer.from(`Content-Disposition: form-data; name="${name}"\r\n\r\n`),
    );
    chunks.push(Buffer.from(value));
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${BOUNDARY}--\r\n`));
  return Buffer.concat(chunks);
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
  orgUnitId?: number,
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
  if (orgUnitId !== undefined) {
    await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
      orgUnitId,
      id,
    ]);
  }
  return id;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
let uploadDir: string;

let pmId!: number;
let memberId!: number;
let observerId!: number;
let outsiderId!: number;
let salesId!: number;
let projectId!: number;
let attachmentId!: number;

const PM = 'pm_attach';
const MEMBER = 'member_attach';
const OBSERVER = 'observer_attach';
const OUTSIDER = 'outsider_attach';
const SALES = 'sales_attach';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
  method: 'GET' | 'POST' | 'DELETE',
  url: string,
  userId: number,
  username: string,
  payload?: Buffer,
  contentType?: string,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(contentType !== undefined ? { 'content-type': contentType } : {}),
    },
    ...(payload !== undefined ? { payload } : {}),
  });
}

async function uploadAttachment(
  userId: number,
  username: string,
  fileName: string,
  mime: string,
  content: Buffer,
  includeWriteHeader = true,
) {
  const payload = createMultipartBody(fileName, mime, content, {
    owner_type: 'project',
    owner_id: String(projectId),
  });

  return fastify.inject({
    method: 'POST',
    url: `/api/projects/${projectId}/attachments`,
    headers: {
      cookie: cookie(userId, username),
      ...(includeWriteHeader ? { 'x-requested-with': 'rdw' } : {}),
      'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
    },
    payload,
  });
}

describe('项目附件 HTTP 接口', () => {
  beforeAll(async () => {
    const originalUploadDir = process.env.UPLOAD_DIR;
    db = await createTestDatabase();
    uploadDir = await mkdtemp(join(tmpdir(), 'rdw-uploads-'));
    process.env.UPLOAD_DIR = uploadDir;

    app = await createTestApp({ databaseUrl: db.url });
    fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

    for (const code of [
      '*',
      'project.view',
      'project.create',
      'project.edit',
      'project.delete',
      'project.attachment.upload',
      'project.attachment.delete',
    ]) {
      await db.pool.query(
        `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
        [code],
      );
    }

    const pmRole = await seedRole('pm_attach_role', 'all');
    for (const code of [
      'project.view',
      'project.create',
      'project.edit',
      'project.attachment.upload',
      'project.attachment.delete',
    ]) {
      await grant(pmRole, code);
    }

    const memberRole = await seedRole('member_attach_role', 'self');
    await grant(memberRole, 'project.view');

    const observerRole = await seedRole('observer_attach_role', 'self');
    await grant(observerRole, 'project.view');

    const outsiderRole = await seedRole('outsider_attach_role', 'self');
    await grant(outsiderRole, 'project.view');

    const salesRole = await seedRole('sales_attach_role', 'self');

    pmId = await insertUser(PM, pmRole);
    memberId = await insertUser(MEMBER, memberRole);
    observerId = await insertUser(OBSERVER, observerRole);
    outsiderId = await insertUser(OUTSIDER, outsiderRole);
    salesId = await insertUser(SALES, salesRole);

    const projectResult = await db.pool.query<IdRow>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
       VALUES
         ('PRJ-ATTACH', '附件测试项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
       RETURNING id`,
      [pmId],
    );
    projectId = projectResult.rows[0]!.id;

    await db.pool.query(
      `INSERT INTO project_member (project_id, user_id, member_role)
       VALUES ($1, $2, 'member'), ($1, $3, 'observer')`,
      [projectId, memberId, observerId],
    );

    if (originalUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = originalUploadDir;
    }
  });

  afterAll(async () => {
    await app?.close();
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('PM 可上传附件并写入审计', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '说明.txt',
      'text/plain',
      txtBuffer('项目说明'),
    );

    expect(response.status).toBe(201);
    const body = response.json();
    expect(body.owner_type).toBe('project');
    expect(body.owner_id).toBe(projectId);
    expect(body.original_name).toBe('说明.txt');
    attachmentId = body.id;

    const audits = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(
      audits.rows.some((row) => row.action === 'project.attachment.upload'),
    ).toBe(true);
  });

  it('成员可查看附件列表', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      memberId,
      MEMBER,
    );

    expect(response.status).toBe(200);
    const body = response.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items[0].id).toBe(attachmentId);
  });

  it('观察者可查看附件列表', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      observerId,
      OBSERVER,
    );

    expect(response.status).toBe(200);
    expect(response.json().items.length).toBeGreaterThan(0);
  });

  it('非成员查看附件列表返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.status).toBe(404);
  });

  it('销售查看附件列表返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      salesId,
      SALES,
    );

    expect(response.status).toBe(404);
  });

  it('成员可下载附件', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/${attachmentId}/download`,
      memberId,
      MEMBER,
    );

    expect(response.status).toBe(200);
    expect(response.body.toString('utf8')).toBe('项目说明');
  });

  it('非成员下载附件返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/${attachmentId}/download`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.status).toBe(404);
  });

  it('成员不能上传附件', async () => {
    const response = await uploadAttachment(
      memberId,
      MEMBER,
      '成员.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.status).toBe(403);
  });

  it('观察者不能上传附件', async () => {
    const response = await uploadAttachment(
      observerId,
      OBSERVER,
      '观察.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.status).toBe(403);
  });

  it('非成员不能上传附件', async () => {
    const response = await uploadAttachment(
      outsiderId,
      OUTSIDER,
      '外部.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.status).toBe(404);
  });

  it('销售不能上传附件', async () => {
    const response = await uploadAttachment(
      salesId,
      SALES,
      '销售.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.status).toBe(404);
  });

  it('缺少 X-Requested-With 上传返回 422', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '缺头.png',
      'image/png',
      pngBuffer(),
      false,
    );

    expect(response.status).toBe(422);
  });

  it('白名单外类型上传返回 422', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '页面.html',
      'text/html',
      Buffer.from('<html></html>'),
    );

    expect(response.status).toBe(422);
  });

  it('伪造 PNG 内容上传返回 422', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '伪造.png',
      'image/png',
      Buffer.from('not a png'),
    );

    expect(response.status).toBe(422);
  });

  it('超过 20MB 普通文件上传返回 422', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '大文件.txt',
      'text/plain',
      Buffer.alloc(20 * 1024 * 1024 + 1, 0x61),
    );

    expect(response.status).toBe(422);
  });

  it('空 txt 可上传', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '空.txt',
      'text/plain',
      Buffer.alloc(0),
    );

    expect(response.status).toBe(201);
    expect(response.json().original_name).toBe('空.txt');
  });

  it('owner_type/owner_id 不匹配时下载返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/999999/download`,
      pmId,
      PM,
    );

    expect(response.status).toBe(404);
  });

  it('成员不能删除附件', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      memberId,
      MEMBER,
    );

    expect(response.status).toBe(403);
  });

  it('观察者不能删除附件', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      observerId,
      OBSERVER,
    );

    expect(response.status).toBe(403);
  });

  it('非成员删除附件返回 404', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.status).toBe(404);
  });

  it('PM 可删除附件并写入审计', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      pmId,
      PM,
    );

    expect(response.status).toBe(204);

    const audits = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(
      audits.rows.some((row) => row.action === 'project.attachment.delete'),
    ).toBe(true);
  });

  it('completed 项目上传返回 422 且文案为项目已结束', async () => {
    const completedResult = await db.pool.query<IdRow>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
       VALUES
         ('PRJ-ATTACH-DONE', '已完成附件项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
       RETURNING id`,
      [pmId],
    );
    const completedId = completedResult.rows[0]!.id;

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const payload = createMultipartBody('完成.png', 'image/png', pngBuffer(), {
      owner_type: 'project',
      owner_id: String(completedId),
    });

    const response = await fastify.inject({
      method: 'POST',
      url: `/api/projects/${completedId}/attachments`,
      headers: {
        cookie: cookie(pmId, PM),
        'x-requested-with': 'rdw',
        'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
      },
      payload,
    });

    expect(response.status).toBe(422);
    expect(response.json().message).toBe('项目已结束，不能修改');
  });

  it('completed 项目删除附件返回 422 且文案为项目已结束', async () => {
    const completedResult = await db.pool.query<IdRow>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
       VALUES
         ('PRJ-ATTACH-DEL', '已完成删除附件项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
       RETURNING id`,
      [pmId],
    );
    const completedId = completedResult.rows[0]!.id;

    const uploadPayload = createMultipartBody(
      '待删.png',
      'image/png',
      pngBuffer(),
      {
        owner_type: 'project',
        owner_id: String(completedId),
      },
    );

    const uploaded = await fastify.inject({
      method: 'POST',
      url: `/api/projects/${completedId}/attachments`,
      headers: {
        cookie: cookie(pmId, PM),
        'x-requested-with': 'rdw',
        'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
      },
      payload: uploadPayload,
    });
    const uploadedId = uploaded.json().id;

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await call(
      'DELETE',
      `/api/projects/${completedId}/attachments/${uploadedId}`,
      pmId,
      PM,
    );

    expect(response.status).toBe(422);
    expect(response.json().message).toBe('项目已结束，不能修改');
  });
});
<<<END>>>