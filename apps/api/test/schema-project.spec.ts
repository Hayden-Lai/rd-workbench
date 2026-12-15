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

if (!hasDb) {
  console.warn('集成测试未运行：无可用 PG18');
}

const SCHEMA_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

function uniqueSchemaName(): string {
  return 'project_' + randomBytes(8).toString('hex');
}

function assertSafeSchemaName(schema: string): void {
  if (!SCHEMA_NAME_PATTERN.test(schema)) {
    throw new Error('非法 schema 名：' + schema);
  }
}

async function createTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query('CREATE SCHEMA "' + schema + '"');
}

async function dropTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
}

function schemaPool(schema: string): pg.Pool {
  assertSafeSchemaName(schema);
  return new pg.Pool({
    connectionString: databaseUrl,
    options: '-c search_path="' + schema + '"',
  });
}

interface InsertProjectInput {
  code: string;
  name: string;
  pmId: number;
  createdBy: number;
  difficulty?: string;
  status?: string;
  deliverables?: string;
}

interface InsertTaskInput {
  taskNo: string;
  title: string;
  ownerId: number;
  periodId: number;
  status?: string;
  projectId?: number | null;
  predecessorLagDays?: number;
}

describe.skipIf(!hasDb)('schema project', () => {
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

  async function insertUser(seed: string): Promise<number> {
    const result = await pool.query<{ id: number }>(
      "INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3) RETURNING id",
      [seed + '_user', seed + ' user', 'hash-' + seed],
    );
    const row = result.rows[0];
    if (!row) {
      throw new Error('插入 app_user 未返回 id');
    }
    return row.id;
  }

  async function insertPeriod(month: string): Promise<number> {
    const result = await pool.query<{ id: number }>(
      "INSERT INTO period (month, status) VALUES ($1, $2) RETURNING id",
      [month, 'active'],
    );
    const row = result.rows[0];
    if (!row) {
      throw new Error('插入 period 未返回 id');
    }
    return row.id;
  }

  async function insertProject(input: InsertProjectInput): Promise<number> {
    const result = await pool.query<{ id: number }>(
      "INSERT INTO project (code, name, pm_id, created_by, difficulty, status, deliverables) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb) RETURNING id",
      [
        input.code,
        input.name,
        input.pmId,
        input.createdBy,
        input.difficulty ?? 'M',
        input.status ?? 'active',
        input.deliverables ?? '[]',
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw new Error('插入 project 未返回 id');
    }
    return row.id;
  }

  async function insertTask(input: InsertTaskInput): Promise<number> {
    const result = await pool.query<{ id: number }>(
      "INSERT INTO task (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, dod_snapshot, created_by, period_id, predecessor_lag_days) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14::jsonb, $15, $16, $17) RETURNING id",
      [
        input.taskNo,
        input.title,
        input.ownerId,
        input.projectId ?? null,
        'A',
        'dev',
        '{"name":"开发"}',
        10,
        'P1',
        input.status ?? 'draft',
        '2026-12-01',
        '2026-12-31',
        2,
        '{"criteria":[]}',
        input.ownerId,
        input.periodId,
        input.predecessorLagDays ?? 0,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw new Error('插入 task 未返回 id');
    }
    return row.id;
  }

  it('project、project_member、project_status_log 三张表存在，task 含前置任务列', async () => {
    const tables = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = ANY($1) ORDER BY table_name",
      [['project', 'project_member', 'project_status_log']],
    );

    expect(tables.rows.map((row) => row.table_name)).toEqual([
      'project',
      'project_member',
      'project_status_log',
    ]);

    const columns = await pool.query<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'task' AND column_name = ANY($1) ORDER BY column_name",
      [['predecessor_task_id', 'predecessor_lag_days']],
    );

    expect(columns.rows.map((row) => row.column_name)).toEqual([
      'predecessor_lag_days',
      'predecessor_task_id',
    ]);
  });

  it('project.difficulty/status/deliverables CHECK 约束拒绝非法值', async () => {
    const pmId = await insertUser('project_check_pm');

    await expect(
      insertProject({
        code: 'P-DIFF-XXL',
        name: '非法难度项目',
        pmId,
        createdBy: pmId,
        difficulty: 'XXL',
      }),
    ).rejects.toMatchObject({ code: '23514' });

    await expect(
      insertProject({
        code: 'P-STATUS-ARCHIVED',
        name: '非法状态项目',
        pmId,
        createdBy: pmId,
        status: 'archived',
      }),
    ).rejects.toMatchObject({ code: '23514' });

    await expect(
      insertProject({
        code: 'P-DELIVERABLES-OBJECT',
        name: '非法交付物项目',
        pmId,
        createdBy: pmId,
        deliverables: '{}',
      }),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('project_member 的 member_role CHECK 与联合主键约束生效', async () => {
    const userId = await insertUser('project_member_user');
    const projectId = await insertProject({
      code: 'P-MEMBER',
      name: '成员约束项目',
      pmId: userId,
      createdBy: userId,
    });

    await expect(
      pool.query(
        "INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, $3)",
        [projectId, userId, 'owner'],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    await pool.query(
      "INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, $3)",
      [projectId, userId, 'member'],
    );

    await expect(
      pool.query(
        "INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, $3)",
        [projectId, userId, 'member'],
      ),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('task.predecessor_lag_days 边界与 predecessor_task_id 不自指约束生效', async () => {
    const ownerId = await insertUser('task_predecessor_owner');
    const periodId = await insertPeriod('2026-08');

    await expect(
      insertTask({
        taskNo: 'T-LAG-6',
        title: '前置滞后天数 6',
        ownerId,
        periodId,
        predecessorLagDays: 6,
      }),
    ).rejects.toMatchObject({ code: '23514' });

    await expect(
      insertTask({
        taskNo: 'T-LAG-NEG',
        title: '前置滞后天数 -1',
        ownerId,
        periodId,
        predecessorLagDays: -1,
      }),
    ).rejects.toMatchObject({ code: '23514' });

    const taskId = await insertTask({
      taskNo: 'T-SELF-PRED',
      title: '前置任务指向自身',
      ownerId,
      periodId,
    });

    await expect(
      pool.query("UPDATE task SET predecessor_task_id = id WHERE id = $1", [taskId]),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('task.project_id 外键拒绝指向不存在的 project', async () => {
    const ownerId = await insertUser('task_project_fk_owner');
    const periodId = await insertPeriod('2026-07');

    await expect(
      insertTask({
        taskNo: 'T-BAD-PROJECT',
        title: '项目外键不存在的任务',
        ownerId,
        periodId,
        projectId: 999999,
      }),
    ).rejects.toMatchObject({ code: '23503' });
  });
});
