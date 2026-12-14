import { Inject, Injectable } from '@nestjs/common';
import {
  computeCapacity,
  validatePlan,
  type PlanIssue,
  type PlanTaskInput,
  type SpecialMonthInput,
} from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { CalendarService } from '../calendar/calendar.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import type {
  ObjectionRecord,
  PlanDetail,
  PlanDetailRecord,
  PlanIssueView,
  PlanLoad,
  PlanRecord,
  PlanTaskRow,
  PlanValidationView,
  TeamPlanRow,
} from './plans.types';
import { PlansRepository } from './plans.repository';

export interface Actor {
  id: number;
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

const CATEGORIES = ['A', 'B', 'C', 'D', 'W4'] as const;
type TaskCategory = (typeof CATEGORIES)[number];

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function isTaskCategory(value: string): value is TaskCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}

function toIssueView(issue: PlanIssue): PlanIssueView {
  return {
    code: issue.code,
    severity: issue.severity,
    message: issue.message,
    ...(issue.details ? { details: issue.details } : {}),
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

@Injectable()
export class PlansService {
  constructor(
    private readonly db: DbService,
    private readonly repository: PlansRepository,
    private readonly periodService: PeriodService,
    private readonly calendarService: CalendarService,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async getMy(actor: Actor, month: string): Promise<PlanDetail> {
    const period = await this.repository.findPeriod(this.db, month);
    if (!period) {
      throw new AppError('NOT_FOUND', '该月周期不存在');
    }

    const existing = await this.repository.findByUser(
      this.db,
      actor.id,
      period.id,
    );
    if (existing) {
      return this.buildDetail(this.db, existing);
    }

    const virtualPlan: PlanDetailRecord = {
      id: null,
      user_id: actor.id,
      period_id: period.id,
      month: period.month,
      status: 'draft',
      confirmed_at: null,
      locked_at: null,
      locked_by: null,
      auto_locked: false,
    };
    return this.buildDetail(this.db, virtualPlan);
  }

  async confirm(actor: Actor, month: string): Promise<PlanDetail> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const period = await this.repository.findPeriod(q, month);
      if (!period) {
        throw new AppError('NOT_FOUND', '该月周期不存在');
      }

      const plan = await this.getOrCreatePlan(q, actor.id, period.id);
      if (plan.status === 'locked') {
        throw new AppError('RULE_PLAN_ALREADY_LOCKED');
      }

      if (plan.status === 'draft') {
        await this.repository.confirmPlan(q, plan.id, now);
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'plan.confirm',
            targetType: 'monthly_plan',
            targetId: String(plan.id),
            before: { status: plan.status },
            after: { status: 'confirmed' },
          },
          q,
        );
      }

      const refreshed = await this.requirePlanById(q, plan.id);
      return this.buildDetail(q, refreshed);
    });
  }

  async object(
    actor: Actor,
    month: string,
    scope: string,
    reason: string,
  ): Promise<ObjectionRecord> {
    if (reason.trim().length === 0) {
      throw new AppError('RULE_PLAN_OBJECTION_REASON_REQUIRED');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const period = await this.repository.findPeriod(q, month);
      if (!period) {
        throw new AppError('NOT_FOUND', '该月周期不存在');
      }
      const plan = await this.getOrCreatePlan(q, actor.id, period.id);

      const objection = await this.repository.insertObjection(
        q,
        plan.id,
        scope,
        reason.trim(),
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'plan.objection',
          targetType: 'monthly_plan',
          targetId: String(plan.id),
          after: { objectionId: objection.id, scope, reason: reason.trim() },
        },
        q,
      );

      return objection;
    });
  }

  async listTeam(actor: Actor, month: string): Promise<{ items: TeamPlanRow[] }> {
    const ctx = await this.resolveScope(actor.id);
    const plans = await this.repository.listTeamPlans(this.db, ctx, month);
    const workdays = await this.countWorkdays(month);
    const { standardCapacity } = computeCapacity(workdays);
    return {
      items: plans.map((plan) => ({
        ...plan,
        load_rate_percent: this.percent(
          Number(plan.planned_days ?? 0),
          standardCapacity,
        ),
      })),
    };
  }

  async resolveObjection(
    actor: Actor,
    planId: number,
    resolution: string,
    accept: boolean,
    reason: string,
  ): Promise<PlanDetail> {
    if (resolution.trim().length === 0 || reason.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', '处理结果与原因必填');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const plan = await this.repository.findPlanScopeOwner(q, planId, ctx);
      if (!plan) {
        throw new AppError('NOT_FOUND', '计划不存在或无权访问');
      }

      const objection = await this.repository.findPendingObjection(q, planId);
      if (!objection) {
        throw new AppError('NOT_FOUND', '没有待处理的异议');
      }

      await this.repository.resolveObjection(
        q,
        objection.id,
        resolution.trim(),
        actor.id,
        now,
      );

      if (accept) {
        await this.repository.reopenPlan(q, plan.id, now);
      } else {
        await this.repository.keepConfirmed(q, plan.id, now);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'plan.resolve_objection',
          targetType: 'monthly_plan',
          targetId: String(plan.id),
          before: { status: plan.status },
          after: { status: accept ? 'draft' : 'confirmed', accept },
          reason: `${resolution.trim()}；${reason.trim()}`,
        },
        q,
      );

      const refreshed = await this.requirePlanById(q, plan.id);
      return this.buildDetail(q, refreshed);
    });
  }

  async lock(actor: Actor, planId: number): Promise<PlanDetail> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const plan = await this.repository.findPlanScopeOwner(q, planId, ctx);
      if (!plan) {
        throw new AppError('NOT_FOUND', '计划不存在或无权访问');
      }

      if (plan.status === 'locked') {
        throw new AppError('RULE_PLAN_ALREADY_LOCKED');
      }
      if (plan.status !== 'confirmed') {
        throw new AppError('RULE_PLAN_NOT_CONFIRMED');
      }

      const tasks = await this.repository.listPlanTasks(
        q,
        plan.user_id,
        plan.period_id,
      );
      const validation = await this.buildValidation(q, plan, tasks);
      if (validation.hardBlocks.length > 0) {
        throw new AppError('RULE_PLAN_VALIDATION_FAILED', '计划校验未通过', {
          hardBlocks: validation.hardBlocks,
        });
      }

      await this.repository.lockPlan(q, plan.id, actor.id, false, now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'plan.lock',
          targetType: 'monthly_plan',
          targetId: String(plan.id),
          before: { status: plan.status },
          after: { status: 'locked' },
        },
        q,
      );

      const refreshed = await this.requirePlanById(q, plan.id);
      return this.buildDetail(q, refreshed);
    });
  }

  async validatePlan(actor: Actor, planId: number): Promise<PlanValidationView> {
    const ctx = await this.resolveScope(actor.id);
    const plan = await this.repository.findPlanScopeOwner(this.db, planId, ctx);
    if (!plan) {
      throw new AppError('NOT_FOUND', '计划不存在或无权访问');
    }
    const tasks = await this.repository.listPlanTasks(
      this.db,
      plan.user_id,
      plan.period_id,
    );
    return this.buildValidation(this.db, plan, tasks);
  }

  async autoLockOverdue(now: Date): Promise<{ locked: number }> {
    const plans = await this.repository.listConfirmedPlans(this.db);
    let locked = 0;

    for (const plan of plans) {
      const timeline = await this.periodService.getTimeline(plan.month);
      if (now.getTime() < new Date(timeline.stages.plan_lock).getTime()) {
        continue;
      }

      await this.db.tx(async (q) => {
        await this.repository.lockPlan(q, plan.id, null, true, now);
        await this.auditService.write(
          {
            actorId: null,
            action: 'plan.auto_lock',
            targetType: 'monthly_plan',
            targetId: String(plan.id),
            before: { status: plan.status },
            after: { status: 'locked', autoLocked: true },
            reason: '超时自动锁定',
          },
          q,
        );
      });
      locked += 1;
    }

    return { locked };
  }

  private async getOrCreatePlan(
    q: Queryable,
    userId: number,
    periodId: number,
  ): Promise<PlanRecord> {
    const existing = await this.repository.findByUser(q, userId, periodId);
    if (existing) {
      return existing;
    }
    const id = await this.repository.insertPlan(q, userId, periodId, this.clock.now());
    return this.requirePlanById(q, id);
  }

  private async requirePlanById(
    q: Queryable,
    id: number,
  ): Promise<PlanRecord> {
    const plan = await this.repository.findById(q, id);
    if (!plan) {
      throw new AppError('NOT_FOUND', '计划不存在');
    }
    return plan;
  }

  private async buildDetail(
    q: Queryable,
    plan: PlanDetailRecord,
  ): Promise<PlanDetail> {
    const tasks = await this.repository.listPlanTasks(
      q,
      plan.user_id,
      plan.period_id,
    );
    const load = await this.buildLoad(plan.month, tasks);
    const validation = await this.buildValidation(q, plan, tasks);
    return { ...plan, tasks, load, validation };
  }

  private async buildLoad(
    month: string,
    tasks: PlanTaskRow[],
  ): Promise<PlanLoad> {
    const workdays = await this.countWorkdays(month);
    const { standardCapacity } = computeCapacity(workdays);
    const plannedDays = tasks.reduce(
      (total, task) => total + Number(task.plan_days),
      0,
    );
    return {
      workdays,
      standardCapacity,
      plannedDays,
      loadRatePercent: this.percent(plannedDays, standardCapacity),
    };
  }

  private percent(plannedDays: number, standardCapacity: number): number {
    if (standardCapacity === 0) {
      return 0;
    }
    return Math.round((plannedDays / standardCapacity) * 1000) / 10;
  }

  private async buildValidation(
    q: Queryable,
    plan: PlanDetailRecord,
    tasks: PlanTaskRow[],
  ): Promise<PlanValidationView> {
    const workdays = await this.countWorkdays(plan.month);
    const { standardCapacity, buffer } = computeCapacity(workdays);
    const plannedDays = tasks.reduce(
      (total, task) => total + Number(task.plan_days),
      0,
    );
    const nonScoringDays = tasks
      .filter((task) => task.category === 'W4')
      .reduce((total, task) => total + Number(task.plan_days), 0);

    const inputTasks: PlanTaskInput[] = tasks.map((task) => ({
      category: isTaskCategory(task.category) ? task.category : 'A',
      hasDod: Array.isArray(task.dod_snapshot)
        ? task.dod_snapshot.length > 0
        : Boolean(task.dod_snapshot),
      priority: task.priority as PlanTaskInput['priority'],
      planDays: Number(task.plan_days),
    }));

    const specialMonth = await this.readSpecialMonth(q, plan.user_id);
    const issues = validatePlan({
      tasks: inputTasks,
      capacity: { standard: standardCapacity, buffer },
      loadRatio: standardCapacity === 0 ? 0 : plannedDays / standardCapacity,
      nonScoringRatio: plannedDays === 0 ? 0 : nonScoringDays / plannedDays,
      ...(specialMonth ? { specialMonth } : {}),
    });

    return {
      hardBlocks: issues
        .filter((issue) => issue.severity === 'block')
        .map(toIssueView),
      warnings: issues
        .filter((issue) => issue.severity === 'warning')
        .map(toIssueView),
      infos: issues
        .filter((issue) => issue.severity === 'info')
        .map(toIssueView),
    };
  }

  private async readSpecialMonth(
    q: Queryable,
    userId: number,
  ): Promise<SpecialMonthInput | undefined> {
    const raw = await this.repository.findUserAdjust(q, userId);
    if (typeof raw !== 'object' || raw === null) {
      return undefined;
    }
    const value = raw as Record<string, unknown>;
    const result: SpecialMonthInput = {};
    const leaveDays = value.leaveDays ?? value.leave_days;
    if (typeof leaveDays === 'number') {
      result.leaveDays = leaveDays;
    }
    const newHire = value.isNewHireMonth ?? value.new_hire_month;
    if (typeof newHire === 'number') {
      result.isNewHireMonth = newHire;
    }
    const assault = value.isAssaultMonth ?? value.assault_month;
    if (typeof assault === 'boolean') {
      result.isAssaultMonth = assault;
    }
    const exempt = value.isExempt ?? value.is_exempt;
    if (typeof exempt === 'boolean') {
      result.isExempt = exempt;
    }
    return Object.keys(result).length > 0 ? result : undefined;
  }

  private async countWorkdays(month: string): Promise<number> {
    const { year, monthNumber } = this.parseMonth(month);
    const { items } = await this.calendarService.getMonth(month);
    const kinds = new Map(items.map((item) => [item.day, item.kind]));
    const total = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    let workdays = 0;
    for (let day = 1; day <= total; day += 1) {
      const date = `${year}-${pad2(monthNumber)}-${pad2(day)}`;
      const kind = kinds.get(date);
      if (kind === 'work' || kind === 'adjust_work') {
        workdays += 1;
      } else if (kind === undefined) {
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        if (weekday !== 0 && weekday !== 6) {
          workdays += 1;
        }
      }
    }
    return workdays;
  }

  private parseMonth(month: string): { year: number; monthNumber: number } {
    const [yearText, monthText] = month.split('-');
    return { year: Number(yearText), monthNumber: Number(monthText) };
  }

  private async resolveScope(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    let best: Scope = 'self';
    for (const value of context.scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    if (best === 'group') {
      const groupIds = await this.crudRepository.listDirectGroupUserIds(q, userId);
      return { userId, scope: best, groupIds };
    }
    if (best === 'team') {
      const teamIds = await this.crudRepository.listTeamUserIds(q, userId);
      return { userId, scope: best, teamIds };
    }
    return { userId, scope: best };
  }
}
