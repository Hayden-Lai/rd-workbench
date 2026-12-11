import type { ErrorCode } from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';

export type Scope = 'self' | 'group' | 'team' | 'related' | 'all';

export interface ScopeContext {
  userId: number;
  scope: Scope;
  groupIds?: number[];
  teamIds?: number[];
  relatedOwnerCol?: string;
}

export interface ScopeColumns {
  ownerCol: string;
  groupCol?: string;
  teamCol?: string;
  relatedCol?: string;
}

// 列名只能来自代码常量；再加一道白名单校验，防止误把外部输入拼进 SQL
const IDENT = /^[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)?$/i;

function ident(col: string): string {
  if (!IDENT.test(col)) {
    throw new Error(`非法列名: ${col}`);
  }
  return col;
}

export interface ScopeClause {
  sql: string;
  params: unknown[];
}

const SELF_REVIEW_ERROR_CODE: ErrorCode = 'PERM_SELF_REVIEW';
const SELF_REVIEW_MESSAGE = '不能审核自己的任务';

function falseClause(): ScopeClause {
  return { sql: 'FALSE', params: [] };
}

function trueClause(): ScopeClause {
  return { sql: 'TRUE', params: [] };
}

/**
 * @param paramIndex 占位符起始序号；拼到已有参数的查询里时传 existingParams.length + 1
 */
export function buildScopeClause(
  ctx: ScopeContext,
  cols: ScopeColumns,
  paramIndex = 1,
): ScopeClause {
  if (!Number.isInteger(paramIndex) || paramIndex < 1) {
    throw new Error(`非法占位符序号: ${paramIndex}`);
  }
  const ph = `$${paramIndex}`;
  switch (ctx.scope) {
    case 'self':
      return { sql: `${ident(cols.ownerCol)} = ${ph}`, params: [ctx.userId] };

    case 'group':
      if (!cols.groupCol || !ctx.groupIds || ctx.groupIds.length === 0) {
        return falseClause();
      }
      return { sql: `${ident(cols.groupCol)} = ANY(${ph})`, params: [ctx.groupIds] };

    case 'team':
      if (!cols.teamCol || !ctx.teamIds || ctx.teamIds.length === 0) {
        return falseClause();
      }
      return { sql: `${ident(cols.teamCol)} = ANY(${ph})`, params: [ctx.teamIds] };

    case 'related': {
      const col = cols.relatedCol ?? ctx.relatedOwnerCol;
      if (!col) {
        return falseClause();
      }
      return { sql: `${ident(col)} = ${ph}`, params: [ctx.userId] };
    }

    case 'all':
      return trueClause();

    default:
      return falseClause();
  }
}

export function assertNotSelfReview(
  actorId: number,
  taskOwnerId: number,
  opts?: { isBoss?: boolean; audit?: (reason: string) => void },
): void {
  if (actorId !== taskOwnerId) {
    return;
  }

  // BOSS 例外必须留审计；没有审计回调就不放行
  if (opts?.isBoss && opts.audit) {
    opts.audit('BOSS 例外自审');
    return;
  }

  throw new AppError(SELF_REVIEW_ERROR_CODE, SELF_REVIEW_MESSAGE);
}
