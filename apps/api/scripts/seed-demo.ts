import 'reflect-metadata';

import pg from 'pg';

import { clock } from '../src/common/clock/clock';
import { loadConfig } from '../src/config/env';
import { loadEnvFile } from '../src/config/load-env-file';
import { DbService } from '../src/db/db.service';
import { registerTypeParsers } from '../src/db/type-parsers';
import { AuditService } from '../src/modules/audit/audit.service';
import { InitRepository } from '../src/modules/init/init.repository';
import { InitService } from '../src/modules/init/init.service';

async function main(): Promise<void> {
  loadEnvFile();

  if (process.env.NODE_ENV === 'production') {
    throw new Error('演示数据仅开发环境可用');
  }

  const config = loadConfig(process.env);

  registerTypeParsers();
  const pool = new pg.Pool({ connectionString: config.DATABASE_URL });
  try {
    const db = new DbService(pool);
    const initRepository = new InitRepository(db);
    const auditService = new AuditService(db);
    const initService = new InitService(db, initRepository, auditService, clock);

    await initService.seedDemo();
    console.log('演示数据写入完成');
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
