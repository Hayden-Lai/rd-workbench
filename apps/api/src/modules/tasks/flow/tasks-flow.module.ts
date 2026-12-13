import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { TasksCrudModule } from '../crud/tasks-crud.module';
import { TasksFlowController } from './tasks-flow.controller';
import { TasksFlowRepository } from './tasks-flow.repository';
import { TasksFlowService } from './tasks-flow.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule, TasksCrudModule],
  controllers: [TasksFlowController],
  providers: [
    TasksFlowService,
    TasksFlowRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [TasksFlowService],
})
export class TasksFlowModule {}
