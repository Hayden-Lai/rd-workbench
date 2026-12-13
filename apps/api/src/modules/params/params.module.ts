import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { ParamsController } from './params.controller';
import { ParamsRepository } from './params.repository';
import { ParamsService } from './params.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule],
  controllers: [ParamsController],
  providers: [
    ParamsService,
    ParamsRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [ParamsService],
})
export class ParamsModule {}
