import { Injectable } from '@nestjs/common';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { NotificationRepository } from '../notification.repository';
import type { NotificationChannel, NotificationEvent } from '../notification.types';

export interface InAppContent {
  title: string;
  body: string;
  link: string | null;
}

@Injectable()
export class InAppChannel implements NotificationChannel {
  constructor(
    private readonly repository: NotificationRepository,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async send(
    event: NotificationEvent,
    userId: number,
    vars: Record<string, unknown>,
  ): Promise<{ status: 'sent' }> {
    const now = this.clock.now();
    await this.db.tx((q) =>
      this.deliver(q, event, userId, this.toContent(vars), now),
    );
    return { status: 'sent' };
  }

  async deliver(
    q: Queryable,
    event: NotificationEvent,
    userId: number,
    content: InAppContent,
    now: Date,
  ): Promise<void> {
    await this.repository.insert(q, {
      userId,
      event,
      title: content.title,
      body: content.body,
      link: content.link,
      now,
    });
  }

  private toContent(vars: Record<string, unknown>): InAppContent {
    return {
      title: typeof vars.title === 'string' ? vars.title : '',
      body: typeof vars.body === 'string' ? vars.body : '',
      link: typeof vars.link === 'string' ? vars.link : null,
    };
  }
}
