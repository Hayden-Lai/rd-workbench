/**
 * 跨月预分与补足纯函数引擎。
 *
 * 舍入规则依据 ADR-0007：预分每月四舍五入到 0.1，
 * 验收通过月补足剩余分值，使合计恰好等于任务总分 P。
 * 本模块不依赖 Nest、数据库或 Clock。
 */

const EPSILON = 1e-9;

function sum(values: readonly number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}

function validateDm(Dm: readonly number[]): void {
  if (Dm.length === 0) {
    throw new Error('各月人天不能为空');
  }
  if (Dm.some((value) => !(value > 0))) {
    throw new Error('各月人天必须大于 0');
  }
}

function assertSameLength(
  Dm: readonly number[],
  prepaidMonths: readonly number[],
  D: number,
): void {
  if (Dm.length !== prepaidMonths.length) {
    throw new Error(
      `预分月份数量必须与计划月份数量一致（计划 ${Dm.length} 个月，总人天 ${D}）`,
    );
  }
}

/** 四舍五入到 0.1，加入极小值避免浮点边界误差。 */
export function round1(x: number): number {
  return Math.round(x * 10 + 1e-9) / 10;
}

/**
 * 计算各月预分。
 * Dm 非空且每项大于 0；各月人天之和必须等于总人天 D（容差 1e-9）。
 */
export function prepayPlan(
  P: number,
  D: number,
  Dm: number[],
): { months: number[]; totalPrepaid: number } {
  validateDm(Dm);

  const plannedTotal = sum(Dm);
  if (Math.abs(plannedTotal - D) > EPSILON) {
    throw new Error('各月人天之和必须等于总人天');
  }

  const months = Dm.map((month) => round1((P * 0.8 * month) / D));
  const totalPrepaid = round1(sum(months));

  return { months, totalPrepaid };
}

/**
 * 计算验收结算月发放。
 * - acceptedMonthIndex === -1：验收不通过，保留已预分，不补尾款。
 * - acceptedMonthIndex === 0：第 1 月即通过，第 1 月发 P，后续不再发。
 * - acceptedMonthIndex === k（1 ≤ k < Dm.length）：前 k 月保留预分，
 *   第 k 月补足到 P，k 之后为 0，合计恒为 P。
 */
export function settleMonth(
  P: number,
  D: number,
  Dm: number[],
  acceptedMonthIndex: number,
  prepaidMonths: number[],
): { months: number[]; total: number } {
  assertSameLength(Dm, prepaidMonths, D);

  if (
    !Number.isInteger(acceptedMonthIndex) ||
    acceptedMonthIndex < -1 ||
    acceptedMonthIndex >= Dm.length
  ) {
    throw new Error('验收月份索引越界');
  }

  if (acceptedMonthIndex === -1) {
    return {
      months: [...prepaidMonths],
      total: round1(sum(prepaidMonths)),
    };
  }

  const months = Array.from({ length: Dm.length }, () => 0);

  if (acceptedMonthIndex === 0) {
    months[0] = P;
    return { months, total: P };
  }

  for (let i = 0; i < acceptedMonthIndex; i += 1) {
    months[i] = prepaidMonths[i] ?? 0;
  }

  const already = round1(sum(prepaidMonths.slice(0, acceptedMonthIndex)));
  months[acceptedMonthIndex] = round1(P - already);

  return { months, total: P };
}

/**
 * 取消任务时冲销已预分。
 * 返回的取消月为负的冲销合计，月度总分是否小于 0 由调用方取 max(0, …) 兜底。
 */
export function cancelMonth(
  P: number,
  D: number,
  Dm: number[],
  cancelledMonthIndex: number,
  prepaidMonths: number[],
): { months: number[]; reversed: number; total: number } {
  assertSameLength(Dm, prepaidMonths, D);

  if (
    !Number.isInteger(cancelledMonthIndex) ||
    cancelledMonthIndex < 0 ||
    cancelledMonthIndex >= Dm.length
  ) {
    throw new Error(`取消月份索引越界：${cancelledMonthIndex}（任务总分 ${P}）`);
  }

  const reversed = round1(sum(prepaidMonths.slice(0, cancelledMonthIndex + 1)));

  const months = Array.from({ length: Dm.length }, () => 0);
  for (let i = 0; i < cancelledMonthIndex; i += 1) {
    months[i] = prepaidMonths[i] ?? 0;
  }
  months[cancelledMonthIndex] = -reversed;

  return { months, reversed, total: round1(sum(months)) };
}

/**
 * 跨月预分校验：返回预分上限、累计预分，以及是否需要经理复盘。
 */
export function validateCrossMonth(
  P: number,
  D: number,
  Dm: number[],
): { needsReview: boolean; maxPrepaid: number; totalPrepaid: number } {
  const maxPrepaid = round1(P * 0.8);
  const totalPrepaid = prepayPlan(P, D, Dm).totalPrepaid;

  return {
    needsReview: Dm.length > 3,
    maxPrepaid,
    totalPrepaid,
  };
}
