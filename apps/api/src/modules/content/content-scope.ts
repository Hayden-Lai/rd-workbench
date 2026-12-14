import type { Queryable } from '../../db/types';

export type ContentScope = 'self' | 'related' | 'group' | 'team' | 'all';

export interface ContentScopeContext {
  userId: number;
  scope: ContentScope;
  memberIds: number[];
  hasPoolView: boolean;
}

export interface ScopeClause {
  sql: string;
  params: unknown[];
}

export interface ContentDemandScopeRow {
  submitter_id: number;
  claimer_id: number | null;
  collaborator_id: number | null;
}

const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;

export const CONTENT_SCOPE_RANK: Record<ContentScope, number> = {
  self: 0,
  related: 1,
  group: 2,
  team: 3,
  all: 4,
};

export function isContentScope(value: string): value is ContentScope {
  return (
    value === 'self' ||
    value === 'related' ||
    value === 'group' ||
    value === 'team' ||
    value === 'all'
  );
}

export function pickContentScope(scopes: readonly string[]): ContentScope {
  let best: ContentScope = 'self';
  for (const value of scopes) {
    if (isContentScope(value) && CONTENT_SCOPE_RANK[value] > CONTENT_SCOPE_RANK[best]) {
      best = value;
    }
  }
  return best;
}

export async function listGroupMemberIds(
  q: Queryable,
  userId: number,
): Promise<number[]> {
  const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
    userId,
  ]);
  return result.rows.map((row) => row.id);
}

export async function listTeamMemberIds(
  q: Queryable,
  userId: number,
): Promise<number[]> {
  const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
  return result.rows.map((row) => row.id);
}

function selfClause(userId: number, paramIndex: number): ScopeClause {
  const ph = `$${paramIndex}`;
  return {
    sql: `(submitter_id = ${ph} OR claimer_id = ${ph} OR collaborator_id = ${ph})`,
    params: [userId],
  };
}

function memberClause(ids: number[], paramIndex: number): ScopeClause {
  const ph = `$${paramIndex}`;
  return {
    sql: `(submitter_id = ANY(${ph}::bigint[]) OR claimer_id = ANY(${ph}::bigint[]) OR collaborator_id = ANY(${ph}::bigint[]))`,
    params: [ids],
  };
}

export function buildContentScopeClause(
  ctx: ContentScopeContext,
  paramIndex = 1,
): ScopeClause {
  if (!Number.isInteger(paramIndex) || paramIndex < 1) {
    throw new Error(`非法占位符序号: ${paramIndex}`);
  }

  switch (ctx.scope) {
    case 'self':
    case 'related':
      return selfClause(ctx.userId, paramIndex);

    case 'group':
    case 'team': {
      const ids = ctx.memberIds ?? [];
      if (ids.length === 0) {
        // 成员集合为空时退化为 self，保证本人永远看得到自己提出或处理的需求
        return selfClause(ctx.userId, paramIndex);
      }
      return memberClause(ids, paramIndex);
    }

    case 'all':
      return { sql: 'TRUE', params: [] };

    default:
      return { sql: 'FALSE', params: [] };
  }
}

export function isDemandInContentScope(
  row: ContentDemandScopeRow,
  ctx: ContentScopeContext,
): boolean {
  const relatedIds = new Set<number>([row.submitter_id]);
  if (row.claimer_id !== null) relatedIds.add(row.claimer_id);
  if (row.collaborator_id !== null) relatedIds.add(row.collaborator_id);

  if (ctx.scope === 'all') return true;

  if (ctx.scope === 'self' || ctx.scope === 'related') {
    return relatedIds.has(ctx.userId);
  }

  const memberIds = ctx.memberIds ?? [];
  if (memberIds.length === 0) {
    return relatedIds.has(ctx.userId);
  }
  return [...relatedIds].some((id) => memberIds.includes(id));
}
