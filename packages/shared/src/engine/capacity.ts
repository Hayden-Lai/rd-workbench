/**
 * 容量、缓冲、负荷与 WIP 预警纯函数模块。
 *
 * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
 * 不读取环境变量、不使用 Date。
 */

/** 将数值四舍五入到 0.5 颗粒。 */
export function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

/** 计算标准容量、缓冲与总容量。 */
export function computeCapacity(
  workdays: number,
  bufferRatio = 0.1,
): { standardCapacity: number; buffer: number; totalCapacity: number } {
  const standardCapacity = roundToHalf(workdays * (1 - bufferRatio));
  const buffer = roundToHalf(workdays * bufferRatio);
  const totalCapacity = standardCapacity + buffer;
  return { standardCapacity, buffer, totalCapacity };
}

/** 计算负荷率，保留两位小数；标准容量为 0 时返回 0。 */
export function computeLoadRate(plannedDays: number, standardCapacity: number): number {
  if (standardCapacity === 0) {
    return 0;
  }
  return Math.round((plannedDays / standardCapacity) * 100) / 100;
}

/** 根据负荷率与连续超 110% 周数返回预警级别。 */
export function getLoadWarning(
  loadRate: number,
  consecutiveWeeksOver110: number,
): { level: 'none' | 'warning' | 'danger'; mustReduce: boolean } {
  if (loadRate > 1.1) {
    return {
      level: 'danger',
      mustReduce: consecutiveWeeksOver110 >= 2,
    };
  }
  return {
    level: 'none',
    mustReduce: false,
  };
}

/** 根据 WIP 数量返回预警级别与提示文案。 */
export function getWipWarning(wip: number): {
  level: 'none' | 'warning' | 'confirm';
  message: string;
} {
  if (wip <= 2) {
    return { level: 'none', message: '' };
  }
  if (wip === 3) {
    return {
      level: 'warning',
      message: 'WIP 超过 2，请注意并行任务数量',
    };
  }
  return {
    level: 'confirm',
    message: 'WIP 超过 3，需要确认是否继续接单',
  };
}
