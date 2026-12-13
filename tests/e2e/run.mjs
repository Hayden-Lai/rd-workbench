#!/usr/bin/env node
// E2E 运行器：启动后端/前端、等待健康检查、执行 tests/e2e/specs 下的用例。
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchBrowser, findChrome } from './helpers/browser.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const headed = process.argv.includes('--headed');
const grepIndex = process.argv.findIndex(
  (arg) => arg === '-g' || arg === '--grep',
);
const grep = grepIndex >= 0 ? process.argv[grepIndex + 1] : '';

const children = [];
let browser;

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

async function waitFor(url, predicate, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (predicate(response)) return;
    } catch {
      // 服务尚未就绪。
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`等待超时：${url}`);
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
  if (!process.env.TEST_DATABASE_URL && !process.env.DATABASE_URL) {
    throw new Error(
      'E2E 需要 TEST_DATABASE_URL 或 DATABASE_URL；请先准备独立测试库（rdw_e2e）。',
    );
  }
  const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

  start('pnpm', ['--filter', '@rdw/api', 'migrate'], { DATABASE_URL: databaseUrl });
  start('pnpm', ['--filter', '@rdw/api', 'start:dev'], {
    PORT: '3000',
    DATABASE_URL: databaseUrl,
    UPLOAD_DIR: join(ROOT, '.data', 'e2e-uploads'),
    NODE_ENV: 'development',
  });
  start('pnpm', ['--filter', '@rdw/web', 'dev', '--port', '5173'], {
    VITE_API_PROXY_TARGET: 'http://127.0.0.1:3000',
  });

  await waitFor('http://127.0.0.1:3000/api/health', (response) => response.ok);
  await waitFor('http://127.0.0.1:5173', (response) => response.ok);

  browser = await launchBrowser({ headed });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5173/login');

  const tests = await loadSpecs();
  let failed = 0;
  for (const test of tests) {
    try {
      await test.fn({ page, baseUrl: 'http://127.0.0.1:5173' });
      console.log(`✓ ${test.name}`);
    } catch (error) {
      failed += 1;
      console.error(`✗ ${test.name}: ${error instanceof Error ? error.message : error}`);
      await page
        .screenshot({ path: join(HERE, 'artifacts', `${test.name.replace(/\s+/g, '-')}.png`) })
        .catch(() => undefined);
    }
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
      if (!child.killed) child.kill();
    }
  });
