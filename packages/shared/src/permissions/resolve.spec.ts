import { describe, expect, it } from 'vitest';
import { resolveEffectivePermissions } from './resolve.js';
import type { PermissionContext, RoleLike } from './types.js';

function makeRole(
  code: string,
  permissions: string[],
  dataScope: RoleLike['dataScope'] = 'self',
  isImmutable = false,
): RoleLike {
  return { code, permissions, dataScope, isImmutable };
}

describe('T-19', () => {
  it('多角色并集、个人授予加入、个人移除优先、数据范围取最大', () => {
    const ctx: PermissionContext = {
      roles: [
        { role: makeRole('role_a', ['task.view'], 'self') },
        { role: makeRole('role_b', ['task.edit'], 'group') },
      ],
      overrides: [
        { permission: 'task.accept', effect: 'grant' },
        { permission: 'task.view', effect: 'revoke' },
      ],
    };

    const result = resolveEffectivePermissions(ctx);

    expect(result.permissions.has('task.edit')).toBe(true);
    expect(result.permissions.has('task.accept')).toBe(true);
    expect(result.permissions.has('task.view')).toBe(false);
    expect(result.dataScope).toBe('group');
  });
});

describe('hard rules', () => {
  it('grant role.manage 无效', () => {
    const ctx: PermissionContext = {
      roles: [],
      overrides: [{ permission: 'role.manage', effect: 'grant' }],
    };

    const result = resolveEffectivePermissions(ctx);

    expect(result.permissions.has('role.manage')).toBe(false);
  });

  it('grant config.admin 无效', () => {
    const ctx: PermissionContext = {
      roles: [],
      overrides: [{ permission: 'config.admin', effect: 'grant' }],
    };

    const result = resolveEffectivePermissions(ctx);

    expect(result.permissions.has('config.admin')).toBe(false);
  });

  it('grant score.view.team 无效', () => {
    const ctx: PermissionContext = {
      roles: [],
      overrides: [{ permission: 'score.view.team', effect: 'grant' }],
    };

    const result = resolveEffectivePermissions(ctx);

    expect(result.permissions.has('score.view.team')).toBe(false);
  });

  it('score.adjust：team_leader 可个人授予，engineer 不可个人授予', () => {
    const teamLeaderCtx: PermissionContext = {
      roles: [{ role: makeRole('team_leader', []) }],
      overrides: [{ permission: 'score.adjust', effect: 'grant' }],
    };
    expect(resolveEffectivePermissions(teamLeaderCtx).permissions.has('score.adjust')).toBe(true);

    const engineerCtx: PermissionContext = {
      roles: [{ role: makeRole('engineer', []) }],
      overrides: [{ permission: 'score.adjust', effect: 'grant' }],
    };
    expect(resolveEffectivePermissions(engineerCtx).permissions.has('score.adjust')).toBe(false);
  });
});

describe('boss immutable', () => {
  it('不可变 BOSS 返回 * 且 revoke 无效', () => {
    const ctx: PermissionContext = {
      roles: [{ role: makeRole('boss', ['task.view'], 'self', true) }],
      overrides: [
        { permission: 'task.view', effect: 'revoke' },
        { permission: 'role.manage', effect: 'revoke' },
      ],
    };

    const result = resolveEffectivePermissions(ctx);

    expect([...result.permissions]).toEqual(['*']);
  });

  it('非不可变 BOSS 按普通规则处理', () => {
    const ctx: PermissionContext = {
      roles: [{ role: makeRole('boss', ['task.view'], 'self', false) }],
      overrides: [{ permission: 'task.view', effect: 'revoke' }],
    };

    const result = resolveEffectivePermissions(ctx);

    expect(result.permissions.has('task.view')).toBe(false);
    expect(result.dataScope).toBe('self');
  });
});
