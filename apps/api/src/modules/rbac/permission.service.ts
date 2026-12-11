import { Inject, Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { resolveEffectivePermissions } from '@rdw/shared';
import { DbService } from '../../db/db.service';

type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const EFFECTIVE_ROLES_SQL = `
  SELECT r.code AS role_code,
         r.data_scope AS data_scope,
         r.is_immutable AS is_immutable,
         COALESCE(array_agg(p.code ORDER BY p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
    FROM (
           SELECT ur.role_id
             FROM user_role ur
            WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id
             FROM app_user au
            WHERE au.id = $1
              AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id AND r.is_active = true
    LEFT JOIN role_permission rp ON rp.role_id = r.id
    LEFT JOIN permission p ON p.id = rp.permission_id
   GROUP BY r.id, r.code, r.data_scope, r.is_immutable
   ORDER BY r.id
`;

const OVERRIDES_SQL = `
  SELECT p.code AS permission_code,
         upo.effect AS effect
    FROM user_permission_override upo
    JOIN permission p ON p.id = upo.permission_id
   WHERE upo.user_id = $1
   ORDER BY upo.id
`;

const SCOPE_OVERRIDE_SQL = `
  SELECT us.scope AS scope
    FROM user_scope_override us
   WHERE us.user_id = $1
   ORDER BY us.id DESC
   LIMIT 1
`;

interface RolePermissionRow {
  role_code: string;
  data_scope: DataScope;
  is_immutable: boolean;
  permissions: string[];
}

interface OverrideRow {
  permission_code: string;
  effect: 'grant' | 'revoke';
}

interface ScopeOverrideRow {
  scope: DataScope;
}

interface EffectivePermissions {
  permissions: string[];
  scopes: string[];
}

interface PermissionContext {
  roles: Array<{
    role: {
      code: string;
      isImmutable?: boolean;
      permissions: string[];
      dataScope: DataScope;
    };
  }>;
  overrides?: Array<{
    permission: string;
    effect: 'grant' | 'revoke';
  }>;
  scopeOverride?: {
    scope: DataScope;
  };
}

type PermissionCache = Map<number, EffectivePermissions>;

/**
 * 权限服务：汇聚用户的角色权限、个人覆盖与数据范围覆盖，
 * 并调用 shared 中的纯函数解析最终有效权限。
 *
 * 服务本身为单例，不保存跨请求缓存。请求级缓存通过 AsyncLocalStorage 提供；
 * AuthGuard 会在每个请求的 canActivate 中运行一次 PermissionService.runInRequestContext，
 * 同一请求内的多次 getEffectivePermissions 调用共享同一缓存。
 */
@Injectable()
export class PermissionService {
  private readonly requestCache = new AsyncLocalStorage<PermissionCache>();

  constructor(@Inject(DbService) private readonly db: DbService) {}

  async getEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const cache = this.requestCache.getStore();
    const cached = cache?.get(userId);
    if (cached) {
      return cached;
    }

    const effective = await this.loadEffectivePermissions(userId);
    cache?.set(userId, effective);
    return effective;
  }

  async getCurrentUserContext(
    userId: number,
  ): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
    const effective = await this.getEffectivePermissions(userId);
    return {
      userId,
      permissions: effective.permissions,
      scopes: effective.scopes,
    };
  }

  runInRequestContext<T>(fn: () => Promise<T>): Promise<T> {
    return this.requestCache.run(new Map(), fn);
  }

  private async loadEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const [roleRows, overrideRows, scopeRows] = await Promise.all([
      this.db.query<RolePermissionRow>(EFFECTIVE_ROLES_SQL, [userId]),
      this.db.query<OverrideRow>(OVERRIDES_SQL, [userId]),
      this.db.query<ScopeOverrideRow>(SCOPE_OVERRIDE_SQL, [userId]),
    ]);

    const context: PermissionContext = {
      roles: roleRows.rows.map((row) => ({
        role: {
          code: row.role_code,
          isImmutable: row.is_immutable,
          permissions: row.permissions,
          dataScope: row.data_scope,
        },
      })),
      overrides: overrideRows.rows.map((row) => ({
        permission: row.permission_code,
        effect: row.effect,
      })),
      scopeOverride: scopeRows.rows[0]
        ? { scope: scopeRows.rows[0].scope }
        : undefined,
    };

    const resolved = resolveEffectivePermissions(context);

    return {
      permissions: [...resolved.permissions].sort(),
      scopes: [resolved.dataScope],
    };
  }
}
