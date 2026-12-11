import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import pg from 'pg';
import { DbService } from '../src/db/db.service';
import { registerTypeParsers } from '../src/db/type-parsers';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;

describe.skipIf(!hasDb)('tx', () => {
  let pool: pg.Pool;
  let db: DbService;

  beforeAll(() => {
    registerTypeParsers();
    pool = new pg.Pool({ connectionString: databaseUrl });
    db = new DbService(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  it('成功提交后可以查到数据', async () => {
    await db.tx(async (q) => {
      await q.query('CREATE TEMP TABLE tx_commit_test (id int)');
      await q.query('INSERT INTO tx_commit_test (id) VALUES ($1)', [1]);
    });

    const result = await db.query<{ id: number }>('SELECT id FROM tx_commit_test');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.id).toBe(1);
  });

  it('抛错后回滚，数据查不到', async () => {
    await expect(
      db.tx(async (q) => {
        await q.query('CREATE TEMP TABLE tx_rollback_test (id int)');
        await q.query('INSERT INTO tx_rollback_test (id) VALUES ($1)', [1]);
        throw new Error('故意失败');
      }),
    ).rejects.toThrow('故意失败');

    const result = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM information_schema.tables WHERE table_name = 'tx_rollback_test'",
    );
    expect(result.rows[0]?.count).toBe(0);
  });

  it('嵌套 tx 复用同一连接', async () => {
    const outerTxid = await db.tx(async (outer) => {
      const outerResult = await outer.query<{ txid: number }>('SELECT txid_current() AS txid');
      const outerId = outerResult.rows[0]?.txid;

      const innerId = await db.tx(async (inner) => {
        const innerResult = await inner.query<{ txid: number }>('SELECT txid_current() AS txid');
        return innerResult.rows[0]?.txid;
      });

      expect(innerId).toBe(outerId);
      return outerId;
    });

    expect(typeof outerTxid).toBe('number');
  });
});

describe.skipIf(!hasDb)('type parsers', () => {
  let pool: pg.Pool;
  let db: DbService;

  beforeAll(() => {
    registerTypeParsers();
    pool = new pg.Pool({ connectionString: databaseUrl });
    db = new DbService(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  it('date 解析为 YYYY-MM-DD 字符串', async () => {
    const result = await db.query<{ d: string }>("SELECT '2026-12-01'::date AS d");
    expect(result.rows[0]?.d).toBe('2026-12-01');
  });

  it('numeric 解析为 number', async () => {
    const result = await db.query<{ n: number }>('SELECT 9.6::numeric AS n');
    expect(result.rows[0]?.n).toBe(9.6);
  });

  it('int8 解析为 number', async () => {
    const result = await db.query<{ b: number }>('SELECT 42::int8 AS b');
    expect(result.rows[0]?.b).toBe(42);
  });
});
