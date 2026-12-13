import { Module } from '@nestjs/common';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Clock } from '../src/common/clock/clock';
import type { CalendarDayRecord, CalendarKind } from '../src/modules/calendar/calendar.repository';
import { CalendarService } from '../src/modules/calendar/calendar.service';
import { ParamsService } from '../src/modules/params/params.service';
import { PeriodController } from '../src/modules/period/period.controller';
import { PeriodService } from '../src/modules/period/period.service';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 生成整月日历：默认周一至周五 work、周末 rest。 */
function monthCalendar(
  year: number,
  month: number,
  overrides: Record<string, CalendarKind> = {},
): CalendarDayRecord[] {
  const rows: CalendarDayRecord[] = [];
  for (let day = 1; day <= daysInMonth(year, month); day += 1) {
    const date = `${year}-${pad2(month)}-${pad2(day)}`;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const kind = overrides[date] ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work');
    rows.push({ day: date, kind, note: null });
  }
  return rows;
}

const calendars: Record<string, CalendarDayRecord[]> = {
  '2026-12': monthCalendar(2026, 12),
  '2027-01': monthCalendar(2027, 1),
};

const fixedNow = new Date('2026-12-15T10:00:00.000Z');
const paramsStub = {
  getParams: async (): Promise<Record<string, unknown>> => ({}),
};
const calendarStub = {
  getMonth: async (month: string) => {
    const items = calendars[month] ?? [];
    return { items, page: 1, pageSize: 31, total: items.length };
  },
};

@Module({
  controllers: [PeriodController],
  providers: [
    PeriodService,
    { provide: ParamsService, useValue: paramsStub },
    { provide: CalendarService, useValue: calendarStub },
    { provide: Clock, useValue: new Clock(() => fixedNow) },
  ],
})
class PeriodTestModule {}

describe('period', () => {
  let app: NestFastifyApplication;
  let periodService: PeriodService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PeriodTestModule],
    }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ genReqId: () => 'test-request-id' }),
    );
    app.setGlobalPrefix('api');
    await app.init();
    periodService = app.get(PeriodService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('timeline', () => {
    it('2026-12 各阶段截止时间符合工作日规则（Asia/Shanghai 18:00）', async () => {
      const timeline = await periodService.getTimeline('2026-12');

      expect(timeline.month).toBe('2026-12');
      expect(timeline.stages).toEqual({
        plan_confirm: '2026-12-02T10:00:00.000Z',
        plan_lock: '2026-12-02T10:00:00.000Z',
        evidence_due: '2026-12-31T10:00:00.000Z',
        acceptance_due: '2027-01-05T10:00:00.000Z',
        settlement_due: '2027-01-07T10:00:00.000Z',
        appeal_due: '2027-01-12T10:00:00.000Z',
      });
      expect(timeline.currentStage).toBe('evidence_due');
      expect(timeline.isLocked).toBe(false);

      const res = await app.getHttpAdapter().getInstance().inject({
        method: 'GET',
        url: '/api/periods/2026-12/timeline',
      });
      expect(res.statusCode).toBe(200);
      expect(res.json<{ stages: { evidence_due: string } }>().stages.evidence_due).toBe(
        '2026-12-31T10:00:00.000Z',
      );
    });
  });

  describe('current period', () => {
    it('GET /api/periods/current 返回固定时钟下的当前月与阶段', async () => {
      const res = await app.getHttpAdapter().getInstance().inject({
        method: 'GET',
        url: '/api/periods/current',
      });
      expect(res.statusCode).toBe(200);
      const body = res.json<{
        month: string;
        currentStage: string | null;
        now: string;
        timeline: { stages: Record<string, string> };
      }>();
      expect(body.month).toBe('2026-12');
      expect(body.currentStage).toBe('evidence_due');
      expect(body.now).toBe('2026-12-15T10:00:00.000Z');
      expect(body.timeline.stages.acceptance_due).toBe('2027-01-05T10:00:00.000Z');
    });
  });

  describe('holiday month', () => {
    it('跨节假日月份按日历计算，证据截止取当月最后一个工作日', async () => {
      calendars['2026-12'] = monthCalendar(2026, 12, {
        '2026-12-31': 'rest',
      });
      calendars['2027-01'] = monthCalendar(2027, 1, {
        '2027-01-01': 'rest',
        '2027-01-02': 'adjust_work',
      });

      try {
        const timeline = await periodService.getTimeline('2026-12');
        expect(timeline.stages.evidence_due).toBe('2026-12-30T10:00:00.000Z');
        // 2027-01-02 为调休工作日：第 1 个工作日；01-04 第 2 个；01-05 第 3 个。
        expect(timeline.stages.acceptance_due).toBe('2027-01-05T10:00:00.000Z');
        expect(timeline.stages.settlement_due).toBe('2027-01-07T10:00:00.000Z');
        expect(timeline.stages.appeal_due).toBe('2027-01-12T10:00:00.000Z');
      } finally {
        calendars['2026-12'] = monthCalendar(2026, 12);
        calendars['2027-01'] = monthCalendar(2027, 1);
      }
    });
  });
});
