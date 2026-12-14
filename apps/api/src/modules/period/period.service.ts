import {
  Inject,
  Injectable,
  Optional,
  type OnApplicationBootstrap,
} from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { CalendarService } from '../calendar/calendar.service';
import type { CalendarDayRecord, CalendarKind } from '../calendar/calendar.repository';
import { ParamsService } from '../params/params.service';
import { PeriodMonthParamSchema } from './period.dto';
import {
  PeriodRepository,
  type EnsurePeriodResult,
  type PeriodRow,
} from './period.repository';
import {
  shanghaiMonthAndNext,
  shouldEnsureOnBoot,
} from './period.utils';
import type {
  PeriodCurrentResponse,
  PeriodStage,
  PeriodTimeline,
} from './period.types';

const STAGE_ORDER: PeriodStage[] = [
  'plan_confirm',
  'plan_lock',
  'evidence_due',
  'acceptance_due',
  'settlement_due',
  'appeal_due',
];

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function monthParts(month: string): { year: number; month: number } {
  const [yearText, monthText] = month.split('-');
  return { year: Number(yearText), month: Number(monthText) };
}

/** 转为 Asia/Shanghai 的 18:00 对应的 UTC ISO 字符串。 */
function shanghai1800(day: string): string {
  return new Date(`${day}T18:00:00+08:00`).toISOString();
}

function isWeekendFallback(day: string): boolean {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return weekday === 0 || weekday === 6;
}

function numberParam(
  params: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = params[key];
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.trunc(value)
    : fallback;
}

@Injectable()
export class PeriodService implements OnApplicationBootstrap {
  constructor(
    private readonly paramsService: ParamsService,
    private readonly calendarService: CalendarService,
    @Inject(Clock) private readonly clock: Clock,
    @Optional() private readonly db: DbService | null,
    @Optional() private readonly auditService: AuditService | null,
    @Optional() private readonly periodRepository: PeriodRepository | null,
  ) {}

  async getTimeline(month: string): Promise<PeriodTimeline> {
    const params = await this.paramsService.getParams(month);
    const { year, month: monthNumber } = monthParts(month);
    const nextMonth = monthNumber === 12 ? `${year + 1}-01` : `${year}-${pad2(monthNumber + 1)}`;

    const [current, next] = await Promise.all([
      this.calendarService.getMonth(month),
      this.calendarService.getMonth(nextMonth),
    ]);

    return this.computeTimeline(month, params, [...current.items, ...next.items]);
  }

  async getCurrent(): Promise<PeriodCurrentResponse> {
    const now = this.clock.now();
    const month = this.formatShanghaiMonth(now);
    const timeline = await this.getTimeline(month);
    return {
      month,
      currentStage: timeline.currentStage,
      timeline,
      now: now.toISOString(),
    };
  }

  async findByMonth(month: string): Promise<PeriodRow | null> {
    const parsed = PeriodMonthParamSchema.parse(month);
    const infra = this.requireInfra();
    return infra.repository.findByMonth(infra.db, parsed);
  }

  async ensurePeriod(
    month: string,
    actorId?: number | null,
  ): Promise<EnsurePeriodResult> {
    const parsed = PeriodMonthParamSchema.parse(month);
    const infra = this.requireInfra();

    return infra.db.tx(async (q) => {
      const result = await infra.repository.ensurePeriodRow(q, parsed);

      if (result.created) {
        await infra.audit.write(
          {
            actorId: actorId ?? null,
            action: 'period.create',
            targetType: 'period',
            targetId: String(result.id),
            after: { month: parsed, status: result.status },
            reason: '创建期间',
          },
          q,
        );
      }

      return result;
    });
  }

  async ensureCurrentAndNextMonth(now?: Date): Promise<{
    month: string;
    next: string;
    created: number;
  }> {
    const value = now ?? this.clock.now();
    const { month, next } = shanghaiMonthAndNext(value);
    const infra = this.requireInfra();
    let created = 0;

    await infra.db.tx(async (q) => {
      for (const item of [month, next]) {
        const result = await infra.repository.ensurePeriodRow(q, item);
        if (result.created) {
          created += 1;
          await infra.audit.write(
            {
              actorId: null,
              action: 'period.create',
              targetType: 'period',
              targetId: String(result.id),
              after: { month: item, status: result.status },
              reason: '系统自动创建期间',
            },
            q,
          );
        }
      }
    });

    return { month, next, created };
  }

  async onApplicationBootstrap(): Promise<void> {
    if (!this.db || !this.auditService || !this.periodRepository) {
      return;
    }
    if (!shouldEnsureOnBoot(process.env)) {
      return;
    }

    try {
      await this.ensureCurrentAndNextMonth();
    } catch (error) {
      console.error('启动确保当前与下月期间失败：', error);
    }
  }

  /**
   * 纯计算：给定月份、参数与当月+次月日历，计算各阶段截止时间与当前阶段。
   */
  computeTimeline(
    month: string,
    params: Record<string, unknown>,
    calendarDays: CalendarDayRecord[],
  ): PeriodTimeline {
    const calendar = new Map<string, CalendarKind>();
    for (const day of calendarDays) {
      calendar.set(day.day, day.kind);
    }

    const { year, month: monthNumber } = monthParts(month);
    const next = monthNumber === 12
      ? { year: year + 1, month: 1 }
      : { year, month: monthNumber + 1 };

    const planWorkday = numberParam(params, 'plan_confirm_workday', 2);
    const acceptanceWorkday = numberParam(params, 'acceptance_due_workday', 3);
    const settlementWorkday = numberParam(params, 'settlement_due_workday', 5);
    const appealWindow = numberParam(params, 'appeal_window_workdays', 3);

    const planDay = this.nthWorkday(year, monthNumber, planWorkday, calendar);
    const evidenceDay = this.lastWorkday(year, monthNumber, calendar);
    const acceptanceDay = this.nthWorkday(next.year, next.month, acceptanceWorkday, calendar);
    const settlementDay = this.nthWorkday(next.year, next.month, settlementWorkday, calendar);
    const appealDay = this.nthWorkday(
      next.year,
      next.month,
      settlementWorkday + appealWindow,
      calendar,
    );

    if (!planDay || !evidenceDay || !acceptanceDay || !settlementDay || !appealDay) {
      throw new AppError('VALIDATION_FAILED', '日历数据不足，无法计算期间时间线', {
        month,
      });
    }

    const stages: Record<PeriodStage, string> = {
      plan_confirm: shanghai1800(planDay),
      plan_lock: shanghai1800(planDay),
      evidence_due: shanghai1800(evidenceDay),
      acceptance_due: shanghai1800(acceptanceDay),
      settlement_due: shanghai1800(settlementDay),
      appeal_due: shanghai1800(appealDay),
    };

    const currentStage = this.resolveCurrentStage(stages, this.clock.now());

    return {
      month,
      stages,
      currentStage,
      isLocked: currentStage === null,
    };
  }

  private requireInfra(): {
    db: DbService;
    audit: AuditService;
    repository: PeriodRepository;
  } {
    if (!this.db || !this.auditService || !this.periodRepository) {
      throw new Error('期间服务数据库依赖未初始化');
    }
    return {
      db: this.db,
      audit: this.auditService,
      repository: this.periodRepository,
    };
  }

  private resolveCurrentStage(
    stages: Record<PeriodStage, string>,
    now: Date,
  ): PeriodStage | null {
    const nowMs = now.getTime();
    for (const stage of STAGE_ORDER) {
      if (nowMs < new Date(stages[stage]).getTime()) {
        return stage;
      }
    }
    return null;
  }

  private isWorkday(day: string, calendar: Map<string, CalendarKind>): boolean {
    const kind = calendar.get(day);
    if (kind === undefined) {
      // 日历缺失时回退到周一至周五。
      return !isWeekendFallback(day);
    }
    return kind === 'work' || kind === 'adjust_work';
  }

  private nthWorkday(
    year: number,
    month: number,
    nth: number,
    calendar: Map<string, CalendarKind>,
  ): string | null {
    let count = 0;
    const total = daysInMonth(year, month);
    for (let day = 1; day <= total; day += 1) {
      const date = `${year}-${pad2(month)}-${pad2(day)}`;
      if (!this.isWorkday(date, calendar)) {
        continue;
      }
      count += 1;
      if (count === nth) {
        return date;
      }
    }
    return null;
  }

  private lastWorkday(
    year: number,
    month: number,
    calendar: Map<string, CalendarKind>,
  ): string | null {
    const total = daysInMonth(year, month);
    for (let day = total; day >= 1; day -= 1) {
      const date = `${year}-${pad2(month)}-${pad2(day)}`;
      if (this.isWorkday(date, calendar)) {
        return date;
      }
    }
    return null;
  }

  /** 用 UTC 偏移换算 Asia/Shanghai 的自然月，避免依赖服务器时区。 */
  private formatShanghaiMonth(date: Date): string {
    const shanghai = new Date(date.getTime() + SHANGHAI_OFFSET_MS);
    return `${shanghai.getUTCFullYear()}-${pad2(shanghai.getUTCMonth() + 1)}`;
  }
}
