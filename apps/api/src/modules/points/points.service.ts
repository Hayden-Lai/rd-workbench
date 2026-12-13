import { Inject, Injectable } from '@nestjs/common';
import {
  aggregatePoints,
  computeKpi,
  computeRealtimeLayers,
  settleMonth,
  type KpiBand,
  type KpiRoleConfig,
  type RealtimeStatus,
  type RealtimeTaskInput,
} from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import {
  PointsRepository,
  type KpiRoleRow,
  type PointsTaskRow,
  type TaskAllocRow,
} from './points.repository';

export interface Actor {
  id: number;
}

export interface PointsRealtime {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
}

export interface PointsSummary {
  month: string;
  userId: number;
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aCompletionRate: number;
  aShare: number;
  feedback: 'normal' | 'attention';
  planCaps: { a: number; b: number; c: number; d: number };
  realtime: PointsRealtime;
  kpi: { raw: number; capped: number; score: number } | null;
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

@Injectable()
export class PointsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: PointsRepository,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async summary(
    actor: Actor,
    month: string,
    targetUserId?: number,
  ): Promise<PointsSummary> {
    const userId = targetUserId ?? actor.id;
    await this.assertVisible(actor, userId);

    const periodId = await this.repository.findPeriodId(this.db, month);
    if (!periodId) {
      throw new AppError('NOT_FOUND', '该月周期不存在');
    }

    const tasks = await this.repository.listTasks(this.db, userId, periodId, month);
    const allocs = await this.repository.listAllocs(
      this.db,
      tasks.map((task) => task.id),
    );
    const params = await this.repository.findParams(this.db, month);

    const monthPoints = tasks.map((task) => ({
      task,
      points: this.monthlyPoints(task, allocs, month),
    }));

    const aPoints = this.sumByCategory(monthPoints, 'A');
    const bPoints = this.sumByCategory(monthPoints, 'B');
    const cPoints = this.sumByCategory(monthPoints, 'C');
    const dPoints = this.sumByCategory(monthPoints, 'D');
    const aPlan = tasks
      .filter((task) => task.category === 'A')
      .reduce((total, task) => total + Number(task.fixed_points), 0);
    const bPlan = tasks
      .filter((task) => task.category === 'B')
      .reduce((total, task) => total + Number(task.fixed_points), 0);
    const cPlan = tasks
      .filter((task) => task.category === 'C')
      .reduce((total, task) => total + Number(task.fixed_points), 0);
    const dPlan = tasks
      .filter((task) => task.category === 'D')
      .reduce((total, task) => total + Number(task.fixed_points), 0);
    const aTarget = this.extractATarget(params);
    const lowSupportMonth = this.isLowSupportMonth(params);

    const aggregate = aggregatePoints({
      A: aPoints,
      B: bPoints,
      C: cPoints,
      D: dPoints,
      APlan: aPlan,
      ATarget: aTarget,
      CPersonal: cPoints,
      lowSupportMonth,
    });

    const realtime = await this.realtimeFor(userId, month, tasks, allocs);
    const kpi = await this.computeKpiFor(userId, {
      A: aPoints,
      B: bPoints,
      C: cPoints,
      D: dPoints,
    });

    return {
      month,
      userId,
      aPoints,
      bPoints,
      cPoints,
      dPoints,
      totalPoints: aggregate.total,
      aCompletionRate: aggregate.aRate,
      aShare: aggregate.aShare,
      feedback: aggregate.feedback,
      planCaps: { a: aPlan, b: bPlan, c: cPlan, d: dPlan },
      realtime,
      kpi,
    };
  }

  async realtime(
    actor: Actor,
    month: string,
    targetUserId?: number,
  ): Promise<{ month: string; userId: number; realtime: PointsRealtime }> {
    const userId = targetUserId ?? actor.id;
    await this.assertVisible(actor, userId);

    const periodId = await this.repository.findPeriodId(this.db, month);
    if (!periodId) {
      throw new AppError('NOT_FOUND', '该月周期不存在');
    }
    const tasks = await this.repository.listTasks(this.db, userId, periodId, month);
    const allocs = await this.repository.listAllocs(
      this.db,
      tasks.map((task) => task.id),
    );
    const layers = await this.realtimeFor(userId, month, tasks, allocs);
    return { month, userId, realtime: layers };
  }

  private monthlyPoints(
    task: PointsTaskRow,
    allocs: TaskAllocRow[],
    month: string,
  ): number {
    if (task.acceptance_result !== 'pass' && task.acceptance_result !== 'auto_pass') {
      return 0;
    }
    if (!task.is_cross_month) {
      return task.accepted_at && task.accepted_at.toISOString().slice(0, 7) === month
        ? Number(task.fixed_points)
        : 0;
    }

    const months = allocs
      .filter((alloc) => alloc.task_id === task.id)
      .sort((a, b) => a.month.localeCompare(b.month));
    const index = months.findIndex((alloc) => alloc.month === month);
    if (index < 0) {
      return 0;
    }
    const acceptedMonth = task.accepted_at
      ? task.accepted_at.toISOString().slice(0, 7)
      : null;
    const acceptedIndex = acceptedMonth
      ? months.findIndex((alloc) => alloc.month === acceptedMonth)
      : -1;
    if (acceptedIndex < 0) {
      return 0;
    }

    const dm = months.map((alloc) => Number(alloc.plan_days));
    const prepaid = months.map((alloc) => Number(alloc.prepaid_points));
    const settled = settleMonth(
      Number(task.fixed_points),
      dm.reduce((total, value) => total + value, 0),
      dm,
      acceptedIndex,
      prepaid,
    );
    return settled.months[index] ?? 0;
  }

  private async realtimeFor(
    userId: number,
    month: string,
    tasks: PointsTaskRow[],
    allocs: TaskAllocRow[],
  ): Promise<PointsRealtime> {
    const inputs: RealtimeTaskInput[] = tasks.map((task) => {
      const taskAllocs = allocs.filter((alloc) => alloc.task_id === task.id);
      const prepaidBefore = taskAllocs
        .filter((alloc) => alloc.month < month)
        .reduce((total, alloc) => total + Number(alloc.prepaid_points), 0);
      const prepaidThisMonth = taskAllocs
        .filter((alloc) => alloc.month === month)
        .reduce((total, alloc) => total + Number(alloc.prepaid_points), 0);

      return {
        id: String(task.id),
        category: task.category as RealtimeTaskInput['category'],
        status: task.status as RealtimeStatus,
        planPoints: Number(task.fixed_points),
        isPlanned: true,
        acceptanceResult: task.acceptance_result,
        ...(task.is_cross_month
          ? { crossMonth: { prepaidBefore, prepaidThisMonth } }
          : {}),
      };
    });

    const planCap: Partial<Record<'A' | 'B' | 'C' | 'D', number>> = {};
    for (const task of tasks) {
      if (['A', 'B', 'C', 'D'].includes(task.category)) {
        const key = task.category as 'A' | 'B' | 'C' | 'D';
        planCap[key] = (planCap[key] ?? 0) + Number(task.fixed_points);
      }
    }

    const layers = computeRealtimeLayers({
      currentMonth: month,
      settledPrevious: 0,
      planCap,
      tasks: inputs,
    });

    return {
      settled: layers.settled,
      confirmed: layers.confirmed,
      pending: layers.pending,
      estimatedMax: layers.estimatedMax,
    };
  }

  private async computeKpiFor(
    userId: number,
    input: { A: number; B: number; C: number; D: number },
  ): Promise<{ raw: number; capped: number; score: number } | null> {
    const row = await this.repository.findKpiRole(this.db, userId);
    if (!row) {
      return null;
    }
    const config = this.toKpiConfig(row);
    const result = computeKpi(
      { a: input.A, b: input.B, c: input.C, d: input.D },
      config,
    );
    return { raw: result.raw, capped: result.capped, score: result.kpi };
  }

  private toKpiConfig(row: KpiRoleRow): KpiRoleConfig {
    const bandsRaw =
      typeof row.band_json === 'object' &&
      row.band_json !== null &&
      Array.isArray((row.band_json as { bands?: unknown }).bands)
        ? ((row.band_json as { bands: unknown[] }).bands)
        : [];
    const bands: KpiBand[] = bandsRaw
      .map((item) => {
        if (typeof item !== 'object' || item === null) {
          return null;
        }
        const band = item as { grade?: unknown; min?: unknown; max?: unknown };
        if (typeof band.grade !== 'string' || typeof band.max !== 'number') {
          return null;
        }
        return {
          grade: band.grade,
          min: typeof band.min === 'number' ? band.min : 0,
          max: band.max,
        };
      })
      .filter((band): band is KpiBand => band !== null);

    return {
      code: 'kpi',
      floor: {
        a: Number(row.floor_a),
        b: Number(row.floor_b),
        c: Number(row.floor_c),
        d: Number(row.floor_d),
      },
      cap: {
        a: Number(row.cap_a),
        b: Number(row.cap_b),
        c: Number(row.cap_c),
        d: Number(row.cap_d),
      },
      redeemableTotal: Number(row.redeemable_total),
      bands,
    };
  }

  private sumByCategory(
    entries: Array<{ task: PointsTaskRow; points: number }>,
    category: string,
  ): number {
    const total = entries
      .filter((entry) => entry.task.category === category)
      .reduce((sum, entry) => sum + entry.points, 0);
    return Math.round(total * 10) / 10;
  }

  private extractATarget(params: Record<string, unknown>): number {
    const value = params.a_target;
    if (typeof value === 'number') {
      return value;
    }
    if (typeof value === 'object' && value !== null) {
      const numbers = Object.values(value as Record<string, unknown>)
        .map((item) => (typeof item === 'number' ? item : null))
        .filter((item): item is number => item !== null);
      if (numbers.length > 0) {
        return Math.max(...numbers);
      }
    }
    return 45;
  }

  private isLowSupportMonth(params: Record<string, unknown>): boolean {
    return params.low_support_month === true;
  }

  private async assertVisible(actor: Actor, targetUserId: number): Promise<void> {
    const roleCodes = await this.crudRepository.findRoleCodesByUser(
      this.db,
      actor.id,
    );
    if (roleCodes.includes('sales_ops')) {
      throw new AppError('PERM_FORBIDDEN', '销售角色不能查看积分');
    }

    const target = await this.repository.findUser(this.db, targetUserId);
    if (!target) {
      throw new AppError('NOT_FOUND', '用户不存在');
    }
    if (targetUserId === actor.id) {
      return;
    }

    const ctx = await this.resolveScope(actor.id);
    if (ctx.scope === 'all') {
      return;
    }
    const allowed =
      ctx.scope === 'group'
        ? ctx.groupIds ?? []
        : ctx.scope === 'team'
          ? ctx.teamIds ?? []
          : [];
    if (!allowed.includes(targetUserId)) {
      throw new AppError('NOT_FOUND', '无权查看该用户积分');
    }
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
