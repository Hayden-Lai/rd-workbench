import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';

export interface PeriodRow {
  id: number;
  month: string;
  status: string;
}

export interface EnsurePeriodResult extends PeriodRow {
  created: boolean;
}

const ENSURE_PERIOD_SQL = `
  INSERT INTO period (month, status)
  VALUES ($1, 'active')
  ON CONFLICT (month) DO NOTHING
  RETURNING id, month, status
`;

const SELECT_PERIOD_BY_MONTH_SQL = `
  SELECT id, month, status
    FROM period
   WHERE month = $1
   LIMIT 1
`;

/**
 * 幂等创建期间行；repository 是唯一写 period SQL 的地方。
 * 首次创建返回 created=true；已存在返回现有行，created=false。
 */
export async function ensurePeriodRow(
  q: Queryable,
  month: string,
): Promise<EnsurePeriodResult> {
  const inserted = await q.query<PeriodRow>(ENSURE_PERIOD_SQL, [month]);
  const insertedRow = inserted.rows[0];
  if (insertedRow) {
    return { ...insertedRow, created: true };
  }

  const selected = await q.query<PeriodRow>(SELECT_PERIOD_BY_MONTH_SQL, [month]);
  const existing = selected.rows[0];
  if (!existing) {
    throw new Error('期间创建失败');
  }

  return { ...existing, created: false };
}

@Injectable()
export class PeriodRepository {
  async ensurePeriodRow(
    q: Queryable,
    month: string,
  ): Promise<EnsurePeriodResult> {
    return ensurePeriodRow(q, month);
  }

  async findByMonth(q: Queryable, month: string): Promise<PeriodRow | null> {
    const result = await q.query<PeriodRow>(SELECT_PERIOD_BY_MONTH_SQL, [month]);
    return result.rows[0] ?? null;
  }
}
