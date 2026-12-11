import { Module } from '@nestjs/common';

import { AuthModule } from './modules/auth/auth.module';
import { DbModule } from './db/db.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [DbModule, HealthModule, AuthModule],
})
export class AppModule {}
