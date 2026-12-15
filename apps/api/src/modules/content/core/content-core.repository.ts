import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildContentScopeClause,
  type ContentScopeContext,
} from '../content-scope';

export interface ContentDemandRow {
  id: number;
  demand_no: string;
  title: string;
  audience: string | null;
  expected_at: string | null;
  kind: string;
  refs: string | null;
  format: string | null;
  submitter_id: number;
  status: string;
  reviewer_id: number | null;
  claimer_id: number | null;
  collaborator_id: number | null;
  task_id: number | null;
  review_result: string | null;
  review_reason: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

export interface ContentEventRow {
  id: number;
  demand_id: number;
  from_status: string | null;
  to_status: string;
  actor_id: number;
  comment: string | null;
  created_at: Date;
}

const COLUMNS = `
  id, demand_no, title, audience, expected_at, kind, refs, format,
  submitter_id, status, reviewer_id, claimer_id, collaborator_id, task_id,
  review_result, review_reason, version, created_at, updated_at
`;

const INSERT_SQL = `
  INSERT INTO content_demand
    (demand_no, title, audience, expected_at, kind, refs, format,
     submitter_id, status, version, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SUBMITTED', 1, $9, $9)
  ON CONFLICT (demand_no) DO NOTHING
  RETURNING ${COLUMNS}
`;

const FIND_SQL = `SELECT ${COLUMNS} FROM content_demand WHERE id = $1`;

const LIST_BASE = `SELECT ${COLUMNS} FROM content_demand`;

const UPDATE_SQL = `
  UPDATE content_demand
     SET title = COALESCE($2, title),
         audience = COALESCE($3, audience),
         expected_at = COALESCE($4, expected_at),
         kind = COALESCE($5, kind),
         refs = COALESCE($6, refs),
         format = COALESCE($7, format),
         version = version + 1,
         updated_at = $8
   WHERE id = $1
   RETURNING ${COLUMNS}
`;

const UPDATE_STATUS_SQL = `
  UPDATE content_demand
     SET status = $2,
         reviewer_id = COALESCE($3, reviewer_id),
         review_result = COALESCE($4, review_result),
         review_reason = COALESCE($5, review_reason),
         version = version + 1,
         updated_at = $6
   WHERE id = $1
   RETURNING ${COLUMNS}
`;

const INSERT_EVENT_SQL = `
  INSERT INTO content_demand_event
    (demand_id, from_status, to_status, actor_id, comment, created_at)
  VALUES ($1, $2, $3, $4, $5, $6)
  RETURNING id, demand_id, from_status, to_status, actor_id, comment, created_at
`;

const LIST_EVENTS_SQL = `
  SELECT id, demand_id, from_status, to_status, actor_id, comment, created_at
    FROM content_demand_event
   WHERE demand_id = $1
   ORDER BY created_at ASC, id ASC
`;

const DELETE_SQL = `DELETE FROM content_demand WHERE id = $1`;

@Injectable()
export class ContentCoreRepository {
  async create(
    q: Queryable,
    input: {
      demandNo: string;
      title: string;
      audience: string;
      expectedAt: string;
      kind: string;
      refs: string;
      format: string;
      submitterId: number;
      now: Date;
    },
  ): Promise<ContentDemandRow | null> {
    const result = await q.query<ContentDemandRow>(INSERT_SQL, [
      input.demandNo,
      input.title,
      input.audience,
      input.expectedAt,
      input.kind,
      input.refs,
      input.format,
      input.submitterId,
      input.now,
    ]);
    return result.rows[0] ?? null;
  }

  async findById(q: Queryable, id: number): Promise<ContentDemandRow | null> {
    const result = await q.query<ContentDemandRow>(FIND_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findByIdVisible(
    q: Queryable,
    id: number,
    ctx: ContentScopeContext,
    opts: { allowSubmittedReview?: boolean; allowPoolView?: boolean } = {},
  ): Promise<ContentDemandRow | null> {
    const scope = buildContentScopeClause(ctx, 2);
    const exceptions: string[] = [];
    if (opts.allowSubmittedReview && ctx.scope !== 'self') {
      exceptions.push(`status = 'SUBMITTED'`);
    }
    if (opts.allowPoolView && ctx.hasPoolView) {
      exceptions.push(`status = 'POOLED'`);
    }
    const visibility =
      exceptions.length > 0
        ? `(${scope.sql} OR ${exceptions.join(' OR ')})`
        : scope.sql;
    const sql = `SELECT ${COLUMNS} FROM content_demand WHERE id = $1 AND ${visibility}`;
    const result = await q.query<ContentDemandRow>(sql, [id, ...scope.params]);
    return result.rows[0] ?? null;
  }

  async list(
    q: Queryable,
    ctx: ContentScopeContext,
    filter: {
      page: number;
      pageSize: number;
      status?: string;
      kind?: string;
      submitter?: number;
      allowSubmittedReview?: boolean;
    },
  ): Promise<{ items: ContentDemandRow[]; total: number }> {
    const scope = buildContentScopeClause(ctx, 1);
    const exceptions: string[] = [];
    if (ctx.hasPoolView) {
      exceptions.push(`status = 'POOLED'`);
    }
    if (filter.allowSubmittedReview && ctx.scope !== 'self') {
      exceptions.push(`status = 'SUBMITTED'`);
    }
    const baseCondition =
      exceptions.length > 0
        ? `(${scope.sql} OR ${exceptions.join(' OR ')})`
        : scope.sql;
    const conditions = [baseCondition];
    const params: unknown[] = [...scope.params];
    if (filter.status) {
      conditions.push(`status = $${params.push(filter.status)}`);
    }
    if (filter.kind) {
      conditions.push(`kind = $${params.push(filter.kind)}`);
    }
    if (filter.submitter !== undefined) {
      conditions.push(`submitter_id = $${params.push(filter.submitter)}`);
    }
    const count = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM content_demand WHERE ${conditions.join(' AND ')}`,
      [...params],
    );
    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const items = await q.query<ContentDemandRow>(
      `${LIST_BASE}
        WHERE ${conditions.join(' AND ')}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return { items: items.rows, total: count.rows[0]?.count ?? 0 };
  }

  async update(
    q: Queryable,
    id: number,
    data: {
      title?: string;
      audience?: string;
      expectedAt?: string;
      kind?: string;
      refs?: string;
      format?: string;
    },
    now: Date,
  ): Promise<ContentDemandRow | null> {
    const result = await q.query<ContentDemandRow>(UPDATE_SQL, [
      id,
      data.title ?? null,
      data.audience ?? null,
      data.expectedAt ?? null,
      data.kind ?? null,
      data.refs ?? null,
      data.format ?? null,
      now,
    ]);
    return result.rows[0] ?? null;
  }

  async updateStatus(
    q: Queryable,
    id: number,
    input: {
      status: string;
      reviewerId: number | null;
      reviewResult: string | null;
      reviewReason: string | null;
      now: Date;
    },
  ): Promise<ContentDemandRow | null> {
    const result = await q.query<ContentDemandRow>(UPDATE_STATUS_SQL, [
      id,
      input.status,
      input.reviewerId,
      input.reviewResult,
      input.reviewReason,
      input.now,
    ]);
    return result.rows[0] ?? null;
  }

  async insertEvent(
    q: Queryable,
    input: {
      demandId: number;
      fromStatus: string | null;
      toStatus: string;
      actorId: number;
      comment: string | null;
      now: Date;
    },
  ): Promise<ContentEventRow> {
    const result = await q.query<ContentEventRow>(INSERT_EVENT_SQL, [
      input.demandId,
      input.fromStatus,
      input.toStatus,
      input.actorId,
      input.comment,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) throw new Error('写入内容需求事件失败');
    return row;
  }

  async listEvents(q: Queryable, demandId: number): Promise<ContentEventRow[]> {
    const result = await q.query<ContentEventRow>(LIST_EVENTS_SQL, [demandId]);
    return result.rows;
  }

  async remove(q: Queryable, id: number): Promise<void> {
    await q.query(DELETE_SQL, [id]);
  }
}
