import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(scriptDir, '..');
const tscBin = path.join(
  apiRoot,
  'node_modules',
  'typescript',
  'bin',
  'tsc',
);
const distMain = path.join(apiRoot, 'dist', 'src', 'main.js');

/** 启动一个子进程并返回其句柄。 */
function start(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: apiRoot,
    stdio: 'inherit',
    ...options,
  });
  child.on('error', (error) => {
    console.error(`启动 ${command} 失败`, error);
    process.exit(1);
  });
  return child;
}

const tsc = start(process.execPath, [
  tscBin,
  '-p',
  'tsconfig.build.json',
  '--watch',
  '--preserveWatchOutput',
]);

let apiProcess = null;
let apiStarted = false;

/** 等待 dist/src/main.js 首次生成后启动 API。 */
async function waitForDist() {
  const { existsSync } = await import('node:fs');
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (existsSync(distMain)) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

async function startApiWhenReady() {
  const ready = await waitForDist();
  if (!ready) {
    console.error('等待 tsc 首次编译超时（120 秒）');
    shutdown(1);
    return;
  }
  if (apiStarted) {
    return;
  }
  apiStarted = true;
  apiProcess = start(process.execPath, [
    '--watch-path=dist',
    distMain,
  ]);
}

function shutdown(code = 0) {
  for (const child of [apiProcess, tsc]) {
    if (child && !child.killed) {
      child.kill('SIGTERM');
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

startApiWhenReady();
