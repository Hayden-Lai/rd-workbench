import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';

export type AcceptanceMode = 'full' | 'sample';

export interface WorkTypeRecord {
  id: number;
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: AcceptanceMode;
  is_system: boolean;
  is_active: boolean;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface WorkTypeListFilter {
  category?: string;
  isActive?: boolean;
  page: number;
  pageSize: number;
}

export interface WorkTypeCreateInput {
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: AcceptanceMode;
}

export interface WorkTypeUpdateInput {
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: AcceptanceMode;
}

const WORK_TYPE_COLUMNS = `
  id,
  code,
  category,
  name,
  fixed_points,
  default_days,
  accept_mode,
  is_system,
  is_active,
  NULL::text AS description,
  created_at,
  updated_at
`;

const SELECT_BY_ID_SQL = `
  SELECT ${WORK_TYPE_COLUMNS}
    FROM work_type
   WHERE id = $1
`;

const SELECT_BY_CODE_SQL = `
  SELECT ${WORK_TYPE_COLUMNS}
    FROM work_type
   WHERE code = $1
`;

const LIST_WHERE_SQL = `
  WHERE ($1::text IS NULL OR category = $1)
    AND ($2::boolean IS NULL OR is_active = $2)
`;

const LIST_SQL = `
  SELECT ${WORK_TYPE_COLUMNS}
    FROM work_type
  ${LIST_WHERE_SQL}
  ORDER BY code ASC
  LIMIT $3
  OFFSET $4
`;

const COUNT_SQL = `
  SELECT COUNT(*)::int AS total
    FROM work_type
  ${LIST_WHERE_SQL}
`;

const LIST_ACTIVE_OPTIONS_SQL = `
  SELECT wt.id,
         wt.code,
         wt.category,
         wt.name,
         wt.fixed_points,
         wt.default_days,
         wt.accept_mode,
         COALESCE(dt.deliverables, '[]'::jsonb) AS deliverables,
         COALESCE(dt.criteria, '[]'::jsonb) AS criteria,
         COALESCE(dt.evidence_req, '[]'::jsonb) AS evidence_req
    FROM work_type wt
    LEFT JOIN LATERAL (
      SELECT dt.deliverables,
             dt.criteria,
             dt.evidence_req
        FROM dod_template dt
       WHERE dt.work_type_code = wt.code
       ORDER BY dt.is_default DESC, dt.id ASC
       LIMIT 1
    ) dt ON true
   WHERE wt.is_active = true
   ORDER BY wt.code ASC
`;

const INSERT_SQL = `
  INSERT INTO work_type
    (code, category, name, fixed_points, default_days, accept_mode, is_system, is_active)
  VALUES
    ($1, $2, $3, $4, $5, $6, false, true)
  RETURNING ${WORK_TYPE_COLUMNS}
`;

const UPDATE_SQL = `
  UPDATE work_type
     SET code = $2,
         category = $3,
         name = $4,
         fixed_points = $5,
         default_days = $6,
         accept_mode = $7,
         updated_at = $8
   WHERE id = $1
  RETURNING ${WORK_TYPE_COLUMNS}
`;

const SET_ACTIVE_SQL = `
  UPDATE work_type
     SET is_active = $2,
         updated_at = $3
   WHERE id = $1
  RETURNING ${WORK_TYPE_COLUMNS}
`;

const DELETE_SQL = 'DELETE FROM work_type WHERE id = $1';

const COUNT_TASK_REFS_SQL = `
  SELECT COUNT(*)::int AS total
    FROM task
   WHERE work_type_code = (SELECT code FROM work_type WHERE id = $1)
`;

export interface WorkTypeOptionRecord {
  id: number;
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: AcceptanceMode;
  deliverables: string[];
  criteria: string[];
  evidence_req: string[];
}

@Injectable()
export class WorkTypesRepository {
  async list(
    q: Queryable,
    filter: WorkTypeListFilter,
  ): Promise<{ items: WorkTypeRecord[]; total: number }> {
    const category = filter.category ?? null;
    const isActive = filter.isActive ?? null;
    const pageSize = filter.pageSize;
    const offset = (filter.page - 1) * pageSize;

    const [itemsResult, countResult] = await Promise.all([
      q.query<WorkTypeRecord>(LIST_SQL, [category, isActive, pageSize, offset]),
      q.query<{ total: number }>(COUNT_SQL, [category, isActive]),
    ]);

    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.total ?? 0,
    };
  }

  async listActiveOptions(q: Queryable): Promise<WorkTypeOptionRecord[]> {
    const result = await q.query<WorkTypeOptionRecord>(LIST_ACTIVE_OPTIONS_SQL);
    return result.rows;
  }

  async findById(q: Queryable, id: number): Promise<WorkTypeRecord | null> {
    const result = await q.query<WorkTypeRecord>(SELECT_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findByCode(q: Queryable, code: string): Promise<WorkTypeRecord | null> {
    const result = await q.query<WorkTypeRecord>(SELECT_BY_CODE_SQL, [code]);
    return result.rows[0] ?? null;
  }

  async create(q: Queryable, data: WorkTypeCreateInput): Promise<WorkTypeRecord> {
    const result = await q.query<WorkTypeRecord>(INSERT_SQL, [
      data.code,
      data.category,
      data.name,
      data.fixed_points,
      data.default_days,
      data.accept_mode,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建工作类型失败');
    }
    return row;
  }

  async update(
    q: Queryable,
    id: number,
    data: WorkTypeUpdateInput,
    now: Date,
  ): Promise<WorkTypeRecord> {
    const result = await q.query<WorkTypeRecord>(UPDATE_SQL, [
      id,
      data.code,
      data.category,
      data.name,
      data.fixed_points,
      data.default_days,
      data.accept_mode,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新工作类型失败');
    }
    return row;
  }

  async setActive(
    q: Queryable,
    id: number,
    isActive: boolean,
    now: Date,
  ): Promise<WorkTypeRecord> {
    const result = await q.query<WorkTypeRecord>(SET_ACTIVE_SQL, [
      id,
      isActive,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新工作类型状态失败');
    }
    return row;
  }

  async delete(q: Queryable, id: number): Promise<void> {
    await q.query(DELETE_SQL, [id]);
  }

  async countTaskRefs(q: Queryable, id: number): Promise<number> {
    const result = await q.query<{ total: number }>(COUNT_TASK_REFS_SQL, [id]);
    return result.rows[0]?.total ?? 0;
  }
}
