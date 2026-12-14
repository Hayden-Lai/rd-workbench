import {
  ExecutionContext,
  HttpException,
  Injectable,
  Module,
  type CanActivate,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { Clock } from '../src/common/clock/clock';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { DbService } from '../src/db/db.service';
import { periodEnsureHandler } from '../src/jobs/handlers/period-ensure.handler';
import { AuditService } from '../src/modules/audit/audit.service';
import { CalendarService } from '../src/modules/calendar/calendar.service';
import { ParamsService } from '../src/modules/params/params.service';
import { PeriodController } from '../src/modules/period/period.controller';
import { PeriodRepository } from '../src/modules/period/period.repository';
import { PeriodService } from '../src/modules/period/period.service';

const fixedNow = new Date('2026-12-15T10:00:00.000Z');

@Injectable()
class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: { id: number };
    }>();

    const userId = request.headers['x-test-user'];
    if (userId) {
      request.user = { id: Number(userId) };
    }

    if (request.headers['x-no-admin'] === '1') {
      throw new HttpException(
        { code: 'PERM_FORBIDDEN', message: '无权限执行此操作' },
        403,
      );
    }

    return true;
  }
}

let db: DbService;
let audit: AuditService;

@Module({
  controllers: [PeriodController],
  providers: [
    PeriodService,
    PeriodRepository,
    {
      provide: ParamsService,
      useValue: {
        getParams: async (): Promise<Record<string, unknown>> => ({}),
      },
    },
    {
      provide: CalendarService,
      useValue: {
        getMonth: async () => ({ items: [], page: 1, pageSize: 31, total: 0 }),
      },
    },
    { provide: Clock, useValue: new Clock(() => fixedNow) },
    { provide: DbService, useFactory: () => db },
    { provide: AuditService, useFactory: () => audit },
    { provide: APP_GUARD, useClass: TestAuthGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
class PeriodEnsureTestModule {}

describe('period ensure', () => {
  let app: NestFastifyApplication;
  let pool: Pool;
  let schema: string;

  beforeAll(async () => {
    const dbUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    if (!dbUrl) {
      throw new Error('未配置 TEST_DATABASE_URL，period ensure 集成测试未运行');
    }

    schema = `period_ensure_${Math.random().toString(36).slice(2, 10)}`;
    pool = new Pool({
      connectionString: dbUrl,
      options: `-c search_path=${schema}`,
    });

    await pool.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
    await pool.query(`
      CREATE TABLE period (
        id bigint generated always as identity primary key,
        month varchar(7) not null unique,
        status text not null check (status in ('draft', 'active', 'locked', 'closed')),
        timeline jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await pool.query(`
      CREATE TABLE audit_log (
        id bigint generated always as identity primary key,
        actor_id bigint,
        action text not null,
        target_type text not null,
        target_id text,
        before jsonb,
        after jsonb,
        reason text,
        result text,
        request_id text,
        created_at timestamptz not null default now()
      )
    `);

    db = new DbService(pool);
    audit = new AuditService(db);

    const moduleRef = await Test.createTestingModule({
      imports: [PeriodEnsureTestModule],
    }).compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ genReqId: () => 'test-request-id' }),
    );
    app.setGlobalPrefix('api');
    await app.init();
  });

  beforeEach(async () => {
    await pool.query(
      'TRUNCATE TABLE period, audit_log RESTART IDENTITY CASCADE',
    );
  });

  afterAll(async () => {
    await app.close();
    await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await pool.end();
  });

  it('POST /api/periods 两次创建同一月份只产生一行，第二次 created=false', async () => {
    const inject = app.getHttpAdapter().getInstance().inject;

    const first = await inject({
      method: 'POST',
      url: '/api/periods',
      headers: {
        'content-type': 'application/json',
        'x-test-user': '1',
      },
      payload: JSON.stringify({ month: '2027-03' }),
    });
    expect(first.statusCode).toBe(201);
    const firstBody = first.json<{
      id: number;
      month: string;
      status: string;
      created: boolean;
    }>();
    expect(firstBody.month).toBe('2027-03');
    expect(firstBody.status).toBe('active');
    expect(firstBody.created).toBe(true);
    expect(firstBody.id).toBeTypeOf('number');

    const second = await inject({
      method: 'POST',
      url: '/api/periods',
      headers: {
        'content-type': 'application/json',
        'x-test-user': '1',
      },
      payload: JSON.stringify({ month: '2027-03' }),
    });
    expect(second.statusCode).toBe(201);
    expect(
      second.json<{ created: boolean }>().created,
    ).toBe(false);

    const count = await pool.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM period WHERE month = $1',
      ['2027-03'],
    );
    expect(count.rows[0]?.count).toBe(1);
  });

  it('无 config.admin 用户 POST 返回 403 PERM_FORBIDDEN', async () => {
    const res = await app.getHttpAdapter().getInstance().inject({
      method: 'POST',
      url: '/api/periods',
      headers: {
        'content-type': 'application/json',
        'x-test-user': '2',
        'x-no-admin': '1',
      },
      payload: JSON.stringify({ month: '2027-04' }),
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('GET /api/periods/2027-03 不存在返回 404，创建后返回 id', async () => {
    const inject = app.getHttpAdapter().getInstance().inject;

    const missing = await inject({
      method: 'GET',
      url: '/api/periods/2027-03',
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json<{ code: string }>().code).toBe('NOT_FOUND');

    const created = await inject({
      method: 'POST',
      url: '/api/periods',
      headers: {
        'content-type': 'application/json',
        'x-test-user': '1',
      },
      payload: JSON.stringify({ month: '2027-03' }),
    });
    expect(created.statusCode).toBe(201);

    const found = await inject({
      method: 'GET',
      url: '/api/periods/2027-03',
    });
    expect(found.statusCode).toBe(200);
    const body = found.json<{ id: number; month: string; status: string }>();
    expect(body.month).toBe('2027-03');
    expect(body.id).toBeTypeOf('number');
  });

  it('periodEnsureHandler 以 now=2026-12-31T17:00:00Z 调用后 2027-01 与 2027-02 存在', async () => {
    const created = await periodEnsureHandler(
      new Date('2026-12-31T17:00:00.000Z'),
      { db, audit },
    );
    expect(created).toBe(2);

    const rows = await pool.query<{ month: string }>(
      'SELECT month FROM period ORDER BY month',
    );
    expect(rows.rows.map((row) => row.month)).toEqual(['2027-01', '2027-02']);
  });
});
