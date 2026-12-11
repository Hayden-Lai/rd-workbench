import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AuditService } from '../src/modules/audit/audit.service';
import { DbService } from '../src/db/db.service';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

let db: TestDatabase;
let dbService: DbService;
let auditService: AuditService;

beforeAll(async () => {
  db = await createTestDatabase();
  dbService = new DbService(db.pool as never);
  auditService = new AuditService(dbService);
}, 120000);

afterAll(async () => {
  await db?.drop();
}, 120000);

describe('audit append only', () => {
  it('UPDATE audit_log 被触发器拒绝', async () => {
    const inserted = await db.pool.query<{ id: number }>(
      `INSERT INTO audit_log (actor_id, action, target_type)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [null, 'test.update', 'test'],
    );
    const id = inserted.rows[0]?.id;
    expect(id).toBeTypeOf('number');

    await expect(
      db.pool.query('UPDATE audit_log SET action = $1 WHERE id = $2', ['changed', id]),
    ).rejects.toThrow(/审计日志只允许追加，禁止修改或删除/);
  });

  it('DELETE audit_log 被触发器拒绝', async () => {
    const inserted = await db.pool.query<{ id: number }>(
      `INSERT INTO audit_log (actor_id, action, target_type)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [null, 'test.delete', 'test'],
    );
    const id = inserted.rows[0]?.id;
    expect(id).toBeTypeOf('number');

    await expect(db.pool.query('DELETE FROM audit_log WHERE id = $1', [id])).rejects.toThrow(
      /审计日志只允许追加，禁止修改或删除/,
    );
  });
});

describe('audit in tx', () => {
  it('事务回滚时审计也回滚', async () => {
    const requestId = randomBytes(8).toString('hex');

    await expect(
      dbService.tx(async (q) => {
        await auditService.write(
          {
            actorId: null,
            action: 'test.rollback',
            targetType: 'test',
            requestId,
          },
          q,
        );
        throw new Error('强制回滚');
      }),
    ).rejects.toThrow('强制回滚');

    const result = await db.pool.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM audit_log WHERE request_id = $1',
      [requestId],
    );
    expect(result.rows[0]?.count).toBe(0);
  });

  it('事务提交后审计存在', async () => {
    const requestId = randomBytes(8).toString('hex');

    await dbService.tx(async (q) => {
      await auditService.write(
        {
          actorId: null,
          action: 'test.commit',
          targetType: 'test',
          requestId,
        },
        q,
      );
    });

    const result = await db.pool.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM audit_log WHERE request_id = $1',
      [requestId],
    );
    expect(result.rows[0]?.count).toBe(1);
  });
});

describe('audit redact', () => {
  it('before 中 password 和 apiKey 脱敏为 ***，normal 保留', async () => {
    const requestId = randomBytes(8).toString('hex');

    await auditService.write({
      actorId: null,
      action: 'test.redact',
      targetType: 'test',
      requestId,
      before: {
        password: 'secret',
        apiKey: 'key',
        normal: 'value',
      },
    });

    const result = await db.pool.query<{ before: unknown }>(
      'SELECT before FROM audit_log WHERE request_id = $1',
      [requestId],
    );
    const before = result.rows[0]?.before as {
      password: string;
      apiKey: string;
      normal: string;
    };

    expect(before.password).toBe('***');
    expect(before.apiKey).toBe('***');
    expect(before.normal).toBe('value');
  });
});
