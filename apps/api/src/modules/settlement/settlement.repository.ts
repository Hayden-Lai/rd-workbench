import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';

export interface BatchRow {
  id: number;
  period_id: number;
  status: 'draft' | 'published';
  version: number;
  published_by: number | null;
  published_at: Date | null;
  created_at: Date;
}

export interface SettlementRow {
  id: number;
  batch_id: number;
  user_id: number;
  a_points: number;
  b_points: number;
  c_points: number;
  d_points: number;
  total_points: number;
  a_rate: number;
  a_share: number;
  feedback: string;
  kpi_raw: number;
  kpi_capped: number;
  kpi_score: number;
  rule_version_no: string;
  detail: Record<string, unknown>;
}

export interface PeriodRow {
  id: number;
  month: string;
  status: string;
}

export interface SettlementUserRow {
  id: number;
}

const BATCH_COLUMNS = `
  id, period_id, status, version, published_by, published_at, created_at
`;

const FIND_PERIOD_SQL = `
  SELECT id, month, status FROM period WHERE id = $1
`;

const FIND_PERIOD_BY_MONTH_SQL = `
  SELECT id, month, status FROM period WHERE month = $1
`;

const FIND_LATEST_BATCH_SQL = `
  SELECT ${BATCH_COLUMNS}
    FROM settlement_batch
   WHERE period_id = $1
   ORDER BY version DESC
   LIMIT 1
`;

const FIND_LATEST_PUBLISHED_SQL = `
  SELECT ${BATCH_COLUMNS}
    FROM settlement_batch
   WHERE period_id = $1
     AND status = 'published'
   ORDER BY version DESC
   LIMIT 1
`;

const CREATE_BATCH_SQL = `
  INSERT INTO settlement_batch (period_id, status, version, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $4)
  RETURNING ${BATCH_COLUMNS}
`;

const INSERT_ROW_SQL = `
  INSERT INTO settlement_row
    (batch_id, user_id, a_points, b_points, c_points, d_points, total_points,
     a_rate, a_share, feedback, kpi_raw, kpi_capped, kpi_score,
     rule_version_no, detail, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16, $16)
`;

const FIND_ROWS_SQL = `
  SELECT id, batch_id, user_id, a_points, b_points, c_points, d_points,
         total_points, a_rate, a_share, feedback, kpi_raw, kpi_capped,
         kpi_score, rule_version_no, detail
    FROM settlement_row
   WHERE batch_id = $1
   ORDER BY user_id
`;

const UPDATE_BATCH_STATUS_SQL = `
  UPDATE settlement_batch
     SET status = $2,
         published_by = $3,
         published_at = $4,
         updated_at = $5
   WHERE id = $1
`;

const UPDATE_PERIOD_STATUS_SQL = `
  UPDATE period SET status = $2, updated_at = $3 WHERE id = $1
`;

const UNACCEPTED_SAMPLED_SQL = `
  SELECT count(*)::int AS count
    FROM task t
   WHERE t.period_id = $1
     AND t.is_sampled = true
     AND NOT EXISTS (
           SELECT 1 FROM acceptance a
            WHERE a.task_id = t.id
              AND a.result IN ('pass', 'auto_pass')
         )
`;

const LIST_USERS_SQL = `
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN user_role ur ON ur.user_id = u.id
    JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND r.code <> 'sales_ops'
   ORDER BY u.id
`;

const RULE_VERSION_SQL = `
  SELECT version_no
    FROM rule_version
   WHERE status = 'active'
     AND effective_month <= $1
   ORDER BY effective_month DESC, version_no DESC
   LIMIT 1
`;

const ROW_BY_USER_SQL = `
  SELECT r.id, r.batch_id, r.user_id, r.a_points, r.b_points, r.c_points,
         r.d_points, r.total_points, r.a_rate, r.a_share, r.feedback,
         r.kpi_raw, r.kpi_capped, r.kpi_score, r.rule_version_no, r.detail
    FROM settlement_row r
    JOIN settlement_batch b ON b.id = r.batch_id
   WHERE b.period_id = $1
     AND b.status = 'published'
     AND r.user_id = $2
   ORDER BY b.version DESC
   LIMIT 1
`;

@Injectable()
export class SettlementRepository {
  async findPeriod(q: Queryable, periodId: number): Promise<PeriodRow | null> {
    const result = await q.query<PeriodRow>(FIND_PERIOD_SQL, [periodId]);
    return result.rows[0] ?? null;
  }

  async findPeriodByMonth(
    q: Queryable,
    month: string,
  ): Promise<PeriodRow | null> {
    const result = await q.query<PeriodRow>(FIND_PERIOD_BY_MONTH_SQL, [month]);
    return result.rows[0] ?? null;
  }

  async findLatestBatch(q: Queryable, periodId: number): Promise<BatchRow | null> {
    const result = await q.query<BatchRow>(FIND_LATEST_BATCH_SQL, [periodId]);
    return result.rows[0] ?? null;
  }

  async findLatestPublished(
    q: Queryable,
    periodId: number,
  ): Promise<BatchRow | null> {
    const result = await q.query<BatchRow>(FIND_LATEST_PUBLISHED_SQL, [periodId]);
    return result.rows[0] ?? null;
  }

  async createBatch(
    q: Queryable,
    periodId: number,
    status: 'draft',
    version: number,
    now: Date,
  ): Promise<BatchRow> {
    const result = await q.query<BatchRow>(CREATE_BATCH_SQL, [
      periodId,
      status,
      version,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建结算批次失败');
    }
    return row;
  }

  async createRows(
    q: Queryable,
    batchId: number,
    rows: Omit<SettlementRow, 'id' | 'batch_id'>[],
    now: Date,
  ): Promise<void> {
    for (const row of rows) {
      await q.query(INSERT_ROW_SQL, [
        batchId,
        row.user_id,
        row.a_points,
        row.b_points,
        row.c_points,
        row.d_points,
        row.total_points,
        row.a_rate,
        row.a_share,
        row.feedback,
        row.kpi_raw,
        row.kpi_capped,
        row.kpi_score,
        row.rule_version_no,
        JSON.stringify(row.detail),
        now,
      ]);
    }
  }

  async findRows(q: Queryable, batchId: number): Promise<SettlementRow[]> {
    const result = await q.query<SettlementRow>(FIND_ROWS_SQL, [batchId]);
    return result.rows;
  }

  async updateBatchStatus(
    q: Queryable,
    batchId: number,
    status: 'draft' | 'published',
    publishedBy: number | null,
    publishedAt: Date | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_BATCH_STATUS_SQL, [
      batchId,
      status,
      publishedBy,
      publishedAt,
      now,
    ]);
  }

  async updatePeriodStatus(
    q: Queryable,
    periodId: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PERIOD_STATUS_SQL, [periodId, status, now]);
  }

  async countUnacceptedSampled(
    q: Queryable,
    periodId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(UNACCEPTED_SAMPLED_SQL, [
      periodId,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async listUsers(q: Queryable): Promise<SettlementUserRow[]> {
    const result = await q.query<SettlementUserRow>(LIST_USERS_SQL);
    return result.rows;
  }

  async findRuleVersionNo(q: Queryable, month: string): Promise<string> {
    const result = await q.query<{ version_no: number }>(RULE_VERSION_SQL, [
      month,
    ]);
    return String(result.rows[0]?.version_no ?? 1);
  }

  async findPublishedRowByUser(
    q: Queryable,
    periodId: number,
    userId: number,
  ): Promise<SettlementRow | null> {
    const result = await q.query<SettlementRow>(ROW_BY_USER_SQL, [
      periodId,
      userId,
    ]);
    return result.rows[0] ?? null;
  }
}
