import {
  Global,
  Inject,
  Injectable,
  Logger,
  Module,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import PgBoss from 'pg-boss';

import { loadConfig } from '../config/env';
import { DbModule } from '../db/db.module';
import { DbService } from '../db/db.service';
import { JobRegistry, registerSchedules } from './registry';

export const PGBOSS_INSTANCE = 'PGBOSS_INSTANCE';

type BossInstance = PgBoss | null;

function isJobsEnabled(): boolean {
  const config = loadConfig(process.env);
  if (config.JOBS_ENABLED === 'false') {
    return false;
  }
  // 集成测试默认不启动 job，避免每个测试库都跑一次 pg-boss 迁移；
  // 需要覆盖时显式设置 JOBS_ENABLED=true。
  if (process.env.NODE_ENV === 'test' && process.env.JOBS_ENABLED === undefined) {
    return false;
  }
  return true;
}

@Injectable()
export class BossLifecycle implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(BossLifecycle.name);

  constructor(
    @Inject(PGBOSS_INSTANCE) private readonly boss: BossInstance,
    private readonly registry: JobRegistry,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.boss) {
      return;
    }
    try {
      await this.boss.start();
      this.logger.log('pg-boss 已启动（schema=pgboss）');
    } catch (error) {
      this.logger.error(
        `pg-boss 启动失败，定时任务降级关闭：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onApplicationBootstrap(): Promise<void> {
    if (!this.boss) {
      return;
    }
    try {
      await registerSchedules(this.boss, this.registry);
    } catch (error) {
      this.logger.error(
        `定时任务注册失败：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.boss) {
      return;
    }
    try {
      await this.boss.stop();
    } catch (error) {
      this.logger.error(
        `pg-boss 停止失败：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

@Global()
@Module({
  imports: [DbModule],
  providers: [
    JobRegistry,
    {
      provide: PGBOSS_INSTANCE,
      inject: [DbService],
      useFactory: (db: DbService): BossInstance => {
        if (!isJobsEnabled()) {
          return null;
        }
        return new PgBoss({
          db: {
            executeSql: (text: string, values: unknown[]) =>
              db.query(text, values),
          },
          schema: 'pgboss',
          schedule: true,
          supervise: true,
          migrate: true,
        });
      },
    },
    BossLifecycle,
  ],
  exports: [PGBOSS_INSTANCE, JobRegistry],
})
export class BossModule {}
