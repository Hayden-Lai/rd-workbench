import { Injectable } from '@nestjs/common';
import type { Queryable } from '../../db/types';

export type CalendarKind = 'work' | 'rest' | 'adjust_work';

export interface CalendarDayRecord {
  day: string;
  kind: CalendarKind;
  note: string | null;
}

export interface CalendarDayInput {
  day: string;
  kind: CalendarKind;
  note: string | null;
}

const COUNT_BY_YEAR_SQL = `
  SELECT count(*)::int AS count
    FROM calendar_day
   WHERE day >= $1
     AND day <= $2
`;

const SELECT_MONTH_DAYS_SQL = `
  SELECT day, kind, note
    FROM calendar_day
   WHERE day >= $1
     AND day < $2
   ORDER BY day
`;

const SELECT_MAX_DAY_BY_MONTH_SQL = `
  SELECT MAX(day)::text AS max_day
    FROM calendar_day
   WHERE day >= $1
     AND day < $2
`;

const SELECT_DAY_ONE_SQL = `
  SELECT day, kind, note
    FROM calendar_day
   WHERE day = $1
`;

const UPSERT_DAY_SQL = `
  INSERT INTO calendar_day (day, kind, note, updated_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (day) DO UPDATE
    SET kind = EXCLUDED.kind,
        note = EXCLUDED.note,
        updated_at = EXCLUDED.updated_at
  RETURNING day, kind, note
`;

const FIND_ROLE_CODES_BY_USER_SQL = `
  SELECT DISTINCT r.code AS role_code
    FROM (
           SELECT ur.role_id
             FROM user_role ur
            WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id
             FROM app_user au
            WHERE au.id = $1
              AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id
   WHERE r.is_active = true
   ORDER BY r.code
`;

const BATCH_SIZE = 500;

@Injectable()
export class CalendarRepository {
  async countByYear(
    q: Queryable,
    yearStart: string,
    yearEnd: string,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_BY_YEAR_SQL, [
      yearStart,
      yearEnd,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async upsertDays(
    q: Queryable,
    rows: CalendarDayInput[],
    now: Date,
  ): Promise<void> {
    if (rows.length === 0) {
      return;
    }

    for (let start = 0; start < rows.length; start += BATCH_SIZE) {
      const batch = rows.slice(start, start + BATCH_SIZE);
      const values: unknown[] = [];
      const placeholders: string[] = [];

      batch.forEach((row) => {
        const offset = values.length + 1;
        placeholders.push(`($${offset}, $${offset + 1}, $${offset + 2}, $${offset + 3})`);
        values.push(row.day, row.kind, row.note, now);
      });

      const sql = `
        INSERT INTO calendar_day (day, kind, note, updated_at)
        VALUES ${placeholders.join(', ')}
        ON CONFLICT (day) DO UPDATE
          SET kind = EXCLUDED.kind,
              note = EXCLUDED.note,
              updated_at = EXCLUDED.updated_at
      `;

      await q.query(sql, values);
    }
  }

  async findByMonth(
    q: Queryable,
    monthStart: string,
    nextMonthStart: string,
  ): Promise<CalendarDayRecord[]> {
    const result = await q.query<CalendarDayRecord>(SELECT_MONTH_DAYS_SQL, [
      monthStart,
      nextMonthStart,
    ]);
    return result.rows;
  }

  async findMaxDay(
    q: Queryable,
    monthStart: string,
    nextMonthStart: string,
  ): Promise<string | null> {
    const result = await q.query<{ max_day: string | null }>(
      SELECT_MAX_DAY_BY_MONTH_SQL,
      [monthStart, nextMonthStart],
    );
    return result.rows[0]?.max_day ?? null;
  }

  async findDay(
    q: Queryable,
    day: string,
  ): Promise<CalendarDayRecord | null> {
    const result = await q.query<CalendarDayRecord>(SELECT_DAY_ONE_SQL, [day]);
    return result.rows[0] ?? null;
  }

  async upsertDay(
    q: Queryable,
    day: string,
    kind: CalendarKind,
    note: string | null,
    now: Date,
  ): Promise<CalendarDayRecord> {
    const result = await q.query<CalendarDayRecord>(UPSERT_DAY_SQL, [
      day,
      kind,
      note,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新 calendar_day 失败');
    }
    return row;
  }

  async findRoleCodesByUser(
    q: Queryable,
    userId: number,
  ): Promise<string[]> {
    const result = await q.query<{ role_code: string }>(
      FIND_ROLE_CODES_BY_USER_SQL,
      [userId],
    );
    return result.rows.map((row) => row.role_code);
  }
}
