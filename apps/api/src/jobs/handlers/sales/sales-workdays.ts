import { isWorkday } from '@rdw/shared';

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

export function shanghaiDate(date: Date): string {
  return new Date(date.getTime() + SHANGHAI_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

function parseUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** 从 date 往前数 n 个工作日，返回该日 00:00（Asia/Shanghai）。 */
export function subtractWorkdays(date: Date, n: number): Date {
  const cursor = parseUtc(shanghaiDate(date));
  let counted = 0;
  while (counted < n) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (isWorkday(cursor.toISOString().slice(0, 10), [], [])) {
      counted += 1;
    }
  }
  return new Date(`${cursor.toISOString().slice(0, 10)}T00:00:00+08:00`);
}

/** 两个时刻之间经过的完整工作日数量（不含结束日，含开始日之后的日期）。 */
export function workdaysBetween(from: Date, to: Date): number {
  const start = parseUtc(shanghaiDate(from));
  const end = parseUtc(shanghaiDate(to));
  let count = 0;
  while (start < end) {
    start.setUTCDate(start.getUTCDate() + 1);
    if (isWorkday(start.toISOString().slice(0, 10), [], [])) {
      count += 1;
    }
  }
  return count;
}
