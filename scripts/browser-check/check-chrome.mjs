#!/usr/bin/env node
// 检查本机 Chrome 是否可用于 E2E。
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const candidates = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);

const found = candidates.find((path) => existsSync(path));
if (!found) {
  console.error('E2E 测试未运行：未找到本机 Chrome。请设置 CHROME_PATH 指向 chrome 可执行文件。');
  process.exit(1);
}

try {
  const version = execFileSync(found, ['--version'], { encoding: 'utf8' }).trim();
  console.log(`Chrome 可用：${found}（${version}）`);
} catch {
  console.log(`Chrome 路径存在：${found}（版本获取失败，仍可尝试运行）`);
}
