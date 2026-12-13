import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { TasksCrudController } from './tasks-crud.controller';
import { TasksCrudRepository } from './tasks-crud.repository';
import { TasksCrudService } from './tasks-crud.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [TasksCrudController],
  providers: [
    TasksCrudService,
    TasksCrudRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [TasksCrudService, TasksCrudRepository],
})
export class TasksCrudModule {}
