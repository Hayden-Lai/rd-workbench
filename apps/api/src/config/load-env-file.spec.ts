import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadEnvFile } from './load-env-file';

describe('load env file', () => {
  let tempDir: string;
  const writtenKeys: string[] = [];

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(tmpdir(), 'rdw-env-'));
  });

  afterEach(() => {
    for (const key of writtenKeys) {
      delete process.env[key];
    }
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('加载存在的 .env 文件并返回路径', () => {
    const envPath = path.join(tempDir, '.env');
    writeFileSync(envPath, 'FX04_TEST_KEY=hello\n', 'utf8');
    writtenKeys.push('FX04_TEST_KEY');

    const loaded = loadEnvFile({ path: envPath });

    expect(loaded).toBe(envPath);
    expect(process.env.FX04_TEST_KEY).toBe('hello');
  });

  it('文件不存在时返回 null 且不报错', () => {
    const missingPath = path.join(tempDir, 'missing.env');

    const loaded = loadEnvFile({ path: missingPath });

    expect(loaded).toBeNull();
  });

  it('已存在的环境变量不被 .env 覆盖', () => {
    const envPath = path.join(tempDir, '.env');
    writeFileSync(envPath, 'FX04_TEST_KEY=from-file\n', 'utf8');
    writtenKeys.push('FX04_TEST_KEY');
    process.env.FX04_TEST_KEY = 'from-process';

    const loaded = loadEnvFile({ path: envPath });

    expect(loaded).toBe(envPath);
    expect(process.env.FX04_TEST_KEY).toBe('from-process');
  });

  it('ENV_FILE 环境变量可指定路径', () => {
    const envPath = path.join(tempDir, 'custom.env');
    writeFileSync(envPath, 'FX04_TEST_KEY=custom\n', 'utf8');
    writtenKeys.push('FX04_TEST_KEY');
    writtenKeys.push('ENV_FILE');
    process.env.ENV_FILE = envPath;

    const loaded = loadEnvFile();

    expect(loaded).toBe(envPath);
    expect(process.env.FX04_TEST_KEY).toBe('custom');
  });
});
