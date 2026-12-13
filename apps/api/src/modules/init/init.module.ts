import { Module, type OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { FastifyInstance } from 'fastify';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { InitController } from './init.controller';
import { InitEndpointGuard } from './init-endpoint.guard';
import { isInitExemptPath, replyInitRequired } from './init-gate.middleware';
import { InitRepository } from './init.repository';
import { InitService } from './init.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [InitController],
  providers: [
    InitService,
    InitRepository,
    InitEndpointGuard,
    { provide: Clock, useValue: clock },
  ],
  exports: [InitService, InitRepository],
})
export class InitModule implements OnModuleInit {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly initRepository: InitRepository,
  ) {}

  /**
   * 初始化门禁用 Fastify onRequest 钩子而不是 Nest 中间件：
   * Nest 的 middie 兼容层会改写 request.url，拿不到原始路径。
   * 钩子在路由前执行，未初始化时业务接口统一返回 RULE_INIT_REQUIRED。
   */
  onModuleInit(): void {
    const fastify = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    fastify.addHook('onRequest', async (request, reply) => {
      if (isInitExemptPath(request.url)) {
        return;
      }
      const initialized = await this.initRepository.isInitialized();
      if (!initialized) {
        replyInitRequired(request, reply);
      }
    });
  }
}
