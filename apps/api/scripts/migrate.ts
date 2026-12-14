import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import pg from 'pg';
import type { Pool } from 'pg';

import { loadEnvFile } from '../src/config/load-env-file';

const MIGRATION_FILE_PATTERN = /^\d{4}_[a-z0-9_]+\.sql$/;
const MIGRATION_ADVISORY_LOCK_KEY = 2026121106;

export interface MigrationResult {
  applied: string[];
  skipped: string[];
}

type MigrateLogger = (message: string) => void;

interface MigrationFile {
  name: string;
  checksum: string;
  sql: string;
}

/**
 * 执行 SQL 迁移：
 * - 使用单独连接持有 pg_advisory_lock，避免并发执行迁移。
 * - 创建 schema_migration 表用于记录已执行迁移。
 * - 按文件名排序应用迁移；每个迁移文件在独立事务中执行。
 */
export async function runMigrations(
  pool: Pool,
  dir: string,
  log: MigrateLogger = (message: string): void => {
    console.log(message);
  },
): Promise<MigrationResult> {
  const entries = await readdir(dir, { withFileTypes: true });
  const sortedEntries = entries
    .filter((entry) => entry.isFile() && MIGRATION_FILE_PATTERN.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const files: MigrationFile[] = [];
  for (const entry of sortedEntries) {
    const sql = await readFile(join(dir, entry.name), 'utf8');
    files.push({
      name: entry.name,
      sql,
      checksum: createHash('sha256').update(sql).digest('hex'),
    });
  }

  const lockClient = await pool.connect();
  try {
    await lockClient.query('SELECT pg_advisory_lock($1)', [MIGRATION_ADVISORY_LOCK_KEY]);
    await lockClient.query(
      'CREATE TABLE IF NOT EXISTS schema_migration (version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())',
    );

    const existingResult = await lockClient.query<{ version: string; checksum: string }>(
      'SELECT version, checksum FROM schema_migration',
    );
    const existing = new Map<string, string>();
    for (const row of existingResult.rows) {
      existing.set(row.version, row.checksum);
    }

    for (const file of files) {
      const previousChecksum = existing.get(file.name);
      if (previousChecksum !== undefined && previousChecksum !== file.checksum) {
        throw new Error(`迁移文件校验和不一致：${file.name}`);
      }
    }

    const applied: string[] = [];
    const skipped: string[] = [];

    for (const file of files) {
      if (existing.has(file.name)) {
        skipped.push(file.name);
        continue;
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(file.sql);
        await client.query(
          'INSERT INTO schema_migration(version, checksum) VALUES ($1, $2)',
          [file.name, file.checksum],
        );
        await client.query('COMMIT');
        applied.push(file.name);
        log(`已执行迁移：${file.name}`);
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch {
          // 回滚失败时保留原始错误，避免掩盖迁移失败原因。
        }
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`执行迁移文件失败：${file.name}：${message}`);
      } finally {
        client.release();
      }
    }

    return { applied, skipped };
  } finally {
    try {
      await lockClient.query('SELECT pg_advisory_unlock($1)', [MIGRATION_ADVISORY_LOCK_KEY]);
    } catch {
      // 解锁失败不覆盖迁移结果。
    }
    lockClient.release();
  }
}

/**
 * 直接运行时：读取 DATABASE_URL，并执行 apps/api/migrations 目录下的迁移文件。
 */
export async function main(migrationsDir: string): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('缺少环境变量 DATABASE_URL');
  }

  const pool = new pg.Pool({ connectionString: databaseUrl });
  try {
    const result = await runMigrations(pool, migrationsDir);
    console.log(`迁移完成：新执行 ${result.applied.length} 个，跳过 ${result.skipped.length} 个。`);
  } finally {
    await pool.end();
  }
}

const scriptArg = process.argv[1];
if (scriptArg && basename(scriptArg) === 'migrate.ts') {
  loadEnvFile();
  const migrationsDir = join(dirname(resolve(scriptArg)), '..', 'migrations');
  void main(migrationsDir).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
