import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/guards/auth.guard';

import { AuthModule } from './modules/auth/auth.module';
import { DbModule } from './db/db.module';
import { HealthModule } from './health/health.module';
import { RbacModule } from './modules/rbac/rbac.module';

@Module({
  imports: [DbModule, HealthModule, AuthModule, RbacModule],
  // 全局默认拒绝：未标注 @Public 或 @RequirePerm 的路由一律 403
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
