#!/usr/bin/env node
// E2E 运行器：自动拉起临时 PG、迁移/种子、创建账号、启动前后端并执行用例。
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchBrowser, findChrome, newPage } from './helpers/browser.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const requireFromApi = createRequire(join(ROOT, 'apps/api/package.json'));
const embeddedModule = requireFromApi('embedded-postgres');
const EmbeddedPostgres = embeddedModule.default ?? embeddedModule;
const pgModule = requireFromApi('pg');
const PgClient = pgModule.Client ?? pgModule.default?.Client;
const headed = process.argv.includes('--headed');
const grepIndex = process.argv.findIndex(
  (arg) => arg === '-g' || arg === '--grep',
);
const grep = grepIndex >= 0 ? process.argv[grepIndex + 1] : '';

const children = [];
let browser;
let pg;
let pgDir;

function start(command, args, env) {
  const child = spawn(command, args, {
    cwd: ROOT,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  children.push(child);
  return child;
}

function waitExit(child, label) {
  return new Promise((resolve, reject) => {
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${label} 失败，退出码 ${code}`));
    });
    child.on('error', reject);
  });
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        server.close(() => resolve(address.port));
      } else {
        server.close(() => reject(new Error('无法获取空闲端口')));
      }
    });
  });
}

async function waitFor(url, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // 服务尚未就绪。
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`等待超时：${url}`);
}

async function ensureAccounts(apiBase, password) {
  console.log('准备 E2E 账号：登录 BOSS');
  const login = await fetch(`${apiBase}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-requested-with': 'rdw' },
    body: JSON.stringify({ username: 'boss', password }),
  });
  if (!login.ok) throw new Error(`BOSS 登录失败：${login.status}`);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0];

  console.log('BOSS 登录成功，读取角色');
  const rolesResponse = await fetch(`${apiBase}/api/roles?pageSize=100`, {
    headers: { cookie },
  });
  if (!rolesResponse.ok) throw new Error(`读取角色失败：${rolesResponse.status}`);
  const rolesBody = await rolesResponse.json();
  console.log('角色读取完成');
  const roles = rolesBody.items ?? rolesBody;
  const roleIds = {};
  for (const role of roles) roleIds[role.code] = role.id;

  const accounts = { boss: { username: 'boss', password } };
  for (const code of ['engineer', 'group_leader', 'manager', 'sales_ops']) {
    console.log(`创建账号 ${code}`);
    const username = `e2e_${code}`;
    const response = await fetch(`${apiBase}/api/users`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie,
        'x-requested-with': 'rdw',
      },
      body: JSON.stringify({
        username,
        display_name: `E2E ${code}`,
        password,
        primary_role_id: roleIds[code],
      }),
    });
    if (!response.ok && response.status !== 409) {
      throw new Error(`创建 ${code} 失败：${response.status} ${await response.text()}`);
    }
    let id;
    if (response.ok) {
      id = (await response.json()).id;
    }
    accounts[code] = { username, password, id };
  }
  return { accounts, roleIds };
}

async function resetMustChangePassword(databaseUrl) {
  const client = new PgClient({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(
      `UPDATE app_user SET must_change_password = false WHERE username = 'boss' OR username LIKE 'e2e_%'`,
    );
    const permissions = await client.query(
      `SELECT u.username, count(rp.permission_id)::int AS count
         FROM app_user u
         JOIN user_role ur ON ur.user_id = u.id
         LEFT JOIN role_permission rp ON rp.role_id = ur.role_id
        WHERE u.username LIKE 'e2e_%'
        GROUP BY u.username`,
    );
    console.log('账号权限数：', JSON.stringify(permissions.rows));
  } finally {
    await client.end();
  }
}

async function ensureTeam(apiBase, password, managerId, memberIds) {
  const loginResponse = await fetch(`${apiBase}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-requested-with': 'rdw' },
    body: JSON.stringify({ username: 'boss', password }),
  });
  const cookie = (loginResponse.headers.get('set-cookie') ?? '').split(';')[0];
  const created = await fetch(`${apiBase}/api/org-units`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie,
      'x-requested-with': 'rdw',
    },
    body: JSON.stringify({
      type: 'team',
      name: 'E2E Team',
      leader_user_id: managerId,
    }),
  });
  if (!created.ok) {
    throw new Error(`创建团队失败：${created.status} ${await created.text()}`);
  }
  const team = await created.json();
  for (const userId of [managerId, ...memberIds]) {
    const assigned = await fetch(
      `${apiBase}/api/org-units/${team.id}/assign-user`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie,
          'x-requested-with': 'rdw',
        },
        body: JSON.stringify({ user_id: userId }),
      },
    );
    if (!assigned.ok) {
      throw new Error(`加入团队失败：${assigned.status} ${await assigned.text()}`);
    }
  }
}

async function loadPeriodIds(databaseUrl) {
  const client = new PgClient({ connectionString: databaseUrl });
  await client.connect();
  try {
    const ids = {};
    for (const month of ['2026-12', '2027-01']) {
      const result = await client.query(
        `SELECT id FROM period WHERE month = $1 LIMIT 1`,
        [month],
      );
      if (result.rows[0]) {
        ids[month] = result.rows[0].id;
        continue;
      }
      const created = await client.query(
        `INSERT INTO period (month, status) VALUES ($1, 'active') RETURNING id`,
        [month],
      );
      ids[month] = created.rows[0]?.id;
    }
    return ids;
  } finally {
    await client.end();
  }
}

async function loadSpecs() {
  const dir = join(HERE, 'specs');
  const files = readdirSync(dir).filter((name) => name.endsWith('.spec.mjs'));
  const tests = [];
  for (const file of files) {
    const module = await import(pathToFileURL(join(dir, file)).href);
    for (const test of module.tests ?? []) {
      if (!grep || test.name.includes(grep)) tests.push(test);
    }
  }
  return tests;
}

async function main() {
  findChrome();
  pgDir = await mkdtemp(join(process.env.RDW_TEST_PG_BASE_DIR ?? tmpdir(), 'rdw-e2e-pg-'));
  const pgPort = await freePort();
  const pgPassword = randomBytes(16).toString('hex');
  pg = new EmbeddedPostgres({
    databaseDir: pgDir,
    port: pgPort,
    user: 'postgres',
    password: pgPassword,
    persistent: false,
    initdbFlags: ['--locale=C', '--encoding=UTF8'],
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase('rdw_e2e');
  const databaseUrl = `postgres://postgres:${pgPassword}@127.0.0.1:${pgPort}/rdw_e2e`;

  const appSecret = randomBytes(32).toString('hex');
  const jwtSecret = randomBytes(32).toString('hex');
  const bossPassword = `E2e${randomBytes(6).toString('hex')}`;
  const env = {
    DATABASE_URL: databaseUrl,
    APP_SECRET: appSecret,
    JWT_SECRET: jwtSecret,
    NODE_ENV: 'development',
    PORT: '3100',
    UPLOAD_DIR: join(ROOT, '.data', 'e2e-uploads'),
    TZ: 'Asia/Shanghai',
  };

  await waitExit(start('pnpm', ['--filter', '@rdw/api', 'migrate'], env), '迁移');
  await waitExit(start('pnpm', ['--filter', '@rdw/api', 'build'], env), '构建 API');
  await waitExit(
    start('pnpm', ['--filter', '@rdw/api', 'exec', 'tsx', 'scripts/seed-init.ts'], env),
    '初始化种子',
  );
  await waitExit(
    start(
      'pnpm',
      [
        '--filter',
        '@rdw/api',
        'exec',
        'tsx',
        'scripts/create-boss.ts',
        '--username',
        'boss',
        '--password',
        bossPassword,
        '--display-name',
        'BOSS',
      ],
      env,
    ),
    '创建 BOSS',
  );

  start('pnpm', ['--filter', '@rdw/api', 'start'], env);
  start('pnpm', ['--filter', '@rdw/web', 'dev', '--port', '5174', '--strictPort'], {
    VITE_API_PROXY_TARGET: 'http://127.0.0.1:3100',
  });

  await waitFor('http://127.0.0.1:3100/api/health');
  await waitFor('http://127.0.0.1:5174');

  console.log('服务已就绪，创建账号');
  const { accounts, roleIds } = await ensureAccounts('http://127.0.0.1:3100', bossPassword);
  await ensureTeam(
    'http://127.0.0.1:3100',
    bossPassword,
    accounts.manager.id,
    [accounts.engineer.id, accounts.group_leader.id],
  );
  await resetMustChangePassword(databaseUrl);
  const periodIds = await loadPeriodIds(databaseUrl);
  if (!periodIds['2026-12']) throw new Error('测试库缺少 2026-12 期间');
  console.log('账号创建完成');

  browser = await launchBrowser({ headed });
  const { page } = await newPage(browser, 'http://127.0.0.1:5174');
  const context = {
    page,
    baseUrl: 'http://127.0.0.1:5174',
    apiUrl: 'http://127.0.0.1:3100',
    accounts,
    roleIds,
    periodId: periodIds['2026-12'],
    periodIds,
  };

  const tests = await loadSpecs();
  let failed = 0;
  for (const test of tests) {
    try {
      await test.fn(context);
      console.log(`✓ ${test.name}`);
    } catch (error) {
      failed += 1;
      console.error(`✗ ${test.name}: ${error instanceof Error ? error.message : error}`);
      await page
        .screenshot({ path: join(HERE, 'artifacts', `${test.name.replace(/\s+/g, '-')}.png`) })
        .catch(() => undefined);
    }
    await page.context().clearCookies().catch(() => undefined);
    await page.evaluate(() => localStorage.clear()).catch(() => undefined);
  }
  if (tests.length === 0) {
    console.error('没有匹配的 E2E 用例');
    process.exitCode = 1;
  } else if (failed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close().catch(() => undefined);
    for (const child of children) {
      if (!child.killed && child.pid) {
        if (process.platform === 'win32') {
          spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
            stdio: 'ignore',
          });
        } else {
          child.kill('SIGTERM');
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await Promise.race([
      pg?.stop().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    await rm(pgDir, { recursive: true, force: true }).catch(() => undefined);
    process.exit(process.exitCode ?? 0);
  });
