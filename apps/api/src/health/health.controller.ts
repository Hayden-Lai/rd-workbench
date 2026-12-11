import { Controller, Get, Inject } from '@nestjs/common';
import { DB_HEALTH_CHECK } from '../db/db.tokens';

/** 健康检查控制器：返回服务与数据库状态。 */
@Controller('health')
export class HealthController {
  constructor(
    @Inject(DB_HEALTH_CHECK) private readonly checkDb: () => Promise<boolean>,
  ) {}

  @Get()
  async check(): Promise<{ status: string; db: boolean }> {
    const db = await this.checkDb();
    return { status: db ? 'ok' : 'degraded', db };
  }
}
