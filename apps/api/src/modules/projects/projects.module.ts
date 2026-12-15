import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
