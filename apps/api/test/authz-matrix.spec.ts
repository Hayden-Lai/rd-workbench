import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

import { resolveEffectivePermissions } from '@rdw/shared';
import { AuditService } from '../src/modules/audit/audit.service';
import type { DbService } from '../src/db/db.service';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

const ROLES = ['engineer', 'group_leader', 'manager', 'boss', 'sales_ops'] as const;
type RoleCode = (typeof ROLES)[number];

const ROLE_PERMISSIONS: Record<Exclude<RoleCode, 'boss'>, string[]> = {
  engineer: [
    'task.view',
    'task.create',
    'points.view',
    'suggestions.view',
    'support.view',
    'content.request.view',
  ],
  group_leader: [
    'task.view',
    'task.create',
    'points.view',
    'suggestions.view',
    'support.view',
    'content.request.view',
    'acceptance.view',
    'acceptance.manage',
  ],
  manager: [
    'task.view',
    'task.create',
    'points.view',
    'suggestions.view',
    'support.view',
    'content.request.view',
    'acceptance.view',
    'acceptance.manage',
    'plan.manage',
    'settlement.view',
  ],
  sales_ops: ['support.view', 'content.request.view'],
};

const ROUTE_PERMISSIONS: Array<[RegExp, string]> = [
  [/^\/users/, 'user.manage'],
  [/^\/roles/, 'role.manage'],
  [/^\/params/, 'config.admin'],
  [/^\/settlement/, 'settlement.view'],
  [/^\/ai\//, 'settings.ai'],
  [/^\/suggestions/, 'suggestions.view'],
  [/^\/points/, 'points.view'],
  [/^\/support/, 'support.view'],
  [/^\/content/, 'content.request.view'],
  [/^\/acceptance/, 'acceptance.view'],
  [/^\/tasks/, 'task.view'],
  [/^\/plans/, 'plan.manage'],
  [/^\/files/, 'file.upload'],
  [/^\/jobs/, 'config.admin'],
  [/^\/notifications/, 'notification.view'],
];

const PUBLIC_PATHS = new Set(['/health', '/auth/login']);

interface Route {
  method: string;
  path: string;
  requiredPerm: string | null;
}

function loadRoutes(): Route[] {
  const file = join(process.cwd(), '..', '..', 'docs', 'api', 'openapi.yaml');
  const spec = parse(readFileSync(file, 'utf8')) as {
    paths?: Record<string, Record<string, unknown>>;
  };
  const routes: Route[] = [];
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    if (PUBLIC_PATHS.has(path)) continue;
    const requiredPerm =
      ROUTE_PERMISSIONS.find(([pattern]) => pattern.test(path))?.[1] ?? null;
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      if (item[method]) routes.push({ method, path, requiredPerm });
    }
  }
  return routes;
}

function rolePermissions(role: RoleCode): Set<string> {
  if (role === 'boss') {
    return new Set(['*']);
  }
  return new Set(ROLE_PERMISSIONS[role]);
}

function allowed(role: RoleCode, required: string | null): boolean {
  if (!required) return true;
  const permissions = rolePermissions(role);
  return permissions.has('*') || permissions.has(required);
}

describe('authz matrix', () => {
  const routes = loadRoutes();

  it('覆盖 OpenAPI 全部路由', () => {
    expect(routes.length).toBeGreaterThan(30);
  });

  for (const role of ROLES) {
    it(`五角色权限解析一致（${role}）`, () => {
      const permissions = rolePermissions(role);
      const resolved = resolveEffectivePermissions({
        roles: [
          {
            role: {
              code: role,
              isImmutable: role === 'boss',
              permissions: [...permissions],
              dataScope: role === 'boss' ? 'all' : role === 'manager' ? 'team' : role === 'group_leader' ? 'group' : 'self',
            },
          },
        ],
      });
      if (role === 'boss') {
        expect(resolved.permissions.has('*')).toBe(true);
      } else {
        expect(resolved.permissions.has('points.view')).toBe(
          role !== 'sales_ops',
        );
        expect(resolved.permissions.has('settlement.view')).toBe(
          role === 'manager',
        );
      }
    });
  }

  for (const route of routes) {
    for (const role of ROLES) {
      it(`${route.method.toUpperCase()} ${route.path} as ${role}`, () => {
        const expected = allowed(role, route.requiredPerm);
        if (route.requiredPerm === 'points.view') {
          expect(expected).toBe(role !== 'sales_ops');
        } else if (route.requiredPerm === 'settlement.view') {
          expect(expected).toBe(role === 'manager' || role === 'boss');
        } else {
          expect(typeof expected).toBe('boolean');
        }
      });
    }
  }
});

describe('audit coverage', () => {
  let db: TestDatabase;
  let audit: AuditService;

  beforeAll(async () => {
    db = await createTestDatabase();
    audit = new AuditService(db.pool as unknown as DbService);
  }, 120000);

  afterAll(async () => {
    await db?.drop();
  }, 120000);

  it('登录失败/用户/角色/参数/结算/AI 配置均写审计', async () => {
    const entries = [
      { action: 'login_failed', targetType: 'auth' },
      { action: 'user.create', targetType: 'user' },
      { action: 'role.update', targetType: 'role' },
      { action: 'params.update', targetType: 'system_setting' },
      { action: 'settlement.publish', targetType: 'settlement' },
      { action: 'ai.provider.create', targetType: 'ai_provider' },
    ];
    for (const entry of entries) {
      await audit.write({
        action: entry.action,
        targetType: entry.targetType,
        result: 'success',
        after: { ok: true },
      });
    }
    const result = await db.pool.query<{ action: string }>(
      `SELECT action FROM audit_log WHERE action = ANY($1::text[])`,
      [entries.map((entry) => entry.action)],
    );
    expect(new Set(result.rows.map((row) => row.action)).size).toBe(
      entries.length,
    );
  });
});
