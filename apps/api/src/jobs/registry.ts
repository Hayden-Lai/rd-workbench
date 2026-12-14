import type PgBoss from 'pg-boss';

import {
  acceptanceAutoPassHandler,
  cycleTimeoutReminderHandler,
  evidenceReminderHandler,
  periodEnsureHandler,
  planAutoLockHandler,
  settlementOverdueReminderHandler,
  type JobDeps,
} from './handlers';
import {
  cdReminderHandler,
  dailySuggestionsHandler,
  weeklyDigestHandler,
  type SuggestionJobDeps,
} from './handlers/suggestions/suggestion-jobs';

/** 后续定时任务使用的队列名；本任务只定义常量。 */
export const JOB_NAMES = {
  planAutoLock: 'plan.autoLock',
  acceptanceAutoPass: 'acceptance.autoPass',
  evidenceReminder: 'evidence.reminder',
  cycleTimeout: 'cycle.timeout',
  settlementOverdue: 'settlement.overdue',
  periodEnsure: 'period.ensure',
  contentOverdue: 'content.overdue',
  supportConfirm: 'support.confirm',
  suggestionsDaily: 'suggestions.daily',
  digestWeekly: 'digest.weekly',
  cdReminder: 'cd.reminder',
} as const;

/** 任务处理函数接收固定 now，便于测试注入时间。 */
export type JobHandler = (now: Date) => Promise<void>;

export interface JobDefinition {
  name: string;
  cron: string;
  handler: JobHandler;
  options?: {
    singleton?: boolean;
    retryLimit?: number;
    retryDelay?: number;
  };
}

/** 任务注册表：同名任务重复注册直接抛错。 */
export class JobRegistry {
  private readonly jobs = new Map<string, JobDefinition>();

  register(def: JobDefinition): void {
    if (this.jobs.has(def.name)) {
      throw new Error(`任务重复注册：${def.name}`);
    }
    this.jobs.set(def.name, def);
  }

  getAll(): JobDefinition[] {
    return [...this.jobs.values()];
  }

  get(name: string): JobDefinition | undefined {
    return this.jobs.get(name);
  }
}

/** 核心定时任务定义；供应用装配或测试直接注册。 */
export function coreJobDefinitions(deps: JobDeps): JobDefinition[] {
  return [
    {
      name: JOB_NAMES.periodEnsure,
      cron: '5 0 1 * *',
      handler: (now) => periodEnsureHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.planAutoLock,
      cron: '0 18 * * *',
      handler: (now) => planAutoLockHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.acceptanceAutoPass,
      cron: '0 18 * * *',
      handler: (now) => acceptanceAutoPassHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.evidenceReminder,
      cron: '0 9 * * *',
      handler: (now) => evidenceReminderHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.cycleTimeout,
      cron: '0 10 * * *',
      handler: (now) => cycleTimeoutReminderHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.settlementOverdue,
      cron: '0 10 * * *',
      handler: (now) =>
        settlementOverdueReminderHandler(now, deps).then(() => undefined),
    },
  ];
}

/** 建议/摘要/提醒任务定义；由装配方提供服务依赖。 */
export function suggestionJobDefinitions(
  deps: SuggestionJobDeps,
): JobDefinition[] {
  return [
    {
      name: JOB_NAMES.suggestionsDaily,
      cron: '0 9 * * *',
      handler: (now) =>
        dailySuggestionsHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.digestWeekly,
      cron: '0 9 * * 1',
      handler: (now) =>
        weeklyDigestHandler(now, deps).then(() => undefined),
    },
    {
      name: JOB_NAMES.cdReminder,
      cron: '0 9 15 * *',
      handler: (now) => cdReminderHandler(now, deps).then(() => undefined),
    },
  ];
}

const CRON_TIMEZONE = 'Asia/Shanghai';

/**
 * 幂等注册调度并挂载 worker。
 * 已存在的同名调度跳过，不重复创建；handler 固定使用 now 参数。
 */
export async function registerSchedules(
  boss: PgBoss,
  registry: JobRegistry,
  now?: Date,
): Promise<void> {
  const existing = await boss.getSchedules();
  const existingNames = new Set(existing.map((schedule) => schedule.name));

  for (const def of registry.getAll()) {
    await boss.createQueue(def.name, {
      retryLimit: def.options?.retryLimit ?? 2,
      retryDelay: def.options?.retryDelay ?? 60,
    });

    if (!existingNames.has(def.name)) {
      await boss.schedule(def.name, def.cron, undefined, {
        tz: CRON_TIMEZONE,
        ...(def.options?.singleton ? { singletonKey: def.name } : {}),
      });
    }

    await boss.work(def.name, async (jobs) => {
      for (let index = 0; index < jobs.length; index += 1) {
        await def.handler(now ?? new Date());
      }
    });
  }
}
