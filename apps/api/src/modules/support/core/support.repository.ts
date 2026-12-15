import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import { buildScopeClause, type ScopeContext } from '../../rbac/scope';

export interface SupportTicketListRow extends SupportTicketRow {
  submitter_name: string | null;
}

export interface SupportTicketRow {
  id: number;
  ticket_no: string;
  customer: string;
  model: string | null;
  fw_version: string | null;
  issue: string;
  repro: string | null;
  expected_at: string | null;
  contact: string | null;
  submitter_id: number;
  priority: string;
  tier: string;
  tier_status: string | null;
  status: string;
  assignee_id: number | null;
  root_cause: string | null;
  action: string | null;
  verification: string | null;
  is_internal: boolean;
  is_duplicate: boolean;
  confirmed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface SupportEventRow {
  id: number;
  ticket_id: number;
  from_status: string | null;
  to_status: string;
  actor_id: number;
  comment: string | null;
  created_at: Date;
}

const TICKET_COLUMNS = `
  id, ticket_no, customer, model, fw_version, issue, repro, expected_at,
  contact, submitter_id, priority, tier, tier_status, status, assignee_id, root_cause,
  action, verification, is_internal, is_duplicate, confirmed_at, created_at, updated_at
`;

const INSERT_TICKET_SQL = `
  INSERT INTO support_ticket
    (ticket_no, customer, model, fw_version, issue, repro, expected_at, contact,
     submitter_id, priority, tier, status, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PENDING_EVAL', $12, $12)
  ON CONFLICT (ticket_no) DO NOTHING
  RETURNING ${TICKET_COLUMNS}
`;

const FIND_TICKET_SQL = `
  SELECT ${TICKET_COLUMNS} FROM support_ticket WHERE id = $1
`;

const LIST_TICKET_COLUMNS = TICKET_COLUMNS.split(',')
  .map((column) => `t.${column.trim()}`)
  .join(', ');

const LIST_TICKETS_BASE = `
  SELECT ${LIST_TICKET_COLUMNS}, u.display_name AS submitter_name
    FROM support_ticket t
    LEFT JOIN app_user u ON u.id = t.submitter_id
`;

const UPDATE_TICKET_SQL = `
  UPDATE support_ticket
     SET customer = COALESCE($2, customer),
         model = COALESCE($3, model),
         fw_version = COALESCE($4, fw_version),
         issue = COALESCE($5, issue),
         repro = COALESCE($6, repro),
         expected_at = COALESCE($7, expected_at),
         contact = COALESCE($8, contact),
         priority = COALESCE($9, priority),
         tier = COALESCE($10, tier),
         updated_at = $11
   WHERE id = $1
   RETURNING ${TICKET_COLUMNS}
`;

const UPDATE_STATUS_SQL = `
  UPDATE support_ticket
     SET status = $2,
         assignee_id = COALESCE($3, assignee_id),
         updated_at = $4
   WHERE id = $1
   RETURNING ${TICKET_COLUMNS}
`;

const INSERT_EVENT_SQL = `
  INSERT INTO support_ticket_event
    (ticket_id, from_status, to_status, actor_id, comment, created_at)
  VALUES ($1, $2, $3, $4, $5, $6)
  RETURNING id, ticket_id, from_status, to_status, actor_id, comment, created_at
`;

const LIST_EVENTS_SQL = `
  SELECT id, ticket_id, from_status, to_status, actor_id, comment, created_at
    FROM support_ticket_event
   WHERE ticket_id = $1
   ORDER BY created_at ASC, id ASC
`;

const LAST_EVENT_TO_SQL = `
  SELECT created_at
    FROM support_ticket_event
   WHERE ticket_id = $1 AND to_status = $2
   ORDER BY created_at DESC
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

const SCOPE = {
  ownerCol: 't.submitter_id',
  groupCol: 't.submitter_id',
  teamCol: 't.submitter_id',
};

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

@Injectable()
export class SupportRepository {
  async createTicket(
    q: Queryable,
    input: {
      ticketNo: string;
      customer: string;
      model: string;
      fwVersion: string;
      issue: string;
      repro: string;
      expectedAt: string;
      contact: string;
      submitterId: number;
      priority: string;
      tier: string;
      now: Date;
    },
  ): Promise<SupportTicketRow | null> {
    const result = await q.query<SupportTicketRow>(INSERT_TICKET_SQL, [
      input.ticketNo,
      input.customer,
      input.model,
      input.fwVersion,
      input.issue,
      input.repro,
      input.expectedAt,
      input.contact,
      input.submitterId,
      input.priority,
      input.tier,
      input.now,
    ]);
    return result.rows[0] ?? null;
  }

  async findById(q: Queryable, id: number): Promise<SupportTicketRow | null> {
    const result = await q.query<SupportTicketRow>(FIND_TICKET_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async list(
    q: Queryable,
    ctx: ScopeContext,
    filter: {
      page: number;
      pageSize: number;
      status?: string;
      submitterId?: number;
      includeAssigneeAndPool?: boolean;
      keyword?: string;
      priority?: string;
      tier?: string;
    },
  ): Promise<{ items: SupportTicketListRow[]; total: number }> {
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (filter.includeAssigneeAndPool) {
      const submitterColumns = {
        ownerCol: 't.submitter_id',
        groupCol: 't.submitter_id',
        teamCol: 't.submitter_id',
      };
      const assigneeColumns = {
        ownerCol: 't.assignee_id',
        groupCol: 't.assignee_id',
        teamCol: 't.assignee_id',
      };
      const submitterScope = buildScopeClause(
        ctx,
        submitterColumns,
        params.length + 1,
      );
      params.push(...submitterScope.params);
      const assigneeScope = buildScopeClause(
        ctx,
        assigneeColumns,
        params.length + 1,
      );
      params.push(...assigneeScope.params);
      conditions.push(
        `(${submitterScope.sql} OR ${assigneeScope.sql} OR (t.assignee_id IS NULL AND t.status NOT IN ('CLOSED', 'VOID')))`,
      );
    } else {
      const scope = buildScopeClause(ctx, SCOPE, params.length + 1);
      params.push(...scope.params);
      conditions.push(scope.sql);
    }

    if (filter.submitterId !== undefined) {
      conditions.push(`t.submitter_id = $${params.push(filter.submitterId)}`);
    }
    if (filter.status) {
      conditions.push(`t.status = $${params.push(filter.status)}`);
    }
    if (filter.priority) {
      conditions.push(`t.priority = $${params.push(filter.priority)}`);
    }
    if (filter.tier) {
      conditions.push(`t.tier = $${params.push(filter.tier)}`);
    }
    if (filter.keyword) {
      const pattern = `%${escapeLike(filter.keyword)}%`;
      const index = params.push(pattern);
      conditions.push(
        `(t.ticket_no ILIKE $${index} ESCAPE '\\' OR t.customer ILIKE $${index} ESCAPE '\\' OR t.model ILIKE $${index} ESCAPE '\\' OR t.issue ILIKE $${index} ESCAPE '\\')`,
      );
    }

    const where = conditions.join(' AND ');
    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM support_ticket t WHERE ${where}`,
      [...params],
    );
    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;
    const itemsResult = await q.query<SupportTicketListRow>(
      `${LIST_TICKETS_BASE}
        WHERE ${where}
        ORDER BY t.created_at DESC, t.id DESC
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async updateTicket(
    q: Queryable,
    id: number,
    data: {
      customer?: string;
      model?: string;
      fw_version?: string;
      issue?: string;
      repro?: string;
      expected_at?: string;
      contact?: string;
      priority?: string;
      tier?: string;
    },
    now: Date,
  ): Promise<SupportTicketRow | null> {
    const result = await q.query<SupportTicketRow>(UPDATE_TICKET_SQL, [
      id,
      data.customer ?? null,
      data.model ?? null,
      data.fw_version ?? null,
      data.issue ?? null,
      data.repro ?? null,
      data.expected_at ?? null,
      data.contact ?? null,
      data.priority ?? null,
      data.tier ?? null,
      now,
    ]);
    return result.rows[0] ?? null;
  }

  async updateStatus(
    q: Queryable,
    id: number,
    status: string,
    assigneeId: number | null,
    now: Date,
  ): Promise<SupportTicketRow | null> {
    const result = await q.query<SupportTicketRow>(UPDATE_STATUS_SQL, [
      id,
      status,
      assigneeId,
      now,
    ]);
    return result.rows[0] ?? null;
  }

  async insertEvent(
    q: Queryable,
    input: {
      ticketId: number;
      fromStatus: string | null;
      toStatus: string;
      actorId: number;
      comment: string | null;
      now: Date;
    },
  ): Promise<SupportEventRow> {
    const result = await q.query<SupportEventRow>(INSERT_EVENT_SQL, [
      input.ticketId,
      input.fromStatus,
      input.toStatus,
      input.actorId,
      input.comment,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('写入支持单事件失败');
    }
    return row;
  }

  async listEvents(q: Queryable, ticketId: number): Promise<SupportEventRow[]> {
    const result = await q.query<SupportEventRow>(LIST_EVENTS_SQL, [ticketId]);
    return result.rows;
  }

  async findLastEventTo(
    q: Queryable,
    ticketId: number,
    status: string,
  ): Promise<Date | null> {
    const result = await q.query<{ created_at: Date }>(LAST_EVENT_TO_SQL, [
      ticketId,
      status,
    ]);
    return result.rows[0]?.created_at ?? null;
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }
}
