/**
 * 工作日历纯函数模块。
 *
 * 时区固定 Asia/Shanghai，但日期字符串（YYYY-MM-DD）无时区信息，
 * 统一按 UTC 计算，避免本地时区影响。
 * 所有函数均为纯函数，不依赖外部状态。
 */

/** 解析 'YYYY-MM-DD' 为 UTC 毫秒时间戳。 */
function parseDate(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    throw new Error(`日期格式非法：${date}，应为 YYYY-MM-DD`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

/** 解析 'YYYY-MM' 为年份与月份索引（0 起）。 */
function parseMonth(month: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) {
    throw new Error(`月份格式非法：${month}，应为 YYYY-MM`);
  }
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
  };
}

/** 将 UTC 毫秒时间戳格式化为 'YYYY-MM-DD'。 */
function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 判断某日期是否为工作日。 */
export function isWorkday(
  date: string,
  holidays: string[],
  workdays: string[],
): boolean {
  const holidaySet = new Set(holidays);
  const workdaySet = new Set(workdays);

  if (holidaySet.has(date)) {
    return false;
  }
  if (workdaySet.has(date)) {
    return true;
  }

  const timestamp = parseDate(date);
  const dayOfWeek = new Date(timestamp).getUTCDay();
  return dayOfWeek !== 0 && dayOfWeek !== 6;
}

/** 计算某月的工作日数量。 */
export function workdaysInMonth(
  month: string,
  holidays: string[],
  workdays: string[],
): number {
  const { year, monthIndex } = parseMonth(month);
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  let count = 0;
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = formatDate(Date.UTC(year, monthIndex, day));
    if (isWorkday(date, holidays, workdays)) {
      count += 1;
    }
  }
  return count;
}

/** 返回某月第 n 个工作日的日期字符串，不存在则抛出错误。 */
export function nthWorkday(
  month: string,
  n: number,
  holidays: string[],
  workdays: string[],
): string {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`n 必须为正整数：${n}`);
  }

  const { year, monthIndex } = parseMonth(month);
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  let seen = 0;
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = formatDate(Date.UTC(year, monthIndex, day));
    if (isWorkday(date, holidays, workdays)) {
      seen += 1;
      if (seen === n) {
        return date;
      }
    }
  }

  throw new Error(`${month} 不存在第 ${n} 个工作日`);
}

/** 从 date 开始（不含当天），向后数 n 个工作日，返回结果日期字符串。 */
export function addWorkdays(
  date: string,
  n: number,
  holidays: string[],
  workdays: string[],
): string {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`n 必须为正整数：${n}`);
  }

  const start = parseDate(date);
  const DAY_MS = 24 * 60 * 60 * 1000;

  let cursor = start + DAY_MS;
  let found = 0;

  while (found < n) {
    const current = formatDate(cursor);
    if (isWorkday(current, holidays, workdays)) {
      found += 1;
      if (found === n) {
        return current;
      }
    }
    cursor += DAY_MS;
  }

  // 理论上不会到达此处，保留以安抚类型检查。
  throw new Error('无法计算工作日');
}
