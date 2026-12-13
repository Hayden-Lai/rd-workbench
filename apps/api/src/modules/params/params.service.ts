import { Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PARAM_SEEDS } from '../../../seeds/params.js';
import { ParamsRepository } from './params.repository';
import {
  MonthSchema,
  UpdateParamsDtoSchema,
  type UpdateParamsDto,
} from './params.dto';

const PARAM_VALIDATION_STATUS = 422;

function toMonthKey(month: string): number {
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  return year * 12 + (monthNumber - 1);
}

function nextMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (month === 12) {
    return `${year + 1}-01`;
  }
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

@Injectable()
export class ParamsService {
  constructor(
    private readonly repository: ParamsRepository,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  private defaultParams(): Record<string, unknown> {
    return Object.fromEntries(
      PARAM_SEEDS.map((seed) => [seed.key, seed.value]),
    );
  }

  async getParams(month: string): Promise<Record<string, unknown>> {
    const parsed = MonthSchema.safeParse(month);
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '月份参数不合法', {
        field: 'month',
      }, PARAM_VALIDATION_STATUS);
    }

    const stored = await this.repository.getParams(parsed.data);
    const effectiveStored = Object.fromEntries(
      Object.entries(stored).filter(
        ([, value]) => value !== null && value !== undefined,
      ),
    );
    return { ...this.defaultParams(), ...effectiveStored };
  }

  async getParamHistory(key: string): Promise<{
    items: Array<{
      effective_month: string;
      value: unknown;
      version_no: number | null;
      created_at: Date | string;
    }>;
  }> {
    if (key.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', 'key 不能为空', {
        field: 'key',
      }, PARAM_VALIDATION_STATUS);
    }

    const items = await this.repository.getParamHistory(key);
    return { items };
  }

  async updateParams(
    dto: UpdateParamsDto,
    actor: { id: number; username: string },
  ): Promise<{ versionNo: number; effectiveMonth: string }> {
    const parsed = UpdateParamsDtoSchema.safeParse(dto);
    if (!parsed.success) {
      const details = Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join('.') || 'params',
          issue.message,
        ]),
      );
      throw new AppError(
        'VALIDATION_FAILED',
        '参数校验失败',
        details,
        PARAM_VALIDATION_STATUS,
      );
    }

    const input = parsed.data;
    const now = this.clock.now();
    const defaultEffectiveMonth = nextMonthKey(now);
    const effectiveMonth = input.effectiveMonth ?? defaultEffectiveMonth;

    if (input.effectiveMonth) {
      const monthParsed = MonthSchema.safeParse(input.effectiveMonth);
      if (!monthParsed.success) {
      throw new AppError('VALIDATION_FAILED', '生效月格式不正确', {
        field: 'effectiveMonth',
      }, PARAM_VALIDATION_STATUS);
      }
    }

    if (toMonthKey(effectiveMonth) < toMonthKey(defaultEffectiveMonth)) {
      throw new AppError('VALIDATION_FAILED', '生效月不能早于下一考核月', {
        field: 'effectiveMonth',
      }, PARAM_VALIDATION_STATUS);
    }

    return this.db.tx(async (q) => {
      const beforeRows = await q.query<{ key: string; value: unknown }>(
        'SELECT key, value FROM rule_param WHERE effective_month = $1',
        [effectiveMonth],
      );
      const before = Object.fromEntries(
        beforeRows.rows.map((row) => [row.key, row.value]),
      );

      const versionResult = await q.query<{ next_version: number }>(
        'SELECT COALESCE(MAX(version_no), 0) + 1 AS next_version FROM rule_version',
      );
      const versionNo = versionResult.rows[0]?.next_version;
      if (versionNo === undefined) {
        throw new Error('无法计算规则版本号');
      }

      await this.repository.updateParams(
        effectiveMonth,
        input.params,
        versionNo,
        actor.id,
        q,
      );

      // 已核对 apps/api/migrations/0003_audit.sql：audit_log.target_id 列为 text，
      // 因此版本号需要转换为字符串后写入审计。
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'param.update',
          targetType: 'rule_param',
          targetId: String(versionNo),
          before,
          after: input.params,
          reason: input.reason,
          result: 'success',
        },
        q,
      );

      return { versionNo, effectiveMonth };
    });
  }
}
