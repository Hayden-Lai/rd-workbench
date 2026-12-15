下面是一个前端修复任务。请输出修改后的完整文件，每个文件一个块：<<<FILE path="相对路径">>>
整文件内容
<<<END>>>，不要输出其他内容，不要用 markdown 代码围栏包住文件内容。只允许输出下列文件。

# 修复说明
# PRJ-09A 修复（总管第 5 轮，只改测试文件）

`apps/api/test/projects-attachments.spec.ts` 当前无法加载，typecheck 也失败：

- `Cannot find module './helpers/create-test-app'`：正确路径是 `./helpers/test-app`，导入 `import { createTestApp, type TestApp } from './helpers/test-app';`
- `Cannot find module './helpers/test-database'`：正确路径是 `./helpers/test-db`，导入 `import { createTestDatabase, type TestDatabase } from './helpers/test-db';`
- `./helpers/types` 不存在。
- 第 143、342 行 `audits.rows.some((row) => ...)` 的 row 隐式 any：给 rows 标注类型，例如 `const audits = await db.pool.query<{ action: string }>(...)`。
- 数据库查询用 `db.pool.query`（见 projects-members.spec.ts），不要用 `app.query`。
- UPLOAD_DIR 指向临时目录的写法参考 files.spec.ts（保存并恢复环境变量）。

请对照 `apps/api/test/projects-members.spec.ts` 和 `apps/api/test/files.spec.ts` 的真实写法修正导入、类型和辅助调用。保持规格 §7 要求的用例覆盖，不要用 skip/only。只输出 `apps/api/test/projects-attachments.spec.ts` 的完整内容。


# 当前文件
### apps/api/test/projects-attachments.spec.ts
<<<FILE path="apps/api/test/projects-attachments.spec.ts">>>
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp } from './helpers/create-test-app';
import { createTestDatabase, resetDb } from './helpers/test-database';
import type { TestApp } from './helpers/types';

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

function multipartBody(
  filename: string,
  mime: string,
  buffer: Buffer,
): Buffer {
  const boundary = '----rdw-test-boundary';
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
      `Content-Type: ${mime}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return Buffer.concat([head, buffer, tail]);
}

describe('项目附件 HTTP 接口', () => {
  let app: TestApp;
  let uploadDir: string;
  let pmCookie: string;
  let memberCookie: string;
  let observerCookie: string;
  let outsiderCookie: string;
  let salesCookie: string;
  let projectId: number;
  let attachmentId: number;

  beforeAll(async () => {
    const database = await createTestDatabase();
    await resetDb(database);
    uploadDir = await mkdtemp(join(tmpdir(), 'rdw-uploads-'));

    app = await createTestApp({
      database,
      uploadDir,
    });

    const pm = await app.createUser({
      username: 'pm_attach',
      displayName: 'PM 附件',
      role: 'dev',
      permissions: ['project.view', 'project.edit', 'project.create'],
      scopes: ['all'],
    });
    const member = await app.createUser({
      username: 'member_attach',
      displayName: '成员附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const observer = await app.createUser({
      username: 'observer_attach',
      displayName: '观察者附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const outsider = await app.createUser({
      username: 'outsider_attach',
      displayName: '非成员附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const sales = await app.createUser({
      username: 'sales_attach',
      displayName: '销售附件',
      role: 'sales',
      permissions: [],
      scopes: ['self'],
    });

    pmCookie = await app.login(pm.username);
    memberCookie = await app.login(member.username);
    observerCookie = await app.login(observer.username);
    outsiderCookie = await app.login(outsider.username);
    salesCookie = await app.login(sales.username);

    const created = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '附件测试项目',
        pm_id: pm.id,
        member_ids: [member.id, observer.id],
      },
    });
    projectId = created.body.id;

    await app.post(`/projects/${projectId}/members`, {
      cookie: pmCookie,
      body: {
        user_id: observer.id,
        member_role: 'observer',
      },
    });
  });

  afterAll(async () => {
    await app?.close();
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('PM 可上传附件并写入审计', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('说明.txt', 'text/plain', txtBuffer('项目说明')),
    });

    expect(response.status).toBe(201);
    expect(response.body.owner_type).toBe('project');
    expect(response.body.owner_id).toBe(projectId);
    expect(response.body.original_name).toBe('说明.txt');
    attachmentId = response.body.id;

    const audits = await app.query(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(audits.rows.some((row) => row.action === 'project.attachment.upload')).toBe(true);
  });

  it('成员可查看附件列表', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: memberCookie,
    });

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items[0].id).toBe(attachmentId);
  });

  it('观察者可查看附件列表', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: observerCookie,
    });

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
  });

  it('非成员查看附件列表返回 404', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: outsiderCookie,
    });

    expect(response.status).toBe(404);
  });

  it('销售查看附件列表返回 404', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: salesCookie,
    });

    expect(response.status).toBe(404);
  });

  it('成员可下载附件', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/${attachmentId}/download`,
      { cookie: memberCookie },
    );

    expect(response.status).toBe(200);
    expect(response.body.toString('utf8')).toBe('项目说明');
  });

  it('非成员下载附件返回 404', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/${attachmentId}/download`,
      { cookie: outsiderCookie },
    );

    expect(response.status).toBe(404);
  });

  it('成员不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: memberCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('成员.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(403);
  });

  it('观察者不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: observerCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('观察.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(403);
  });

  it('非成员不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: outsiderCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('外部.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(404);
  });

  it('销售不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: salesCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('销售.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(404);
  });

  it('缺少 X-Requested-With 上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      body: multipartBody('缺头.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(422);
  });

  it('白名单外类型上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('页面.html', 'text/html', Buffer.from('<html></html>')),
    });

    expect(response.status).toBe(422);
  });

  it('伪造 PNG 内容上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('伪造.png', 'image/png', Buffer.from('not a png')),
    });

    expect(response.status).toBe(422);
  });

  it('超过 20MB 普通文件上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody(
        '大文件.txt',
        'text/plain',
        Buffer.alloc(20 * 1024 * 1024 + 1, 0x61),
      ),
    });

    expect(response.status).toBe(422);
  });

  it('空 txt 可上传', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('空.txt', 'text/plain', Buffer.alloc(0)),
    });

    expect(response.status).toBe(201);
    expect(response.body.original_name).toBe('空.txt');
  });

  it('owner_type/owner_id 不匹配时下载返回 404', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/999999/download`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(404);
  });

  it('成员不能删除附件', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: memberCookie },
    );

    expect(response.status).toBe(403);
  });

  it('观察者不能删除附件', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: observerCookie },
    );

    expect(response.status).toBe(403);
  });

  it('非成员删除附件返回 404', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: outsiderCookie },
    );

    expect(response.status).toBe(404);
  });

  it('PM 可删除附件并写入审计', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(204);

    const audits = await app.query(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(audits.rows.some((row) => row.action === 'project.attachment.delete')).toBe(true);
  });

  it('completed 项目上传返回 422 且文案为项目已结束', async () => {
    const completed = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '已完成附件项目',
        pm_id: pmCookie ? (await app.getCurrentUser(pmCookie)).id : 0,
      },
    });
    const completedId = completed.body.id;

    await app.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await app.post(`/projects/${completedId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('完成.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('项目已结束，不能修改');
  });

  it('completed 项目删除附件返回 422 且文案为项目已结束', async () => {
    const completed = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '已完成删除附件项目',
        pm_id: pmCookie ? (await app.getCurrentUser(pmCookie)).id : 0,
      },
    });
    const completedId = completed.body.id;

    const uploaded = await app.post(`/projects/${completedId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('待删.png', 'image/png', pngBuffer()),
    });
    const uploadedId = uploaded.body.id;

    await app.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await app.delete(
      `/projects/${completedId}/attachments/${uploadedId}`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('项目已结束，不能修改');
  });
});
<<<END>>>