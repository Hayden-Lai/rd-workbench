import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { TasksCrudModule } from '../tasks/crud/tasks-crud.module';
import { AppealsController } from './appeals.controller';
import { AppealsRepository } from './appeals.repository';
import { AppealsService } from './appeals.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule, TasksCrudModule],
  controllers: [AppealsController],
  providers: [
    AppealsService,
    AppealsRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [AppealsService],
})
export class AppealsModule {}
