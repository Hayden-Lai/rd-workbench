import {
  afterAll,
  beforeAll,
  describe,
  expect,
  inject,
  it,
} from 'vitest';
import { Test } from '@nestjs/testing';

import { Clock } from '../src/common/clock/clock';
import { DB_POOL } from '../src/db/db.tokens';
import { CalendarModule } from '../src/modules/calendar/calendar.module';
import { CalendarService } from '../src/modules/calendar/calendar.service';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;

async function insertRole(testDb: TestDatabase, code: string): Promise<void> {
  await testDb.pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $2, 'self')
     ON CONFLICT (code) DO NOTHING`,
    [code, code],
  );
}

async function insertUser(
  testDb: TestDatabase,
  username: string,
  roleCode: string | null,
): Promise<number> {
  const result = await testDb.pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $2, $3, 1)
     RETURNING id`,
    [username, username, 'test-password-hash'],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }

  if (roleCode) {
    await testDb.pool.query(
      `INSERT INTO user_role (user_id, role_id, is_primary)
       SELECT $1, id, true
         FROM role
        WHERE code = $2
       ON CONFLICT DO NOTHING`,
      [row.id, roleCode],
    );
  }

  return row.id;
}

describe.skipIf(!hasDb)('calendar generate', () => {
  let db: TestDatabase;
  let calendarService: CalendarService;
  let actorId: number;

  beforeAll(async () => {
    db = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({
      imports: [CalendarModule],
    })
      .overrideProvider(DB_POOL)
      .useValue(db.pool)
      .overrideProvider(Clock)
      .useValue(new Clock(() => new Date('2026-12-11T12:00:00+08:00')))
      .compile();

    calendarService = moduleRef.get(CalendarService);
    await insertRole(db, 'other');
    actorId = await insertUser(db, 'calendar_generate_actor', 'other');
  }, 120000);

  afterAll(async () => {
    await db?.drop();
  }, 120000);

  it('生成 2026 年默认日历，周六日休息', async () => {
    const result = await calendarService.generateYear(2026, { id: actorId });
    expect(result.generated).toBe(365);

    const saturday = await db.pool.query<{ kind: string }>(
      `SELECT kind FROM calendar_day WHERE day = '2026-01-03'`,
    );
    const monday = await db.pool.query<{ kind: string }>(
      `SELECT kind FROM calendar_day WHERE day = '2026-01-05'`,
    );

    expect(saturday.rows[0]?.kind).toBe('rest');
    expect(monday.rows[0]?.kind).toBe('work');
  });

  it('已存在数据时返回 CONFLICT_DUPLICATE', async () => {
    await expect(
      calendarService.generateYear(2026, { id: actorId }),
    ).rejects.toMatchObject({
      code: 'CONFLICT_DUPLICATE',
      details: { year: 2026 },
    });
  });
});

describe.skipIf(!hasDb)('calendar csv', () => {
  let db: TestDatabase;
  let calendarService: CalendarService;
  let actorId: number;

  beforeAll(async () => {
    db = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({
      imports: [CalendarModule],
    })
      .overrideProvider(DB_POOL)
      .useValue(db.pool)
      .overrideProvider(Clock)
      .useValue(new Clock(() => new Date('2026-12-11T12:00:00+08:00')))
      .compile();

    calendarService = moduleRef.get(CalendarService);
    await insertRole(db, 'other');
    actorId = await insertUser(db, 'calendar_csv_actor', 'other');
  }, 120000);

  afterAll(async () => {
    await db?.drop();
  }, 120000);

  it('导入合法 CSV 成功', async () => {
    const csv = 'day,kind,note\n2026-12-25,rest,圣诞节\n2026-12-26,adjust_work,补班';
    const result = await calendarService.importCsv(
      Buffer.from(csv, 'utf8'),
      { id: actorId },
    );

    expect(result.imported).toBe(2);

    const row1 = await db.pool.query<{ day: string; kind: string; note: string | null }>(
      `SELECT day, kind, note FROM calendar_day WHERE day = '2026-12-25'`,
    );
    const row2 = await db.pool.query<{ day: string; kind: string; note: string | null }>(
      `SELECT day, kind, note FROM calendar_day WHERE day = '2026-12-26'`,
    );

    expect(row1.rows[0]).toEqual({
      day: '2026-12-25',
      kind: 'rest',
      note: '圣诞节',
    });
    expect(row2.rows[0]).toEqual({
      day: '2026-12-26',
      kind: 'adjust_work',
      note: '补班',
    });
  });

  it('导入含错误行返回行号', async () => {
    const csv = 'day,kind,note\n2026-13-01,work,\n2026-12-32,rest,';
    await expect(
      calendarService.importCsv(Buffer.from(csv, 'utf8'), { id: actorId }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: {
        errors: [
          { line: 2, message: expect.stringContaining('日期格式非法') },
          { line: 3, message: expect.stringContaining('日期格式非法') },
        ],
      },
    });
  });

  it('导入整体事务，错误时全部回滚', async () => {
    const csv = 'day,kind,note\n2026-12-27,work,ok\n2026-12-32,rest,';
    await expect(
      calendarService.importCsv(Buffer.from(csv, 'utf8'), { id: actorId }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });

    const row = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM calendar_day WHERE day = '2026-12-27'`,
    );
    expect(row.rows[0]?.count).toBe(0);
  });
});

describe.skipIf(!hasDb)('calendar lock', () => {
  let db: TestDatabase;
  let calendarService: CalendarService;
  let bossId: number;
  let normalId: number;

  beforeAll(async () => {
    db = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({
      imports: [CalendarModule],
    })
      .overrideProvider(DB_POOL)
      .useValue(db.pool)
      .overrideProvider(Clock)
      .useValue(new Clock(() => new Date('2026-12-11T12:00:00+08:00')))
      .compile();

    calendarService = moduleRef.get(CalendarService);

    await insertRole(db, 'boss');
    await insertRole(db, 'other');

    bossId = await insertUser(db, 'boss_user', 'boss');
    normalId = await insertUser(db, 'normal_user', 'other');

    await db.pool.query(
      `INSERT INTO calendar_day (day, kind, note)
       VALUES ('2020-01-01', 'work', NULL)`,
    );
  }, 120000);

  afterAll(async () => {
    await db?.drop();
  }, 120000);

  it('已锁定月份非 BOSS 编辑被拒', async () => {
    await expect(
      calendarService.updateDay(
        '2020-01-01',
        { kind: 'rest' },
        { id: normalId },
      ),
    ).rejects.toMatchObject({ code: 'RULE_PERIOD_LOCKED' });
  });

  it('已锁定月份 BOSS 编辑需二次确认', async () => {
    await expect(
      calendarService.updateDay(
        '2020-01-01',
        { kind: 'rest' },
        { id: bossId },
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED', details: { missing: 'confirm' } });

    const updated = await calendarService.updateDay(
      '2020-01-01',
      { kind: 'rest', confirm: true, reason: '历史数据修正' },
      { id: bossId },
    );
    expect(updated.kind).toBe('rest');
  });

  it('变更写审计', async () => {
    const audit = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE action = 'calendar.update' AND target_id = '2020-01-01'`,
    );
    expect(audit.rows.length).toBeGreaterThan(0);
    expect(audit.rows[0]?.action).toBe('calendar.update');
  });
});

describe.runIf(!hasDb)('calendar（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
