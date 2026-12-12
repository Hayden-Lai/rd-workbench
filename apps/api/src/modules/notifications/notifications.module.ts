import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db.module';
import { Clock } from '../../common/clock/clock';
import { InAppChannel } from './channels/in-app.channel';
import { WeComChannel } from './channels/wecom.channel';
import { NotificationController } from './notification.controller';
import { NotificationRepository } from './notification.repository';
import { NotificationService } from './notification.service';

@Module({
  imports: [DbModule],
  controllers: [NotificationController],
  providers: [
    NotificationRepository,
    InAppChannel,
    WeComChannel,
    NotificationService,
    Clock,
  ],
  exports: [NotificationService],
})
export class NotificationsModule {}
