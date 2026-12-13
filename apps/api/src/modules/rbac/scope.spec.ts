import { describe, expect, it, vi } from 'vitest';

import { AppError } from '../../common/errors/app-error';
import {
  assertNotSelfReview,
  buildScopeClause,
  type ScopeColumns,
} from './scope';

const COLUMNS: ScopeColumns = {
  ownerCol: 'owner_id',
  groupCol: 'group_id',
  teamCol: 'team_id',
};

function captureAppError(fn: () => void): AppError {
  try {
    fn();
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }
    return error;
  }
  throw new Error('应当抛出 AppError');
}

describe('buildScopeClause', () => {
  it('self：ownerCol = $1，参数为用户 id', () => {
    expect(buildScopeClause({ userId: 7, scope: 'self' }, COLUMNS)).toEqual({
      sql: 'owner_id = $1',
      params: [7],
    });
  });

  it('group：groupCol = ANY($1)，参数为 groupIds', () => {
    expect(
      buildScopeClause(
        { userId: 7, scope: 'group', groupIds: [101, 102] },
        COLUMNS,
      ),
    ).toEqual({
      sql: 'group_id = ANY($1)',
      params: [[101, 102]],
    });
  });

  it('team：teamCol = ANY($1)，参数为 teamIds', () => {
    expect(
      buildScopeClause(
        { userId: 7, scope: 'team', teamIds: [201, 202] },
        COLUMNS,
      ),
    ).toEqual({
      sql: 'team_id = ANY($1)',
      params: [[201, 202]],
    });
  });

  it('related：relatedOwnerCol = $1，参数为用户 id', () => {
    expect(
      buildScopeClause(
        { userId: 7, scope: 'related', relatedOwnerCol: 'reviewer_id' },
        COLUMNS,
      ),
    ).toEqual({
      sql: 'reviewer_id = $1',
      params: [7],
    });
  });

  it('all：返回 TRUE，参数为空', () => {
    expect(buildScopeClause({ userId: 7, scope: 'all' }, COLUMNS)).toEqual({
      sql: 'TRUE',
      params: [],
    });
  });

  it('group 缺失 groupCol 时返回 FALSE', () => {
    expect(
      buildScopeClause(
        { userId: 7, scope: 'group', groupIds: [101] },
        { ownerCol: 'owner_id' },
      ),
    ).toEqual({ sql: 'FALSE', params: [] });
  });

  it('group groupIds 为空数组时返回 FALSE', () => {
    expect(
      buildScopeClause({ userId: 7, scope: 'group', groupIds: [] }, COLUMNS),
    ).toEqual({ sql: 'FALSE', params: [] });
  });

  it('team 缺失 teamCol 时返回 FALSE', () => {
    expect(
      buildScopeClause(
        { userId: 7, scope: 'team', teamIds: [201] },
        { ownerCol: 'owner_id' },
      ),
    ).toEqual({ sql: 'FALSE', params: [] });
  });

  it('team teamIds 为空数组时返回 FALSE', () => {
    expect(
      buildScopeClause({ userId: 7, scope: 'team', teamIds: [] }, COLUMNS),
    ).toEqual({ sql: 'FALSE', params: [] });
  });

  it('related 缺失 relatedOwnerCol 时返回 FALSE', () => {
    expect(buildScopeClause({ userId: 7, scope: 'related' }, COLUMNS)).toEqual({
      sql: 'FALSE',
      params: [],
    });
  });
});

describe('assertNotSelfReview', () => {
  it('非自审不抛错', () => {
    expect(() => assertNotSelfReview(7, 9)).not.toThrow();
  });

  it('自审且非 BOSS 抛 PERM_SELF_REVIEW', () => {
    const error = captureAppError(() => assertNotSelfReview(7, 7));

    expect(error.code).toBe('PERM_SELF_REVIEW');
    expect(error.message).toBe('不能审核自己的任务');
  });

  it('自审且 BOSS 不抛错，且 audit 回调被调用', () => {
    const audit = vi.fn();

    expect(() =>
      assertNotSelfReview(7, 7, { isBoss: true, audit }),
    ).not.toThrow();
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledWith('BOSS 例外自审');
  });

  it('自审且 BOSS 但未提供 audit 时抛 PERM_SELF_REVIEW', () => {
    // BOSS 例外必须留审计；没有审计回调就不放行（AGENTS 业务红线）。
    const error = captureAppError(() =>
      assertNotSelfReview(7, 7, { isBoss: true }),
    );

    expect(error.code).toBe('PERM_SELF_REVIEW');
  });
});

describe('TK-16 总管补充', () => {
  it('占位符序号可偏移', () => {
    const c = buildScopeClause({ userId: 7, scope: 'self' }, { ownerCol: 't.owner_id' }, 3);
    expect(c).toEqual({ sql: 't.owner_id = $3', params: [7] });
  });
  it('拒绝非法列名', () => {
    expect(() => buildScopeClause({ userId: 7, scope: 'self' }, { ownerCol: 'id; drop table x' })).toThrow();
  });
  it('BOSS 无审计回调不放行自审', () => {
    expect(() => assertNotSelfReview(1, 1, { isBoss: true })).toThrow();
  });
});
