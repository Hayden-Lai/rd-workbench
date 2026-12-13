import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { CycleChangeController } from './cycle-change.controller';
import { CycleChangeRepository } from './cycle-change.repository';
import { CycleChangeService } from './cycle-change.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule, TasksCrudModule],
  controllers: [CycleChangeController],
  providers: [
    CycleChangeService,
    CycleChangeRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [CycleChangeService],
})
export class CycleChangeModule {}
