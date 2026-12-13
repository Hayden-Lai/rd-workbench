import { Inject, Injectable } from '@nestjs/common';
import { computeCapacity } from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { PointsService } from '../points/points.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import { DashboardRepository } from './dashboard.repository';
import type {
  DashboardMetrics,
  DashboardRole,
  MetricCard,
  TaskSummary,
  TeamLoadRow,
} from './dashboard.types';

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

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function currentShanghaiMonth(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 7);
}

function currentShanghaiDate(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly db: DbService,
    private readonly repository: DashboardRepository,
    private readonly pointsService: PointsService,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async metrics(actor: Actor, month?: string): Promise<DashboardMetrics> {
    const now = this.clock.now();
    const targetMonth = month ?? currentShanghaiMonth(now);
    const periodId = await this.requirePeriod(targetMonth);
    const roles = await this.repository.findRoleCodes(this.db, actor.id);

    if (roles.includes('sales_ops')) {
      const support = await this.repository.salesSupportCounts(this.db, actor.id);
      const content = await this.repository.salesContentCounts(this.db, actor.id);
      return {
        role: 'sales_ops',
        cards: {
          supportTickets: support.total,
          pendingConfirm: support.pending,
          contentDemands: content.total,
          pendingProcess: content.pending,
        },
      };
    }

    const role = this.roleOf(roles);
    const ctx = await this.resolveScope(actor.id);
    const counts = await this.repository.countTasks(this.db, ctx, periodId);

    if (role === 'engineer') {
      const summary = await this.pointsService.summary(actor, targetMonth);
      return {
        role,
        cards: {
          monthTasks: counts.total,
          completed: counts.accepted,
          points: summary.totalPoints,
          pendingAcceptance: counts.pending,
        },
      };
    }

    const points = await this.sumPoints(actor, ctx, targetMonth);
    const cards: MetricCard = {
      completionRate:
        counts.total === 0
          ? 0
          : Math.round((counts.accepted / counts.total) * 1000) / 10,
      pendingAcceptance: counts.pending,
    };
    if (role === 'boss') {
      cards.companyTasks = counts.total;
      cards.companyPoints = points;
    } else {
      cards.teamTasks = counts.total;
      cards.teamPoints = points;
    }
    return { role, cards };
  }

  async tasks(
    actor: Actor,
    input: { month: string; page: number; pageSize: number; sort?: string },
  ): Promise<{ items: TaskSummary[]; page: number; pageSize: number; total: number }> {
    const periodId = await this.requirePeriod(input.month);
    const ctx = await this.resolveScope(actor.id, true);
    const now = this.clock.now();
    const result = await this.repository.listTasks(this.db, ctx, {
      periodId,
      today: currentShanghaiDate(now),
      page: input.page,
      pageSize: input.pageSize,
      ...(input.sort ? { sort: input.sort } : {}),
    });
    return {
      items: result.items,
      page: input.page,
      pageSize: input.pageSize,
      total: result.total,
    };
  }

  async teamLoad(actor: Actor, month: string): Promise<TeamLoadRow[]> {
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    const role = this.roleOf(roles);
    if (role === 'engineer' || role === 'sales_ops') {
      throw new AppError('PERM_FORBIDDEN', '仅组长/经理/BOSS 可查看团队负荷');
    }
    const periodId = await this.requirePeriod(month);
    const ctx = await this.resolveScope(actor.id);
    const now = this.clock.now();
    const rows = await this.repository.teamLoad(this.db, ctx, {
      periodId,
      month,
      today: currentShanghaiDate(now),
    });

    const workdays = await this.repository.countWorkdays(this.db, month);
    const capacity = computeCapacity(workdays > 0 ? workdays : 21).standardCapacity;
    return rows.map((row) => ({
      ...row,
      capacity,
      load_rate:
        capacity === 0
          ? 0
          : Math.round((row.planned_days / capacity) * 1000) / 10,
    }));
  }

  private roleOf(roles: string[]): DashboardRole {
    if (roles.includes('boss')) return 'boss';
    if (roles.includes('manager')) return 'manager';
    if (roles.includes('group_leader')) return 'group_leader';
    if (roles.includes('sales_ops')) return 'sales_ops';
    return 'engineer';
  }

  private async sumPoints(
    actor: Actor,
    ctx: ScopeContext,
    month: string,
  ): Promise<number> {
    const users = await this.repository.listVisibleUsers(this.db, ctx);
    let total = 0;
    for (const user of users) {
      try {
        const summary = await this.pointsService.summary(actor, month, user.id);
        total += summary.totalPoints;
      } catch {
        // 销售等不参与积分的角色跳过。
      }
    }
    return Math.round(total * 10) / 10;
  }

  private async requirePeriod(month: string): Promise<number> {
    const periodId = await this.repository.findPeriodId(this.db, month);
    if (!periodId) {
      throw new AppError('NOT_FOUND', '该月周期不存在');
    }
    return periodId;
  }

  private async resolveScope(
    userId: number,
    useRelated = false,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    let best: Scope = 'self';
    for (const value of context.scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    if (useRelated && context.scopes.includes('related')) {
      best = 'related';
    }
    if (best === 'group') {
      const groupIds = await this.crudRepository.listDirectGroupUserIds(
        this.db,
        userId,
      );
      return { userId, scope: best, groupIds };
    }
    if (best === 'team') {
      const teamIds = await this.crudRepository.listTeamUserIds(this.db, userId);
      return { userId, scope: best, teamIds };
    }
    return { userId, scope: best };
  }
}
