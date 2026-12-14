import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Module,
} from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyRequest } from 'fastify';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Clock } from '../src/common/clock';
import {
  IS_PUBLIC_METADATA_KEY,
  REQUIRED_PERMISSIONS_METADATA_KEY,
} from '../src/common/decorators/require-perm.decorator';
import { DbService } from '../src/db/db.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { PermissionService } from '../src/modules/rbac/permission.service';
import { TasksCrudController } from '../src/modules/tasks/crud/tasks-crud.controller';
import { TasksCrudRepository } from '../src/modules/tasks/crud/tasks-crud.repository';
import { TasksCrudService } from '../src/modules/tasks/crud/tasks-crud.service';
import type { CreateTaskDto } from '../src/modules/tasks/crud/tasks-crud.dto';

type TestRequest = FastifyRequest & { user?: { id: number } };

@Injectable()
class FakeAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PERMISSIONS_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<TestRequest>();
    const headers = request.headers as Record<string, unknown>;
    const userIdHeader = headers['x-user-id'];
    const permissionsHeader = headers['x-permissions'];
    const userId =
      typeof userIdHeader === 'string' ? Number(userIdHeader) : undefined;
    const permissions =
      typeof permissionsHeader === 'string'
        ? permissionsHeader.split(',').filter(Boolean)
        : [];

    if (userId !== undefined && Number.isInteger(userId)) {
      request.user = { id: userId };
    }

    if (
      !required ||
      required.every((permission) => permissions.includes(permission))
    ) {
      return true;
    }

    throw new ForbiddenException();
  }
}

@Module({
  controllers: [TasksCrudController],
  providers: [
    TasksCrudService,
    TasksCrudRepository,
    { provide: APP_GUARD, useClass: FakeAuthGuard },
    Reflector,
  ],
})
class TestModule {}

describe('task owner options', () => {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  const fixedNow = new Date('2026-12-15T00:00:00.000Z');

  let pool: Pool;
  let db: DbService;
  let app: NestFastifyApplication;
  let service: TasksCrudService;

  let managerId: number;
  let engineerId: number;
  let engineer2Id: number;
  let otherTeamUserId: number;
  let bossId: number;
  let disabledUserId: number;

  beforeAll(async () => {
    if (!databaseUrl) {
      throw new Error('未配置 TEST_DATABASE_URL，集成测试无法运行');
    }

    const adminPool = new Pool({ connectionString: databaseUrl });
    await adminPool.query(
      'DROP SCHEMA IF EXISTS test_tasks_owner_options CASCADE',
    );
    await adminPool.query('CREATE SCHEMA test_tasks_owner_options');
    await adminPool.end();

    pool = new Pool({
      connectionString: databaseUrl,
      options: '-c search_path=test_tasks_owner_options',
    });
    db = new DbService(pool);

    await db.query(`
      CREATE TABLE role (
        id bigint generated always as identity primary key,
        code text not null unique
      )
    `);
    await db.query(`
      CREATE TABLE org_unit (
        id bigint generated always as identity primary key,
        name text not null,
        parent_id bigint
      )
    `);
    await db.query(`
      CREATE TABLE app_user (
        id bigint generated always as identity primary key,
        display_name text not null,
        status text not null,
        org_unit_id bigint,
        password_hash text not null,
        email text,
        phone text
      )
    `);
    await db.query(`
      CREATE TABLE user_role (
        id bigint generated always as identity primary key,
        user_id bigint not null,
        role_id bigint not null
      )
    `);

    const roleResult = await db.query<{ id: number; code: string }>(
      `INSERT INTO role (code)
       VALUES ('engineer'), ('manager'), ('boss')
       RETURNING id, code`,
    );
    const engineerRoleId = roleResult.rows.find(
      (row) => row.code === 'engineer',
    )?.id;
    const managerRoleId = roleResult.rows.find(
      (row) => row.code === 'manager',
    )?.id;
    const bossRoleId = roleResult.rows.find((row) => row.code === 'boss')?.id;
    if (!engineerRoleId || !managerRoleId || !bossRoleId) {
      throw new Error('无法创建角色');
    }

    const teamAResult = await db.query<{ id: number }>(
      `INSERT INTO org_unit (name) VALUES ('团队A') RETURNING id`,
    );
    const teamAId = teamAResult.rows[0]?.id;
    if (!teamAId) {
      throw new Error('无法创建团队A');
    }

    const teamBResult = await db.query<{ id: number }>(
      `INSERT INTO org_unit (name) VALUES ('团队B') RETURNING id`,
    );
    const teamBId = teamBResult.rows[0]?.id;
    if (!teamBId) {
      throw new Error('无法创建团队B');
    }

    const insertUser = async (
      displayName: string,
      status: string,
      orgUnitId: number | null,
      roleId: number,
      passwordHash: string,
      email: string,
      phone: string,
    ): Promise<number> => {
      const userResult = await db.query<{ id: number }>(
        `INSERT INTO app_user (display_name, status, org_unit_id, password_hash, email, phone)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [displayName, status, orgUnitId, passwordHash, email, phone],
      );
      const userId = userResult.rows[0]?.id;
      if (!userId) {
        throw new Error(`无法创建用户 ${displayName}`);
      }
      await db.query(
        `INSERT INTO user_role (user_id, role_id) VALUES ($1, $2)`,
        [userId, roleId],
      );
      return userId;
    };

    managerId = await insertUser(
      '经理甲',
      'active',
      teamAId,
      managerRoleId,
      'hash-manager',
      'manager@example.com',
      '13800000001',
    );
    engineerId = await insertUser(
      '工程师甲',
      'active',
      teamAId,
      engineerRoleId,
      'hash-engineer',
      'engineer@example.com',
      '13800000002',
    );
    engineer2Id = await insertUser(
      '工程师乙',
      'active',
      teamAId,
      engineerRoleId,
      'hash-engineer2',
      'engineer2@example.com',
      '13800000003',
    );
    otherTeamUserId = await insertUser(
      '他组工程师',
      'active',
      teamBId,
      engineerRoleId,
      'hash-other',
      'other@example.com',
      '13800000004',
    );
    bossId = await insertUser(
      '老板甲',
      'active',
      null,
      bossRoleId,
      'hash-boss',
      'boss@example.com',
      '13800000005',
    );
    disabledUserId = await insertUser(
      '停用工程师',
      'disabled',
      teamAId,
      engineerRoleId,
      'hash-disabled',
      'disabled@example.com',
      '13800000006',
    );

    const fakePermissionService = {
      async getCurrentUserContext(userId: number) {
        if (userId === managerId) {
          return { userId, scopes: ['team'] };
        }
        if (userId === engineerId) {
          return { userId, scopes: ['self'] };
        }
        if (userId === bossId) {
          return { userId, scopes: ['all'] };
        }
        return { userId, scopes: ['self'] };
      },
    };
    const fakeAuditService = {
      write: async () => {},
    };

    const moduleRef = await Test.createTestingModule({
      imports: [TestModule],
      providers: [
        { provide: DbService, useValue: db },
        { provide: PermissionService, useValue: fakePermissionService },
        { provide: AuditService, useValue: fakeAuditService },
        { provide: Clock, useValue: new Clock(() => fixedNow) },
      ],
    }).compile();

    service = moduleRef.get(TasksCrudService);

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (db) {
      await db.query(
        'DROP SCHEMA IF EXISTS test_tasks_owner_options CASCADE',
      );
    }
    if (pool) {
      await pool.end();
    }
  });

  it('task owner options: HTTP GET /tasks/owner-options 不被 /tasks/:id 吞掉，经理 team 范围返回本团队成员', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/tasks/owner-options',
      headers: {
        'x-user-id': String(managerId),
        'x-permissions': 'task.create',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { items: Array<{ id: number }> };
    const ids = body.items.map((item) => item.id);

    expect(ids).toContain(managerId);
    expect(ids).toContain(engineerId);
    expect(ids).toContain(engineer2Id);
    expect(ids).not.toContain(otherTeamUserId);
    expect(ids).not.toContain(bossId);
    expect(ids).toHaveLength(3);
  });

  it('task owner options: 工程师 self 且具备 task.create 时仅返回本人', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/tasks/owner-options',
      headers: {
        'x-user-id': String(engineerId),
        'x-permissions': 'task.create',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { items: Array<{ id: number }> };
    expect(body.items.map((item) => item.id)).toEqual([engineerId]);
  });

  it('task owner options: 工程师无 task.create 权限时 GET /tasks/owner-options 返回 403', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/tasks/owner-options',
      headers: {
        'x-user-id': String(engineerId),
        'x-permissions': 'mywork.view',
      },
    });

    expect(response.statusCode).toBe(403);
  });

  it('task owner options: 工程师无 task.create 权限时 POST /tasks 返回 403', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: {
        'x-user-id': String(engineerId),
        'x-permissions': 'mywork.view',
        'content-type': 'application/json',
      },
      payload: {},
    });

    expect(response.statusCode).toBe(403);
  });

  it('task owner options: BOSS all 范围返回全部启用用户且排除停用用户', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/tasks/owner-options',
      headers: {
        'x-user-id': String(bossId),
        'x-permissions': 'task.create',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { items: Array<{ id: number }> };
    const ids = body.items.map((item) => item.id);

    expect(ids).toContain(managerId);
    expect(ids).toContain(engineerId);
    expect(ids).toContain(engineer2Id);
    expect(ids).toContain(otherTeamUserId);
    expect(ids).toContain(bossId);
    expect(ids).not.toContain(disabledUserId);
    expect(ids).toHaveLength(5);
  });

  it('task owner options: 返回字段不泄露 password_hash/email/phone', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/tasks/owner-options',
      headers: {
        'x-user-id': String(managerId),
        'x-permissions': 'task.create',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { items: Array<Record<string, unknown>> };

    for (const item of body.items) {
      expect(Object.prototype.hasOwnProperty.call(item, 'password_hash')).toBe(
        false,
      );
      expect(Object.prototype.hasOwnProperty.call(item, 'email')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(item, 'phone')).toBe(false);
    }
  });

  it('task owner options: POST /tasks 的既有越权校验仍然生效', async () => {
    const dto: CreateTaskDto = {
      title: '越界任务',
      category: 'A',
      work_type_code: 'wt-1',
      priority: 'P0',
      owner_id: otherTeamUserId,
      start_date: '2026-12-01',
      due_date: '2026-12-02',
      plan_days: 1.5,
      dod: [],
      is_cross_month: false,
    };

    await expect(service.create(dto, { id: engineerId })).rejects.toMatchObject({
      code: 'PERM_SCOPE_DENIED',
    });
  });
});
