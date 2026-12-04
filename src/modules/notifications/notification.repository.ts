import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Notification {
  id: number;
  customer_id: number;
  channel: string;
  event_key: string;
  message: string;
}

@injectable()
export class NotificationRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  // Returns false if this event was already delivered on this channel.
  async record(data: Omit<Notification, 'id'>): Promise<boolean> {
    const rows = await this.db('notifications')
      .insert(data)
      .onConflict(['event_key', 'channel'])
      .ignore()
      .returning('id');
    return rows.length > 0;
  }

  inbox(customerId: number): Promise<Notification[]> {
    return this.db<Notification>('notifications')
      .where({ customer_id: customerId, channel: 'in-app' })
      .orderBy('id', 'desc');
  }
}
