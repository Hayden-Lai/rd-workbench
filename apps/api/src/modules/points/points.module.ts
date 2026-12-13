import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { PointsController } from './points.controller';
import { PointsRepository } from './points.repository';
import { PointsService } from './points.service';

@Module({
  imports: [DbModule, RbacModule, TasksCrudModule],
  controllers: [PointsController],
  providers: [
    PointsService,
    PointsRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [PointsService],
})
export class PointsModule {}
