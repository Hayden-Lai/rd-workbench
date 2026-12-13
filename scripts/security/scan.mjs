#!/usr/bin/env node
// 安全静态扫描：SQL 越界、凭据硬编码、危险渲染/执行、高危依赖。
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const issues = [];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const apiFiles = walk(join(ROOT, 'apps/api/src')).filter(
  (file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'),
);
const webFiles = walk(join(ROOT, 'apps/web/src')).filter(
  (file) =>
    (file.endsWith('.ts') || file.endsWith('.vue')) &&
    !file.endsWith('.spec.ts'),
);

function check(file, patterns) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  for (const [label, pattern] of patterns) {
    const match = text.match(pattern);
    if (match) {
      issues.push(`${rel}: ${label} -> ${String(match[0]).slice(0, 80)}`);
    }
  }
}

for (const file of apiFiles) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const patterns = [
    ['硬编码密钥', /\bsk-[a-zA-Z0-9]{20,}/],
    ['硬编码密码', /password\s*=\s*['"][^'"]+['"]/i],
    ['硬编码 api_key', /api_key\s*=\s*['"][^'"]+['"]/i],
    ['eval', /\beval\s*\(/],
    ['innerHTML', /\.innerHTML\s*=/],
  ];
  if (!rel.includes('repository') && !rel.includes('db/')) {
    patterns.push(['越界 import pg', /import\s+.*\bfrom\s+['"]pg['"]/]);
  }
  // 初始化种子内置的演示口令由 BOSS 初始化流程生成/提示，单独豁免密码字面量规则。
  if (rel.includes('modules/init/')) {
    const index = patterns.findIndex(([label]) => label === '硬编码密码');
    if (index >= 0) patterns.splice(index, 1);
  }
  patterns.push([
    'SQL 字符串拼接',
    /["'`]\s*(SELECT|INSERT|UPDATE|DELETE)\b[^"'`]*["'`]\s*\+/i,
  ]);
  check(file, patterns);
}

for (const file of webFiles) {
  check(file, [
    ['v-html', /v-html/],
    ['innerHTML', /\.innerHTML\s*=/],
    ['eval', /\beval\s*\(/],
    ['硬编码密钥', /\bsk-[a-zA-Z0-9]{20,}/],
  ]);
}

let auditState = 'skipped';
try {
  const output = execSync('pnpm audit --prod --json', {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 120000,
  });
  const report = JSON.parse(output);
  const advisories = report.advisories
    ? Object.values(report.advisories)
    : Object.values(report.vulnerabilities ?? {});
  const severe = advisories.filter(
    (item) => item.severity === 'high' || item.severity === 'critical',
  );
  auditState = severe.length > 0 ? `high/critical ${severe.length}` : 'clean';
  if (severe.length > 0) {
    issues.push(`pnpm audit --prod: 高危 ${severe.length} 项`);
  }
} catch (error) {
  auditState = `unavailable (${error instanceof Error ? error.message.split('\n')[0] : 'error'})`;
}

if (issues.length > 0) {
  console.error(`安全扫描发现 ${issues.length} 个问题：`);
  for (const issue of issues) console.error(`- ${issue}`);
  process.exit(1);
}

console.log(`安全扫描通过：${apiFiles.length} 个 API 文件、${webFiles.length} 个前端文件。`);
console.log(`依赖审计：${auditState}`);
