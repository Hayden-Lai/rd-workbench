import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { PointsModule } from '../points/points.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { DashboardController } from './dashboard.controller';
import { DashboardRepository } from './dashboard.repository';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [DbModule, PointsModule, RbacModule, TasksCrudModule],
  controllers: [DashboardController],
  providers: [
    DashboardService,
    DashboardRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [DashboardService],
})
export class DashboardModule {}
