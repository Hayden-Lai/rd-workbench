import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { RolesController } from './roles.controller';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule],
  controllers: [RolesController],
  providers: [
    RolesService,
    RolesRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [RolesService, RolesRepository],
})
export class RolesModule {}
