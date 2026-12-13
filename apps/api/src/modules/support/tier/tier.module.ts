import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { TierController } from './tier.controller';
import { TierRepository } from './tier.repository';
import { TierService } from './tier.service';

@Module({
  imports: [DbModule, AuditModule, RbacModule],
  controllers: [TierController],
  providers: [
    TierService,
    TierRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [TierService],
})
export class TierModule {}
