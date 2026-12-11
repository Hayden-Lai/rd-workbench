import { Injectable } from '@nestjs/common';

import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

/** 审计日志写入条目。 */
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}

/** 敏感字段名（不区分大小写，递归匹配对象键名）。 */
const SENSITIVE_FIELDS = [
  'password',
  'passwordhash',
  'apikey',
  'apikeyciphertext',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
] as const;

const INSERT_AUDIT_SQL = `
  INSERT INTO audit_log
    (actor_id, action, target_type, target_id, before, after, reason, result, request_id)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9)
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 审计服务：在业务事务内写入审计日志。
 * 敏感字段在写入前脱敏为 '***'。
 */
@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  /**
   * 写入一条审计日志。
   * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
   */
  async write(entry: AuditEntry, q?: Queryable): Promise<void> {
    const queryable = q ?? this.db;
    const before = this.stringifyJsonb(this.redact(entry.before));
    const after = this.stringifyJsonb(this.redact(entry.after));

    await queryable.query(INSERT_AUDIT_SQL, [
      entry.actorId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      before,
      after,
      entry.reason ?? null,
      entry.result ?? null,
      entry.requestId ?? null,
    ]);
  }

  /**
   * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
   */
  private redact(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redact(item));
    }

    if (isRecord(value)) {
      const result: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const normalizedKey = key.toLowerCase();
        result[key] = SENSITIVE_FIELDS.includes(
          normalizedKey as (typeof SENSITIVE_FIELDS)[number],
        )
          ? '***'
          : this.redact(item);
      }
      return result;
    }

    return value;
  }

  private stringifyJsonb(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    return JSON.stringify(value);
  }
}
