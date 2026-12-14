import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface AppealRow {
  id: number;
  type: string;
  applicant_id: number;
  target: Record<string, unknown>;
  reason: string | null;
  status: string;
  handler_id: number | null;
  result: string | null;
  escalated: boolean;
  created_at: Date;
  updated_at: Date;
  decided_at: Date | null;
}

export interface AppealListItem extends AppealRow {
  applicant_name: string;
}

const APPEAL_COLUMNS = `
  a.id, a.type, a.applicant_id, a.target, a.reason, a.status,
  a.handler_id, a.result, a.escalated, a.created_at, a.updated_at,
  a.decided_at
`;

const FIND_BATCH_SQL = `
  SELECT id, period_id, published_at
    FROM settlement_batch
   WHERE period_id = $1
     AND status = 'published'
   ORDER BY version DESC
   LIMIT 1
`;

const FIND_PERIOD_SQL = `
  SELECT id, month FROM period WHERE id = $1
`;

const INSERT_APPEAL_SQL = `
  INSERT INTO appeal AS a
    (type, applicant_id, target, reason, status, escalated, created_at, updated_at)
  VALUES
    ($1, $2, $3::jsonb, $4, 'open', false, $5, $5)
  RETURNING ${APPEAL_COLUMNS}
`;

const FIND_APPEAL_SQL = `
  SELECT ${APPEAL_COLUMNS}
    FROM appeal a
   WHERE a.id = $1
`;

const UPDATE_APPEAL_SQL = `
  UPDATE appeal
     SET status = $2,
         handler_id = $3,
         result = $4,
         escalated = $5,
         updated_at = $6,
         decided_at = CASE WHEN $2::text IN ('resolved','closed') THEN $6::timestamptz ELSE decided_at END
   WHERE id = $1
`;

const LIST_APPEALS_BASE = `
  SELECT ${APPEAL_COLUMNS}, u.display_name AS applicant_name
    FROM appeal a
    JOIN app_user u ON u.id = a.applicant_id
`;

const RULE_PARAM_SQL = `
  SELECT value
    FROM rule_param
   WHERE key = $1
     AND effective_month <= $2
   ORDER BY effective_month DESC
   LIMIT 1
`;

const ROLE_CODES_SQL = `
  SELECT DISTINCT r.code
    FROM (
           SELECT ur.role_id FROM user_role ur WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id FROM app_user au
            WHERE au.id = $1 AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id
   WHERE r.is_active = true
`;

@Injectable()
export class AppealsRepository {
  async findPublishedBatch(
    q: Queryable,
    periodId: number,
  ): Promise<{ id: number; published_at: Date | null } | null> {
    const result = await q.query<{ id: number; published_at: Date | null }>(
      FIND_BATCH_SQL,
      [periodId],
    );
    return result.rows[0] ?? null;
  }

  async findPeriod(
    q: Queryable,
    periodId: number,
  ): Promise<{ id: number; month: string } | null> {
    const result = await q.query<{ id: number; month: string }>(FIND_PERIOD_SQL, [
      periodId,
    ]);
    return result.rows[0] ?? null;
  }

  async createAppeal(
    q: Queryable,
    input: {
      type: string;
      applicantId: number;
      target: unknown;
      reason: string;
      now: Date;
    },
  ): Promise<AppealRow> {
    const result = await q.query<AppealRow>(INSERT_APPEAL_SQL, [
      input.type,
      input.applicantId,
      JSON.stringify(input.target),
      input.reason,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建申诉失败');
    }
    return row;
  }

  async findById(q: Queryable, id: number): Promise<AppealRow | null> {
    const result = await q.query<AppealRow>(FIND_APPEAL_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateAppeal(
    q: Queryable,
    id: number,
    status: string,
    handlerId: number | null,
    result: string,
    escalated: boolean,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_APPEAL_SQL, [
      id,
      status,
      handlerId,
      result,
      escalated,
      now,
    ]);
  }

  async list(
    q: Queryable,
    ctx: ScopeContext,
    filter: { status?: string; page: number; pageSize: number },
  ): Promise<{ items: AppealListItem[]; total: number }> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 'a.applicant_id',
        groupCol: 'a.applicant_id',
        teamCol: 'a.applicant_id',
      },
      1,
    );
    const params: unknown[] = [...scope.params];
    const conditions = [scope.sql];
    if (filter.status) {
      conditions.push(`a.status = $${params.push(filter.status)}`);
    }

    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM appeal a WHERE ${conditions.join(' AND ')}`,
      [...params],
    );
    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;
    const itemsResult = await q.query<AppealListItem>(
      `${LIST_APPEALS_BASE}
        WHERE ${conditions.join(' AND ')}
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async findRuleParam(
    q: Queryable,
    key: string,
    month: string,
  ): Promise<unknown> {
    const result = await q.query<{ value: unknown }>(RULE_PARAM_SQL, [
      key,
      month,
    ]);
    return result.rows[0]?.value ?? null;
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }
}
