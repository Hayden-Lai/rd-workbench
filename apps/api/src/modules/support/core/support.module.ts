import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { TasksCrudModule } from '../../tasks/crud/tasks-crud.module';
import { TierModule } from '../tier/tier.module';
import { SupportController } from './support.controller';
import { SupportRepository } from './support.repository';
import { SupportService } from './support.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule, TasksCrudModule, TierModule],
  controllers: [SupportController],
  providers: [
    SupportService,
    SupportRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [SupportService],
})
export class SupportModule {}
