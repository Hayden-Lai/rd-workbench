import type { JobDeps } from './types';
import { ensurePeriodRow } from '../../modules/period/period.repository';
import { shanghaiMonthAndNext } from '../../modules/period/period.utils';

/**
 * 每月 1 日 00:05（Asia/Shanghai）执行：确保现在所在月与下个月的 period 行存在。
 * SQL 幂等，重复执行不会产生重复行；新建时写入 period.create 审计。
 */
export async function periodEnsureHandler(
  now: Date,
  deps: JobDeps,
): Promise<number> {
  const { month, next } = shanghaiMonthAndNext(now);

  return deps.db.tx(async (q) => {
    let created = 0;

    for (const item of [month, next]) {
      const result = await ensurePeriodRow(q, item);
      if (result.created) {
        created += 1;
        await deps.audit.write(
          {
            actorId: null,
            action: 'period.create',
            targetType: 'period',
            targetId: String(result.id),
            after: { month: item, status: result.status },
            reason: '定时任务自动创建期间',
          },
          q,
        );
      }
    }

    return created;
  });
}
