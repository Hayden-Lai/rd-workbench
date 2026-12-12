import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;
const realMigrationsDir = join(process.cwd(), 'migrations');

const SCHEMA_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

function uniqueSchemaName(): string {
  return `sup_${randomBytes(8).toString('hex')}`;
}

function assertSafeSchemaName(schema: string): void {
  if (!SCHEMA_NAME_PATTERN.test(schema)) {
    throw new Error(`非法 schema 名：${schema}`);
  }
}

async function createTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query(`CREATE SCHEMA "${schema}"`);
}

async function dropTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
}

function schemaPool(schema: string): pg.Pool {
  assertSafeSchemaName(schema);
  return new pg.Pool({
    connectionString: databaseUrl,
    options: `-c search_path="${schema}"`,
  });
}

async function insertUser(pool: pg.Pool, username: string): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, status)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [username, `用户${username}`, 'hash-support', 'active'],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

async function insertSupportTicket(
  pool: pg.Pool,
  overrides: {
    ticketNo?: string;
    submitterId?: number;
    priority?: string;
    tier?: string;
    status?: string;
  } = {},
): Promise<number> {
  const submitterId = overrides.submitterId ?? (await insertUser(pool, `submitter_${randomBytes(4).toString('hex')}`));
  const result = await pool.query<{ id: number }>(
    `INSERT INTO support_ticket (ticket_no, customer, issue, submitter_id, priority, tier, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      overrides.ticketNo ?? `ST-${randomBytes(8).toString('hex')}`,
      '测试客户',
      '测试问题',
      submitterId,
      overrides.priority ?? 'P1',
      overrides.tier ?? 'S1',
      overrides.status ?? 'PENDING_EVAL',
    ],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

async function insertContentDemand(
  pool: pg.Pool,
  overrides: {
    demandNo?: string;
    submitterId?: number;
    kind?: string;
    status?: string;
  } = {},
): Promise<number> {
  const submitterId = overrides.submitterId ?? (await insertUser(pool, `demand_submitter_${randomBytes(4).toString('hex')}`));
  const result = await pool.query<{ id: number }>(
    `INSERT INTO content_demand (demand_no, title, kind, submitter_id, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [
      overrides.demandNo ?? `CD-${randomBytes(8).toString('hex')}`,
      '测试内容需求',
      overrides.kind ?? 'ARTICLE',
      submitterId,
      overrides.status ?? 'DRAFT',
    ],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

describe.skipIf(!hasDb)('schema support', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
    await runMigrations(pool, realMigrationsDir);
  });

  afterAll(async () => {
    await pool.end();
    await dropTestSchema(adminPool, schema);
    await adminPool.end();
  });

  it('creates support and content tables', async () => {
    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1)
       ORDER BY table_name`,
      [
        [
          'support_ticket',
          'support_ticket_event',
          'content_demand',
          'content_demand_event',
          'content_topic',
        ],
      ],
    );

    expect(result.rows.map((row) => row.table_name)).toEqual([
      'content_demand',
      'content_demand_event',
      'content_topic',
      'support_ticket',
      'support_ticket_event',
    ]);
  });

  it('creates indexes', async () => {
    const result = await pool.query<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef
       FROM pg_indexes
       WHERE schemaname = current_schema()
         AND indexname = ANY($1)
       ORDER BY indexname`,
      [
        [
          'support_ticket_submitter_created_idx',
          'support_ticket_assignee_status_idx',
          'support_ticket_status_expected_idx',
          'support_ticket_event_ticket_created_idx',
          'content_demand_submitter_created_idx',
          'content_demand_status_expected_idx',
          'content_demand_claimer_status_idx',
          'content_demand_event_demand_created_idx',
        ],
      ],
    );

    const indexes = new Map(result.rows.map((row) => [row.indexname, row.indexdef]));

    expect(indexes.get('support_ticket_submitter_created_idx')).toContain('submitter_id');
    expect(indexes.get('support_ticket_submitter_created_idx')).toContain('created_at');
    expect(indexes.get('support_ticket_assignee_status_idx')).toContain('assignee_id');
    expect(indexes.get('support_ticket_assignee_status_idx')).toContain('status');
    expect(indexes.get('support_ticket_status_expected_idx')).toContain('status');
    expect(indexes.get('support_ticket_status_expected_idx')).toContain('expected_at');
    expect(indexes.get('support_ticket_event_ticket_created_idx')).toContain('ticket_id');
    expect(indexes.get('support_ticket_event_ticket_created_idx')).toContain('created_at');
    expect(indexes.get('content_demand_submitter_created_idx')).toContain('submitter_id');
    expect(indexes.get('content_demand_submitter_created_idx')).toContain('created_at');
    expect(indexes.get('content_demand_status_expected_idx')).toContain('status');
    expect(indexes.get('content_demand_status_expected_idx')).toContain('expected_at');
    expect(indexes.get('content_demand_claimer_status_idx')).toContain('claimer_id');
    expect(indexes.get('content_demand_claimer_status_idx')).toContain('status');
    expect(indexes.get('content_demand_event_demand_created_idx')).toContain('demand_id');
    expect(indexes.get('content_demand_event_demand_created_idx')).toContain('created_at');
  });
});

describe.skipIf(!hasDb)('schema support constraints', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
    await runMigrations(pool, realMigrationsDir);
  });

  afterAll(async () => {
    await pool.end();
    await dropTestSchema(adminPool, schema);
    await adminPool.end();
  });

  it('enforces tier check', async () => {
    const submitterId = await insertUser(pool, `tier_submitter_${randomBytes(4).toString('hex')}`);

    await expect(
      insertSupportTicket(pool, { submitterId, tier: 'S3' }),
    ).rejects.toMatchObject({ code: '23514' });

    for (const tier of ['S1', 'S2', 'S2L', 'PROJECT'] as const) {
      await insertSupportTicket(pool, { submitterId, tier });
    }
  });

  it('enforces priority check', async () => {
    const submitterId = await insertUser(pool, `priority_submitter_${randomBytes(4).toString('hex')}`);

    await expect(
      insertSupportTicket(pool, { submitterId, priority: 'P4' }),
    ).rejects.toMatchObject({ code: '23514' });

    for (const priority of ['P0', 'P1', 'P2', 'P3'] as const) {
      await insertSupportTicket(pool, { submitterId, priority });
    }
  });

  it('enforces support status check', async () => {
    const submitterId = await insertUser(pool, `support_status_submitter_${randomBytes(4).toString('hex')}`);

    await expect(
      insertSupportTicket(pool, { submitterId, status: 'INVALID' }),
    ).rejects.toMatchObject({ code: '23514' });

    for (const status of [
      'PENDING_EVAL',
      'CLAIMED',
      'IN_PROGRESS',
      'PENDING_DEV_ACCEPT',
      'PENDING_REVIEW',
      'CLOSED',
      'VOID',
    ] as const) {
      await insertSupportTicket(pool, { submitterId, status });
    }
  });

  it('enforces content demand status check', async () => {
    const submitterId = await insertUser(pool, `demand_status_submitter_${randomBytes(4).toString('hex')}`);

    await expect(
      insertContentDemand(pool, { submitterId, status: 'INVALID' }),
    ).rejects.toMatchObject({ code: '23514' });

    for (const status of [
      'DRAFT',
      'SUBMITTED',
      'UNDER_REVIEW',
      'APPROVED',
      'POOLED',
      'ASSIGNED',
      'CLAIMED',
      'IN_PROGRESS',
      'PUBLISHED',
      'WITHDRAWN',
      'REJECTED',
    ] as const) {
      await insertContentDemand(pool, { submitterId, status });
    }
  });

  it('enforces content kind check', async () => {
    const submitterId = await insertUser(pool, `kind_submitter_${randomBytes(4).toString('hex')}`);

    await expect(
      insertContentDemand(pool, { submitterId, kind: 'INVALID' }),
    ).rejects.toMatchObject({ code: '23514' });

    for (const kind of ['ARTICLE', 'VIDEO', 'TUTORIAL', 'CASE_STUDY', 'WHITEPAPER', 'OTHER'] as const) {
      await insertContentDemand(pool, { submitterId, kind });
    }
  });

  it('enforces unique ticket_no and demand_no', async () => {
    const submitterId = await insertUser(pool, `unique_submitter_${randomBytes(4).toString('hex')}`);
    const ticketNo = `ST-${randomBytes(8).toString('hex')}`;
    const demandNo = `CD-${randomBytes(8).toString('hex')}`;

    await insertSupportTicket(pool, { submitterId, ticketNo });
    await expect(
      insertSupportTicket(pool, { submitterId, ticketNo }),
    ).rejects.toMatchObject({ code: '23505' });

    await insertContentDemand(pool, { submitterId, demandNo });
    await expect(
      insertContentDemand(pool, { submitterId, demandNo }),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('enforces foreign keys', async () => {
    await expect(
      insertSupportTicket(pool, { submitterId: 999999999 }),
    ).rejects.toMatchObject({ code: '23503' });

    await expect(
      insertContentDemand(pool, { submitterId: 999999999 }),
    ).rejects.toMatchObject({ code: '23503' });
  });
});

describe.runIf(!hasDb)('schema support（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
