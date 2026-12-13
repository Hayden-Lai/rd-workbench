import { Injectable } from '@nestjs/common';

import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

interface ParamRow {
  key: string;
  value: unknown;
}

interface ParamHistoryRow {
  effective_month: string;
  value: unknown;
  version_no: number | null;
  created_at: Date | string;
}

@Injectable()
export class ParamsRepository {
  constructor(private readonly db: DbService) {}

  async getParams(month: string): Promise<Record<string, unknown>> {
    const result = await this.db.query<ParamRow>(
      `SELECT key, value
         FROM rule_param
        WHERE effective_month = (
                SELECT MAX(effective_month)
                  FROM rule_param
                 WHERE effective_month <= $1
              )
        ORDER BY key`,
      [month],
    );

    const params: Record<string, unknown> = {};
    for (const row of result.rows) {
      params[row.key] = row.value;
    }
    return params;
  }

  async getParamHistory(
    key: string,
  ): Promise<
    Array<{
      effective_month: string;
      value: unknown;
      version_no: number | null;
      created_at: Date | string;
    }>
  > {
    const result = await this.db.query<ParamHistoryRow>(
      `SELECT rp.effective_month,
              rp.value,
              rv.version_no,
              rp.created_at
         FROM rule_param rp
         LEFT JOIN rule_version rv ON rv.id = rp.rule_version_id
        WHERE rp.key = $1
        ORDER BY rp.effective_month DESC, rp.id DESC`,
      [key],
    );

    return result.rows.map((row) => ({
      effective_month: row.effective_month,
      value: row.value,
      version_no: row.version_no,
      created_at: row.created_at,
    }));
  }

  async updateParams(
    month: string,
    params: Record<string, unknown>,
    versionNo: number,
    createdBy: number,
    q?: Queryable,
  ): Promise<void> {
    const queryable = q ?? this.db;

    const versionResult = await queryable.query<{ id: number }>(
      `INSERT INTO rule_version (version_no, effective_month, status, created_by, snapshot)
       VALUES ($1, $2, 'active', $3, $4::jsonb)
       RETURNING id`,
      [versionNo, month, createdBy, JSON.stringify(params)],
    );
    const versionId = versionResult.rows[0]?.id;
    if (versionId === undefined) {
      throw new Error('创建规则版本失败');
    }

    for (const [key, value] of Object.entries(params)) {
      await queryable.query(
        `INSERT INTO rule_param (key, value, effective_month, rule_version_id)
         VALUES ($1, $2::jsonb, $3, $4)
         ON CONFLICT (key, effective_month)
         DO UPDATE SET
           value = EXCLUDED.value,
           rule_version_id = EXCLUDED.rule_version_id,
           updated_at = now()`,
        [key, JSON.stringify(value), month, versionId],
      );
    }
  }
}
