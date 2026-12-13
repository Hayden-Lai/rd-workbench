import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock/clock';
import { DbModule } from '../../db/db.module';
import { SuggestionsController } from './suggestions.controller';
import { SuggestionsService } from './suggestions.service';

@Module({
  imports: [DbModule],
  controllers: [SuggestionsController],
  providers: [
    SuggestionsService,
    { provide: Clock, useValue: clock },
  ],
  exports: [SuggestionsService],
})
export class SuggestionsModule {}
