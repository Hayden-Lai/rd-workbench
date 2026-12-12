import { Injectable } from '@nestjs/common';
import type { NotificationChannel, NotificationEvent } from '../notification.types';

@Injectable()
export class WeComChannel implements NotificationChannel {
  async send(
    event: NotificationEvent,
    userId: number,
    vars: Record<string, unknown>,
  ): Promise<{ status: 'disabled' }> {
    void event;
    void userId;
    void vars;
    return { status: 'disabled' };
  }
}
