import { Module } from '@nestjs/common';

import { AuditService } from './audit.service';

/**
 * 审计模块：提供审计日志写入服务。
 * DbModule 为全局模块，无需重复导入。
 */
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
