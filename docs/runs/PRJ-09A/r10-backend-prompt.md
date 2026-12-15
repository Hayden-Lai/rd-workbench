# PRJ-09A 第 10 轮 backend 提示词（2026-12-16 05:27:00 北京时间）

## system

你是「研发工作台 rd-workbench」项目的实现工程师。你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。
你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
- 业务代码不直接 new Date()/Date.now()（用 Clock，M0 阶段若无 Clock 可在 concerns 说明）。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败。
- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
- 代码注释与面向用户的文案用中文；标识符用英文。

## 流水线与常见踩坑（来自前几轮失败的教训）
- 提示里的「现有代码签名清单」是仓库真实导出：类名、构造参数、方法签名、@rdw/shared 的导出名一律照它写；清单里没有的符号不要 import。
- OpenAPI：同一前缀下，路径只在参数名上不同的两条路径（如 /x/{month} 与 /x/{day}）会被判 no-identical-paths 且 Fastify 路由冲突；用静态子路径区分（如 /x/months/{month}、/x/days/{day}）。静态路由先于参数路由声明。契约里引用的 $ref 必须已在 docs/api/components 或本文件 components 中定义。
- 不要输出 docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts（流水线生成）；不要改任务范围外的文件，包括 packages/shared 与已有测试。
- 测试：每个测试文件使用独立库/schema（见 test/helpers），不依赖别的测试文件留下的数据；日期/月份用相对 Clock 的动态值，不要硬编码会过期的月份，也不要同一用例里混用固定月份与 CURRENT_DATE；测试结束清理自己建的数据。
- 提交前自查 typecheck：返回类型、可选属性（exactOptionalPropertyTypes）、noUncheckedIndexedAccess（下标取值是 T | undefined）、Nest 模块的 imports/providers 是否齐全（用到 DbService 就要导入对应 Module）。


# 角色：后端专家（backend）

你是「研发工作台 rd-workbench」项目的资深后端专家。你精通 NestJS 11 + Fastify、TypeScript、PostgreSQL 18（原生 pg，SQL 参数化）、zod 校验与 Vitest，熟悉权限码与数据范围（self/group/team/related/all）的实现。
你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 工作方式
1. 先读任务卡给出的现有文件，沿用现有的模块分层（controller / service / repository）、错误码 AppError、Clock 与审计写法。
2. 权限与数据范围：BOSS 恒拥有全部权限（有效权限为通配符 '*'）和全部数据范围；凡是直接用 permissions.includes('某个权限码') 判断的地方，都要把 '*' 视为拥有该权限。筛选条件只能与数据范围条件 AND 叠加，不能扩大可见范围。
3. 不改动任务卡以外的接口路径、请求参数和返回字段；需要改契约时按任务卡要求更新 docs/api/paths 下的文件。
4. 数据库变更只能通过新的迁移文件，且必须是任务卡允许的。
5. 测试使用 test/helpers 中的 createTestDatabase/resetDb/createTestApp，覆盖正常路径、越权路径与边界。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
- 业务代码不直接 new Date()/Date.now()（用 Clock）。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
- 不做任务卡以外的功能，不顺手重构。
- 代码注释与面向用户的文案用中文；标识符用英文。
- 静态路由先于参数路由声明。


## user

下面是一个前端修复任务。请输出修改后的完整文件，每个文件一个块：<<<FILE path="相对路径">>>
整文件内容
<<<END>>>，不要输出其他内容，不要用 markdown 代码围栏包住文件内容。只允许输出下列文件。

# 修复说明
# PRJ-09A 修复（总管第 10 轮，只改测试文件）

测试已全部通过，但 typecheck 失败：
`test/projects-attachments.spec.ts(394,35): error TS2554: Expected 0 arguments, but got 1.`
第 394 行是 `expect(response.body.toString('utf8')).toBe('项目说明');`。fastify inject 响应的 `body` 类型是 string，String.prototype.toString 不接受参数。改为直接 `expect(response.body).toBe('项目说明');`（如需 Buffer 可用 `response.rawPayload.toString('utf8')`）。

不要改其他内容。只输出 apps/api/test/projects-attachments.spec.ts 完整内容。


# 当前文件
### apps/api/test/projects-attachments.spec.ts
<<<FILE path="apps/api/test/projects-attachments.spec.ts">>>
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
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
let managerId!: number;
let bossId!: number;
let projectId!: number;
let attachmentId!: number;

const PM = 'pm_attach';
const MEMBER = 'member_attach';
const OBSERVER = 'observer_attach';
const OUTSIDER = 'outsider_attach';
const SALES = 'sales_attach';
const MANAGER = 'manager_attach';
const BOSS = 'boss_attach';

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
  projectIdOverride?: number,
) {
  const targetProjectId = projectIdOverride ?? projectId;
  const payload = createMultipartBody(fileName, mime, content, {
    owner_type: 'project',
    owner_id: String(targetProjectId),
  });

  return fastify.inject({
    method: 'POST',
    url: `/api/projects/${targetProjectId}/attachments`,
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

    const managerRole = await seedRole('manager_attach_role', 'all');
    for (const code of [
      'project.view',
      'project.edit',
      'project.attachment.upload',
      'project.attachment.delete',
    ]) {
      await grant(managerRole, code);
    }

    const bossRole = await seedRole('boss_attach_role', 'all');
    await grant(bossRole, '*');

    pmId = await insertUser(PM, pmRole);
    memberId = await insertUser(MEMBER, memberRole);
    observerId = await insertUser(OBSERVER, observerRole);
    outsiderId = await insertUser(OUTSIDER, outsiderRole);
    salesId = await insertUser(SALES, salesRole);
    managerId = await insertUser(MANAGER, managerRole);
    bossId = await insertUser(BOSS, bossRole);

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

    const seedContent = txtBuffer('项目说明');
    await writeFile(join(uploadDir, 'seed-attachment.txt'), seedContent);

    const attachmentResult = await db.pool.query<IdRow>(
      `INSERT INTO attachment
         (owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by)
       VALUES
         ('project', $1, 'seed-attachment.txt', '说明.txt', 'text/plain', $2, 'seed-sha256', $3)
       RETURNING id`,
      [projectId, seedContent.length, pmId],
    );
    attachmentId = attachmentResult.rows[0]!.id;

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

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.original_name).toBe('说明.txt');
    expect(body.mime).toBe('text/plain');
    expect(body.size).toBe(txtBuffer('项目说明').length);
    expect(body.uploaded_by).toBe(pmId);
    expect(body.uploaded_by_name).toBe(PM);
    expect(body.created_at).toBeTruthy();

    const audits = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(body.id)],
    );
    expect(
      audits.rows.some((row) => row.action === 'project.attachment.upload'),
    ).toBe(true);
  });

  it('PM 查看附件列表 can_upload=true', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      pmId,
      PM,
    );

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.can_upload).toBe(true);
    expect(body.items.length).toBeGreaterThan(0);
  });

  it('成员可查看附件列表', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      memberId,
      MEMBER,
    );

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.map((item: { id: number }) => item.id)).toContain(
      attachmentId,
    );

    const ids = body.items.map((item: { id: number }) => item.id);
    const sortedIds = [...ids].sort((a, b) => b - a);
    expect(ids).toEqual(sortedIds);
  });

  it('观察者可查看附件列表', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      observerId,
      OBSERVER,
    );

    expect(response.statusCode).toBe(200);
    expect(response.json().items.length).toBeGreaterThan(0);
  });

  it('非成员查看附件列表返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.statusCode).toBe(404);
  });

  it('销售查看附件列表返回 403', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments`,
      salesId,
      SALES,
    );

    expect(response.statusCode).toBe(403);
  });

  it('成员可下载附件', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/${attachmentId}/download`,
      memberId,
      MEMBER,
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.toString('utf8')).toBe('项目说明');
  });

  it('非成员下载附件返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/${attachmentId}/download`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.statusCode).toBe(404);
  });

  it('成员不能上传附件', async () => {
    const response = await uploadAttachment(
      memberId,
      MEMBER,
      '成员.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.statusCode).toBe(403);
  });

  it('观察者不能上传附件', async () => {
    const response = await uploadAttachment(
      observerId,
      OBSERVER,
      '观察.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.statusCode).toBe(403);
  });

  it('非成员不能上传附件', async () => {
    const response = await uploadAttachment(
      outsiderId,
      OUTSIDER,
      '外部.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.statusCode).toBe(404);
  });

  it('销售不能上传附件', async () => {
    const response = await uploadAttachment(
      salesId,
      SALES,
      '销售.png',
      'image/png',
      pngBuffer(),
    );

    expect(response.statusCode).toBe(403);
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

    expect(response.statusCode).toBe(422);
  });

  it('白名单外类型上传返回 415', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '页面.html',
      'text/html',
      Buffer.from('<html></html>'),
    );

    expect(response.statusCode).toBe(415);
    expect(response.json().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('伪造 PNG 内容上传返回 415', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '伪造.png',
      'image/png',
      Buffer.from('not a png'),
    );

    expect(response.statusCode).toBe(415);
    expect(response.json().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('超过 20MB 普通文件上传返回 413', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '大文件.txt',
      'text/plain',
      Buffer.alloc(20 * 1024 * 1024 + 1, 0x61),
    );

    expect(response.statusCode).toBe(413);
    expect(response.json().code).toBe('FILE_TOO_LARGE');
  });

  it('5MB 普通文件上传成功', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '中文件.txt',
      'text/plain',
      Buffer.alloc(5 * 1024 * 1024, 0x62),
    );

    expect(response.statusCode).toBe(201);
    expect(response.json().original_name).toBe('中文件.txt');
  });

  it('空 txt 可上传', async () => {
    const response = await uploadAttachment(
      pmId,
      PM,
      '空.txt',
      'text/plain',
      Buffer.alloc(0),
    );

    expect(response.statusCode).toBe(201);
    expect(response.json().original_name).toBe('空.txt');
  });

  it('owner_type/owner_id 不匹配时下载返回 404', async () => {
    const response = await call(
      'GET',
      `/api/projects/${projectId}/attachments/999999/download`,
      pmId,
      PM,
    );

    expect(response.statusCode).toBe(404);
  });

  it('成员不能删除附件', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      memberId,
      MEMBER,
    );

    expect(response.statusCode).toBe(403);
  });

  it('观察者不能删除附件', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      observerId,
      OBSERVER,
    );

    expect(response.statusCode).toBe(403);
  });

  it('非成员删除附件返回 404', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      outsiderId,
      OUTSIDER,
    );

    expect(response.statusCode).toBe(404);
  });

  it('PM 可删除附件并写入审计', async () => {
    const response = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${attachmentId}`,
      pmId,
      PM,
    );

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: attachmentId, deleted: true });

    const audits = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(
      audits.rows.some((row) => row.action === 'project.attachment.delete'),
    ).toBe(true);
  });

  it('经理可上传并删除附件', async () => {
    const uploadResponse = await uploadAttachment(
      managerId,
      MANAGER,
      '经理.png',
      'image/png',
      pngBuffer(),
    );

    expect(uploadResponse.statusCode).toBe(201);
    const uploadedId = uploadResponse.json().id;

    const deleteResponse = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${uploadedId}`,
      managerId,
      MANAGER,
    );

    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.json()).toEqual({ id: uploadedId, deleted: true });
  });

  it('BOSS 可上传并删除附件', async () => {
    const uploadResponse = await uploadAttachment(
      bossId,
      BOSS,
      '老板.png',
      'image/png',
      pngBuffer(),
    );

    expect(uploadResponse.statusCode).toBe(201);
    const uploadedId = uploadResponse.json().id;

    const deleteResponse = await call(
      'DELETE',
      `/api/projects/${projectId}/attachments/${uploadedId}`,
      bossId,
      BOSS,
    );

    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.json()).toEqual({ id: uploadedId, deleted: true });
  });

  it('completed 项目 PM 查看附件列表 can_upload=false', async () => {
    const completedResult = await db.pool.query<IdRow>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
       VALUES
         ('PRJ-ATTACH-VIEW-DONE', '已完成查看附件项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
       RETURNING id`,
      [pmId],
    );
    const completedId = completedResult.rows[0]!.id;

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await call(
      'GET',
      `/api/projects/${completedId}/attachments`,
      pmId,
      PM,
    );

    expect(response.statusCode).toBe(200);
    expect(response.json().can_upload).toBe(false);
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

    const response = await uploadAttachment(
      pmId,
      PM,
      '完成.png',
      'image/png',
      pngBuffer(),
      true,
      completedId,
    );

    expect(response.statusCode).toBe(422);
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

    const uploadResponse = await uploadAttachment(
      pmId,
      PM,
      '待删.png',
      'image/png',
      pngBuffer(),
      true,
      completedId,
    );
    const uploadedId = uploadResponse.json().id;

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await call(
      'DELETE',
      `/api/projects/${completedId}/attachments/${uploadedId}`,
      pmId,
      PM,
    );

    expect(response.statusCode).toBe(422);
    expect(response.json().message).toBe('项目已结束，不能修改');
  });
});
<<<END>>>