/**
 * 实时分数四层纯函数引擎（TK-23）。
 *
 * 不依赖 Nest、不访问数据库、不读取环境变量、不使用 Clock。
 * 每个任务按唯一一条分支计算 TaskLayerShare，再汇总四层与类别封顶。
 */

export type RealtimeCategory = 'A' | 'B' | 'C' | 'D';

export type RealtimeStatus =
  | 'draft'
  | 'todo'
  | 'active'
  | 'blocked'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'closed';

export interface RealtimeTaskInput {
  id: string;
  category: RealtimeCategory;
  status: RealtimeStatus;
  /** 任务总分 P（固定分）。 */
  planPoints: number;
  /** 是否在本月计划内；未计划任务不进 estimatedMax。 */
  isPlanned: boolean;
  acceptanceResult: 'pass' | 'fail' | 'auto_pass' | null;
  /** 跨月任务信息：以前月份已预分合计、本月预分。 */
  crossMonth?: {
    prepaidBefore: number;
    prepaidThisMonth: number;
  };
}

export interface RealtimeInput {
  /** 当前月份，格式 YYYY-MM。 */
  currentMonth: string;
  /** 以前月份已发布结算的分数，由上游从结算表查好传入。 */
  settledPrevious: number;
  /** A/B/C/D 计划分，用于 estimatedMax 封顶。 */
  planCap?: Partial<Record<RealtimeCategory, number>>;
  tasks: readonly RealtimeTaskInput[];
}

export interface TaskLayerShare {
  id: string;
  confirmed: number;
  pending: number;
  estimatedMax: number;
}

export interface RealtimeLayers {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  total: number;
  perTask: TaskLayerShare[];
}

const round2 = (x: number): number => Math.round(x * 100) / 100;

const CATEGORIES: readonly RealtimeCategory[] = ['A', 'B', 'C', 'D'];

const NON_CROSS_IN_PROGRESS_STATUSES: ReadonlySet<RealtimeStatus> = new Set([
  'draft',
  'todo',
  'active',
  'blocked',
  'rejected',
]);

function computeTaskShare(task: RealtimeTaskInput): TaskLayerShare {
  const share: TaskLayerShare = {
    id: task.id,
    confirmed: 0,
    pending: 0,
    estimatedMax: 0,
  };

  if (task.status === 'cancelled' || task.status === 'closed') {
    return share;
  }

  const P = Math.max(0, task.planPoints);

  if (!task.crossMonth) {
    if (task.acceptanceResult === 'pass' || task.acceptanceResult === 'auto_pass') {
      share.confirmed = round2(P);
      return share;
    }

    if (task.status === 'pending') {
      share.pending = round2(P);
      return share;
    }

    if (
      (NON_CROSS_IN_PROGRESS_STATUSES.has(task.status) || task.acceptanceResult === 'fail') &&
      task.isPlanned &&
      P > 0
    ) {
      share.estimatedMax = round2(P);
    }

    return share;
  }

  const prepaidBefore = Math.max(0, task.crossMonth.prepaidBefore);
  const prepaidThisMonth = Math.max(0, task.crossMonth.prepaidThisMonth);
  const remaining = Math.max(0, P - prepaidBefore);
  const prepay = Math.min(
    prepaidThisMonth,
    Math.max(0, 0.8 * P - prepaidBefore),
    remaining,
  );

  if (task.acceptanceResult === 'pass' || task.acceptanceResult === 'auto_pass') {
    share.confirmed = round2(remaining);
    share.pending = 0;
    share.estimatedMax = 0;
    return share;
  }

  if (task.status === 'pending') {
    share.confirmed = round2(prepay);
    share.pending = round2(Math.max(0, remaining - prepay));
    share.estimatedMax = 0;
    return share;
  }

  if (NON_CROSS_IN_PROGRESS_STATUSES.has(task.status) || task.acceptanceResult === 'fail') {
    share.confirmed = round2(prepay);
    share.pending = 0;
    share.estimatedMax = task.isPlanned ? round2(Math.max(0, remaining - prepay)) : 0;
    return share;
  }

  return share;
}

export function computeRealtimeLayers(input: RealtimeInput): RealtimeLayers {
  const settled = round2(Math.max(0, input.settledPrevious));
  const perTask: TaskLayerShare[] = [];

  const confirmedByCategory: Record<RealtimeCategory, number> = { A: 0, B: 0, C: 0, D: 0 };
  const pendingByCategory: Record<RealtimeCategory, number> = { A: 0, B: 0, C: 0, D: 0 };
  const estimatedRawByCategory: Record<RealtimeCategory, number> = { A: 0, B: 0, C: 0, D: 0 };
  const plannedTotalByCategory: Record<RealtimeCategory, number> = { A: 0, B: 0, C: 0, D: 0 };

  let confirmedSum = 0;
  let pendingSum = 0;

  for (const task of input.tasks) {
    const share = computeTaskShare(task);
    perTask.push(share);

    confirmedSum += share.confirmed;
    pendingSum += share.pending;

    confirmedByCategory[task.category] += share.confirmed;
    pendingByCategory[task.category] += share.pending;
    estimatedRawByCategory[task.category] += share.estimatedMax;

    if (task.isPlanned) {
      const P = Math.max(0, task.planPoints);
      if (task.crossMonth) {
        const prepaidBefore = Math.max(0, task.crossMonth.prepaidBefore);
        plannedTotalByCategory[task.category] += Math.max(0, P - prepaidBefore);
      } else {
        plannedTotalByCategory[task.category] += P;
      }
    }
  }

  let estimatedMaxSum = 0;

  for (const category of CATEGORIES) {
    const plannedTotal = plannedTotalByCategory[category] ?? 0;
    const cap = input.planCap?.[category] ?? plannedTotal;
    const confirmed = confirmedByCategory[category] ?? 0;
    const pending = pendingByCategory[category] ?? 0;
    const rawEstimated = estimatedRawByCategory[category] ?? 0;
    const allowed = Math.max(0, cap - confirmed - pending);
    const adjusted = Math.min(rawEstimated, allowed);
    estimatedMaxSum += adjusted;
  }

  const confirmed = round2(confirmedSum);
  const pending = round2(pendingSum);
  const estimatedMax = round2(estimatedMaxSum);
  const total = round2(settled + confirmed + pending + estimatedMax);

  return {
    settled,
    confirmed,
    pending,
    estimatedMax,
    total,
    perTask,
  };
}
