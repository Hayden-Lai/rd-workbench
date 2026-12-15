# PRJ-09A 第 6 轮 backend 提示词（2026-12-16 05:21:24 北京时间）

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
# PRJ-09A 修复（总管第 6 轮，只改测试文件）

测试文件仍然用不存在的辅助函数（createUser、login、resetDb 从 test-database 导入等）。本仓库测试**没有**这些辅助函数。请完全照下面 projects-members.spec.ts 的真实写法：createTestDatabase() 返回 db，db.pool.query 查询，db.url 传给 createTestApp({ databaseUrl })；用户、角色、权限用 SQL 插入（seedRole/grant/insertUser）；登录 cookie 用 fastify.jwt.sign 生成；请求用 fastify.inject。multipart 上传请求的构造照 files.spec.ts 的 createMultipartBody。项目和成员用 SQL 插入 project / project_member。保持规格 §7 的用例覆盖，不要 skip/only。只输出 apps/api/test/projects-attachments.spec.ts 完整内容。

## apps/api/test/helpers/test-db.ts（节选）
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../../scripts/migrate';
import { registerTypeParsers } from '../../src/db/type-parsers';
import { startTestPgServer, type TestPgServer } from './pg-server';

/** 测试数据库句柄：连接串、连接池和清理方法。 */
export interface TestDatabase {
  url: string;
  pool: pg.Pool;
  drop: () => Promise<void>;
}

/** 表示测试数据库环境不可用；遇到该错误时 fixture 才跳过，迁移失败等真实错误不会被吞掉。 */
export class TestDatabaseUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TestDatabaseUnavailableError';
  }
## apps/api/test/projects-members.spec.ts（开头到 beforeAll 结束）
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

let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let eEId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'pm2_boss';
const MANAGER = 'pm2_manager';
const GROUP_LEADER = 'pm2_group_leader';
const EA = 'pm2_ea';
const EB = 'pm2_eb';
const EC = 'pm2_ec';
const ED = 'pm2_ed';
const EE = 'pm2_ee';
const SALES = 'pm2_sales';
const OTHER_PM = 'pm2_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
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

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
  startDate: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-M-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      startDate,
      progress,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, group1Id);
  eAId = await insertUser(EA, engineerRole, group1Id);
  eBId = await insertUser(EB, engineerRole, group1Id);
  eCId = await insertUser(EC, engineerRole, group2Id);
  eDId = await insertUser(ED, engineerRole, group2Id);
  eEId = await insertUser(EE, engineerRole, group2Id);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole, group2Id);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-101', '项目成员管理测试P1', 'P1', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
## apps/api/test/files.spec.ts（multipart 构造与环境）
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
## 项目表结构
-- 迁移 0021：项目、成员、状态日志、任务所属项目外键与前置任务字段。
-- 项目为 P1 页面预留能力，本轮先落表；任务由此可关联项目并声明前置任务。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);

update task set project_id = null where project_id is not null;

alter table task add constraint task_project_fk foreign key (project_id) references project(id) on delete restrict;

alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);

create index task_project_idx on task (project_id);
create index task_predecessor_idx on task (predecessor_task_id);


# 当前文件
### apps/api/test/projects-attachments.spec.ts
<<<FILE path="apps/api/test/projects-attachments.spec.ts">>>
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';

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
  let db: TestDatabase;
  let uploadDir: string;
  let pmCookie: string;
  let memberCookie: string;
  let observerCookie: string;
  let outsiderCookie: string;
  let salesCookie: string;
  let projectId: number;
  let attachmentId: number;

  beforeAll(async () => {
    const originalUploadDir = process.env.UPLOAD_DIR;
    db = await createTestDatabase();
    await resetDb(db);
    uploadDir = await mkdtemp(join(tmpdir(), 'rdw-uploads-'));
    process.env.UPLOAD_DIR = uploadDir;

    app = await createTestApp({
      database: db,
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

    const audits = await db.pool.query<{ action: string }>(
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

    const audits = await db.pool.query<{ action: string }>(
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

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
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

    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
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