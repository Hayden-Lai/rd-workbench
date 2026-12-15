export type IsWorkday = (dateStr: string) => boolean;

function parseDate(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error('无效日期字符串');
  }

  const yearText = match[1];
  const monthText = match[2];
  const dayText = match[3];

  if (!yearText || !monthText || !dayText) {
    throw new Error('无效日期字符串');
  }

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。默认周六周日为休息日。 */
export function isWorkday(dateStr: string): boolean {
  const day = parseDate(dateStr).getUTCDay();
  return day !== 0 && day !== 6;
}

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number {
  let count = 0;
  let cursor = parseDate(fromInclusive);
  const end = parseDate(toExclusive);

  while (cursor < end) {
    if (isWorkdayFn(formatDate(cursor))) {
      count += 1;
    }
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
  }

  return count;
}

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。n=0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string {
  if (n === 0) {
    return dateStr;
  }

  let cursor = parseDate(dateStr);
  let added = 0;

  while (added < n) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    if (isWorkdayFn(formatDate(cursor))) {
      added += 1;
    }
  }

  return formatDate(cursor);
}
