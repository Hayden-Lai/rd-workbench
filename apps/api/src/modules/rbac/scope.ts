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

export function buildScopeClause(
  ctx: ScopeContext,
  cols: ScopeColumns,
): ScopeClause {
  switch (ctx.scope) {
    case 'self':
      return { sql: `${cols.ownerCol} = $1`, params: [ctx.userId] };

    case 'group':
      if (!cols.groupCol || !ctx.groupIds || ctx.groupIds.length === 0) {
        return falseClause();
      }
      return { sql: `${cols.groupCol} = ANY($1)`, params: [ctx.groupIds] };

    case 'team':
      if (!cols.teamCol || !ctx.teamIds || ctx.teamIds.length === 0) {
        return falseClause();
      }
      return { sql: `${cols.teamCol} = ANY($1)`, params: [ctx.teamIds] };

    case 'related':
      if (!ctx.relatedOwnerCol) {
        return falseClause();
      }
      return { sql: `${ctx.relatedOwnerCol} = $1`, params: [ctx.userId] };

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

  if (opts?.isBoss) {
    opts.audit?.('BOSS 例外自审');
    return;
  }

  throw new AppError(SELF_REVIEW_ERROR_CODE, SELF_REVIEW_MESSAGE);
}
