import { Public } from '../common/decorators/require-perm.decorator';
import { Controller, Get, Inject, Optional } from '@nestjs/common';
import { DB_HEALTH_CHECK } from '../db/db.tokens';

type DbHealthCheck = () => Promise<boolean>;

@Public()
@Controller('health')
export class HealthController {
  constructor(
    @Optional()
    @Inject(DB_HEALTH_CHECK)
    private readonly dbHealthCheck?: DbHealthCheck,
  ) {}

  @Get()
  async check(): Promise<{
    status: 'ok';
    version: string;
    db: 'up' | 'down';
  }> {
    const healthCheck = this.dbHealthCheck;
    const db =
      healthCheck === undefined
        ? 'down'
        : (await healthCheck())
          ? 'up'
          : 'down';
    return { status: 'ok', version: '0.1.0', db };
  }
}
