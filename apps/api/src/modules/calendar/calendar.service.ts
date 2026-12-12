import { Injectable } from '@nestjs/common';
import { isWorkday } from '@rdw/shared';
import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import {
  CalendarRepository,
  type CalendarDayInput,
  type CalendarDayRecord,
  type CalendarKind,
} from './calendar.repository';
import type { UpdateDayDto } from './calendar.dto';

export interface Actor {
  id: number;
}

export interface CalendarMonthResult {
  items: CalendarDayRecord[];
  page: number;
  pageSize: number;
  total: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

@Injectable()
export class CalendarService {
  constructor(
    private readonly calendarRepository: CalendarRepository,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async getMonth(month: string): Promise<CalendarMonthResult> {
    const { start, next } = this.monthBounds(month);
    const items = await this.calendarRepository.findByMonth(
      this.db,
      start,
      next,
    );
    return {
      items,
      page: 1,
      pageSize: 31,
      total: items.length,
    };
  }

  async generateYear(
    year: number,
    actor: Actor,
  ): Promise<{ generated: number }> {
    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;

    const existing = await this.calendarRepository.countByYear(
      this.db,
      yearStart,
      yearEnd,
    );
    if (existing > 0) {
      throw new AppError('CONFLICT_DUPLICATE', '该年份已存在日历数据', {
        year,
      });
    }

    const rows = this.buildYearRows(year);
    const now = this.clock.now();

    await this.db.tx(async (q) => {
      await this.calendarRepository.upsertDays(q, rows, now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'calendar.generate',
          targetType: 'calendar',
          targetId: String(year),
          result: 'success',
        },
        q,
      );
    });

    return { generated: rows.length };
  }

  async updateDay(
    day: string,
    dto: UpdateDayDto,
    actor: Actor,
  ): Promise<CalendarDayRecord> {
    return this.db.tx(async (q) => {
      const existing = await this.calendarRepository.findDay(q, day);
      const month = day.slice(0, 7);
      const locked = await this.isMonthLocked(q, month);
      const roleCodes = await this.calendarRepository.findRoleCodesByUser(
        q,
        actor.id,
      );
      const isBoss = roleCodes.includes('boss');

      if (locked && !isBoss) {
        throw new AppError('RULE_PERIOD_LOCKED', '当前周期已锁定');
      }

      if (locked && isBoss) {
        if (dto.confirm !== true) {
          throw new AppError('VALIDATION_FAILED', '缺少二次确认', {
            missing: 'confirm',
          });
        }
        if (!dto.reason || dto.reason.trim().length === 0) {
          throw new AppError('VALIDATION_FAILED', '缺少操作原因', {
            missing: 'reason',
          });
        }
      }

      const now = this.clock.now();
      const updated = await this.calendarRepository.upsertDay(
        q,
        day,
        dto.kind,
        dto.note ?? null,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'calendar.update',
          targetType: 'calendar_day',
          targetId: day,
          before: existing,
          after: updated,
          reason: dto.reason ?? null,
          result: 'success',
        },
        q,
      );

      return updated;
    });
  }

  async importCsv(
    fileBuffer: Buffer,
    actor: Actor,
  ): Promise<{ imported: number }> {
    const parsed = this.parseCsv(fileBuffer.toString('utf8'));
    if (parsed.errors.length > 0) {
      throw new AppError('VALIDATION_FAILED', 'CSV 校验失败', {
        errors: parsed.errors,
      });
    }

    const now = this.clock.now();

    await this.db.tx(async (q) => {
      if (parsed.rows.length > 0) {
        await this.calendarRepository.upsertDays(q, parsed.rows, now);
      }
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'calendar.import',
          targetType: 'calendar',
          targetId: 'calendar:import',
          reason: null,
          result: 'success',
        },
        q,
      );
    });

    return { imported: parsed.rows.length };
  }

  async getLockStatus(month: string): Promise<{ month: string; locked: boolean }> {
    const locked = await this.isMonthLocked(this.db, month);
    return { month, locked };
  }

  private async isMonthLocked(
    q: Queryable,
    month: string,
  ): Promise<boolean> {
    const { start, next } = this.monthBounds(month);
    const maxDay = await this.calendarRepository.findMaxDay(q, start, next);
    if (!maxDay) {
      return false;
    }
    const today = this.formatLocalDate(this.clock.now());
    return maxDay < today;
  }

  private formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = pad2(date.getMonth() + 1);
    const day = pad2(date.getDate());
    return `${year}-${month}-${day}`;
  }

  private monthBounds(month: string): { start: string; next: string } {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    if (!match) {
      throw new AppError('VALIDATION_FAILED', '月份格式必须为 YYYY-MM');
    }

    const year = Number(match[1]);
    const monthIndex = Number(match[2]);
    if (monthIndex < 1 || monthIndex > 12) {
      throw new AppError('VALIDATION_FAILED', '月份格式必须为 YYYY-MM');
    }

    const nextYear = monthIndex === 12 ? year + 1 : year;
    const nextMonth = monthIndex === 12 ? 1 : monthIndex + 1;

    return {
      start: `${year}-${pad2(monthIndex)}-01`,
      next: `${nextYear}-${pad2(nextMonth)}-01`,
    };
  }

  private buildYearRows(year: number): CalendarDayInput[] {
    const rows: CalendarDayInput[] = [];
    for (let month = 1; month <= 12; month += 1) {
      const days = this.daysInMonth(year, month);
      for (let day = 1; day <= days; day += 1) {
        const date = `${year}-${pad2(month)}-${pad2(day)}`;
        const kind: CalendarKind = isWorkday(date, [], []) ? 'work' : 'rest';
        rows.push({ day: date, kind, note: null });
      }
    }
    return rows;
  }

  private daysInMonth(year: number, month: number): number {
    if (month === 2) {
      return this.isLeapYear(year) ? 29 : 28;
    }
    if ([4, 6, 9, 11].includes(month)) {
      return 30;
    }
    return 31;
  }

  private isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  private parseCsv(content: string): {
    rows: CalendarDayInput[];
    errors: Array<{ line: number; message: string }>;
  } {
    const seenRows: CalendarDayInput[] = [];
    const errors: Array<{ line: number; message: string }> = [];
    const csvRows = this.parseCsvRows(content);

    if (csvRows.length === 0) {
      return { rows: [], errors };
    }

    const header = csvRows[0];
    if (!header || header[0] !== 'day' || header[1] !== 'kind') {
      return {
        rows: [],
        errors: [
          { line: 1, message: 'CSV 表头必须包含 day,kind（note 可选）' },
        ],
      };
    }

    for (let index = 1; index < csvRows.length; index += 1) {
      const fields = csvRows[index];
      const line = index + 1;

      if (!fields || fields.length < 2) {
        errors.push({ line, message: 'CSV 字段数不足，至少需要 day,kind' });
        continue;
      }

      const day = fields[0] ?? '';
      const kind = fields[1] ?? '';
      const note = fields[2] ?? null;

      if (!this.isValidDateString(day)) {
        errors.push({ line, message: `日期格式非法：${day}` });
        continue;
      }

      if (kind !== 'work' && kind !== 'rest' && kind !== 'adjust_work') {
        errors.push({ line, message: `类型非法：${kind}` });
        continue;
      }

      seenRows.push({ day, kind: kind as CalendarKind, note });
    }

    if (errors.length > 0) {
      return { rows: [], errors };
    }

    const deduped = Array.from(
      seenRows
        .reduce<Map<string, CalendarDayInput>>((map, row) => {
          map.set(row.day, row);
          return map;
        }, new Map())
        .values(),
    );

    return { rows: deduped, errors: [] };
  }

  private parseCsvRows(content: string): string[][] {
    const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;

    const pushField = () => {
      row.push(field);
      field = '';
    };
    const pushRow = () => {
      rows.push(row);
      row = [];
    };

    for (let index = 0; index < normalized.length; index += 1) {
      const char = normalized[index];
      const next = normalized[index + 1];

      if (inQuotes) {
        if (char === '"') {
          if (next === '"') {
            field += '"';
            index += 1;
            continue;
          }
          inQuotes = false;
          continue;
        }
        field += char;
        continue;
      }

      if (char === '"') {
        inQuotes = true;
        continue;
      }

      if (char === ',') {
        pushField();
        continue;
      }

      if (char === '\n') {
        pushField();
        pushRow();
        continue;
      }

      field += char;
    }

    if (field.length > 0 || row.length > 0) {
      pushField();
      pushRow();
    }

    while (rows.length > 0) {
      const last = rows[rows.length - 1];
      if (!last || last.length !== 1 || last[0] !== '') {
        break;
      }
      rows.pop();
    }

    return rows;
  }

  private isValidDateString(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) {
      return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (month < 1 || month > 12) {
      return false;
    }
    const days = this.daysInMonth(year, month);
    return day >= 1 && day <= days;
  }
}
