import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface EvidenceTaskRow {
  id: number;
  owner_id: number;
  category: string;
  source_type: string | null;
  status: string;
  period_month: string;
}

export interface EvidenceRow {
  id: number;
  task_id: number;
  version: number;
  text: string;
  links: string[];
  attachment_ids: string[];
  submitted_at: Date;
  is_late: boolean;
}

const FIND_TASK_SQL = `
  SELECT t.id,
         t.owner_id,
         t.category,
         t.source_type,
         t.status,
         p.month AS period_month
    FROM task t
    JOIN period p ON p.id = t.period_id
   WHERE t.id = $1
`;

const MAX_VERSION_SQL = `
  SELECT COALESCE(MAX(version), 0) + 1 AS next_version
    FROM task_evidence
   WHERE task_id = $1
`;

const INSERT_EVIDENCE_SQL = `
  INSERT INTO task_evidence
    (task_id, version, text, links, attachment_ids, submitted_at, is_late,
     created_at, updated_at)
  VALUES
    ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $6, $6)
  RETURNING id, task_id, version, text, links, attachment_ids, submitted_at, is_late
`;

const UPDATE_TASK_STATUS_SQL = `
  UPDATE task
     SET status = $2,
         updated_at = $3
   WHERE id = $1
`;

const LIST_EVIDENCE_SQL = `
  SELECT id, task_id, version, text, links, attachment_ids, submitted_at, is_late
    FROM task_evidence
   WHERE task_id = $1
   ORDER BY version DESC
`;

const FIND_EVIDENCE_VERSION_SQL = `
  SELECT id, task_id, version, text, links, attachment_ids, submitted_at, is_late
    FROM task_evidence
   WHERE task_id = $1
     AND version = $2
`;

/**
 * 证据读取的范围口径与验收队列 acceptance.repository 完全一致：
 * group/team 范围都是对任务负责人（t.owner_id）做 = ANY(ids) 过滤。
 * 不自行发明新的字段映射。
 */
function evidenceScopeColumns() {
  return {
    ownerCol: 't.owner_id',
    groupCol: 't.owner_id',
    teamCol: 't.owner_id',
  };
}

@Injectable()
export class EvidenceRepository {
  async findTask(q: Queryable, taskId: number): Promise<EvidenceTaskRow | null> {
    const result = await q.query<EvidenceTaskRow>(FIND_TASK_SQL, [taskId]);
    return result.rows[0] ?? null;
  }

  async findTaskInScope(
    q: Queryable,
    taskId: number,
    ctx: ScopeContext,
  ): Promise<EvidenceTaskRow | null> {
    const scope = buildScopeClause(ctx, evidenceScopeColumns(), 2);
    const result = await q.query<EvidenceTaskRow>(
      `${FIND_TASK_SQL} AND ${scope.sql}`,
      [taskId, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async lockTask(q: Queryable, taskId: number): Promise<void> {
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      `evidence:${taskId}`,
    ]);
  }

  async nextVersion(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ next_version: number }>(MAX_VERSION_SQL, [
      taskId,
    ]);
    return result.rows[0]?.next_version ?? 1;
  }

  async insertEvidence(
    q: Queryable,
    input: {
      taskId: number;
      version: number;
      text: string;
      links: string[];
      attachmentIds: string[];
      now: Date;
      isLate: boolean;
    },
  ): Promise<EvidenceRow> {
    const result = await q.query<EvidenceRow>(INSERT_EVIDENCE_SQL, [
      input.taskId,
      input.version,
      input.text,
      JSON.stringify(input.links),
      JSON.stringify(input.attachmentIds),
      input.now,
      input.isLate,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('写入证据失败');
    }
    return row;
  }

  async updateTaskStatus(
    q: Queryable,
    taskId: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_SQL, [taskId, status, now]);
  }

  async listEvidence(q: Queryable, taskId: number): Promise<EvidenceRow[]> {
    const result = await q.query<EvidenceRow>(LIST_EVIDENCE_SQL, [taskId]);
    return result.rows;
  }

  async findVersion(
    q: Queryable,
    taskId: number,
    version: number,
  ): Promise<EvidenceRow | null> {
    const result = await q.query<EvidenceRow>(FIND_EVIDENCE_VERSION_SQL, [
      taskId,
      version,
    ]);
    return result.rows[0] ?? null;
  }
}
