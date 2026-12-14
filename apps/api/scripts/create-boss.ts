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

function parseArgs(argv: string[]): {
  username: string;
  password: string;
  displayName: string;
} {
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--username' || arg === '--password' || arg === '--display-name') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error(`缺少参数值：${arg}`);
      }
      values.set(arg, value);
      index += 1;
    }
  }

  const username = values.get('--username');
  const password = values.get('--password');
  const displayName = values.get('--display-name');
  if (!username || !password || !displayName) {
    throw new Error('缺少参数：--username、--password、--display-name 均为必填');
  }

  return { username, password, displayName };
}

async function main(): Promise<void> {
  loadEnvFile();
  const config = loadConfig(process.env);
  const args = parseArgs(process.argv.slice(2));

  registerTypeParsers();
  const pool = new pg.Pool({ connectionString: config.DATABASE_URL });
  try {
    const db = new DbService(pool);
    const initRepository = new InitRepository(db);
    const auditService = new AuditService(db);
    const initService = new InitService(db, initRepository, auditService, clock);

    const user = await initService.createBoss(
      args.username,
      args.password,
      args.displayName,
    );
    console.log(JSON.stringify(user));
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
