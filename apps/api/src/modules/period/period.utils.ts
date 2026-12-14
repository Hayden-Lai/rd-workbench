const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export interface ShanghaiMonthPair {
  month: string;
  next: string;
}

/**
 * 按 UTC+8 换算 Asia/Shanghai 自然月，返回当前月与下个月的 YYYY-MM。
 * 避免依赖服务器本地时区；供启动、HTTP 服务与定时任务共用。
 */
export function shanghaiMonthAndNext(now: Date): ShanghaiMonthPair {
  const shanghai = new Date(now.getTime() + SHANGHAI_OFFSET_MS);
  const year = shanghai.getUTCFullYear();
  const monthNumber = shanghai.getUTCMonth() + 1;

  const month = `${year}-${pad2(monthNumber)}`;
  const next =
    monthNumber === 12
      ? `${year + 1}-01`
      : `${year}-${pad2(monthNumber + 1)}`;

  return { month, next };
}

/** 测试环境（NODE_ENV=test 或存在 VITEST）下跳过启动时期间确保，避免影响现有测试。 */
export function shouldEnsureOnBoot(env: NodeJS.ProcessEnv): boolean {
  if (env.NODE_ENV === 'test') {
    return false;
  }
  if (env.VITEST !== undefined) {
    return false;
  }
  return true;
}
