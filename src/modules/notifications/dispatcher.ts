import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { NotificationRepository } from './notification.repository';

export interface Message {
  customerId: number;
  key: string; // unique per event, e.g. "order:7:Paid"
  message: string;
}

export interface Channel {
  send(msg: Message): Promise<void>;
}

// Mail and push are mocks: "sending" is recording the notification.
// A real channel would send only when record() returns true.
class RecordedChannel implements Channel {
  constructor(
    private name: string,
    private repo: NotificationRepository,
  ) {}

  async send(msg: Message) {
    await this.repo.record({
      customer_id: msg.customerId,
      channel: this.name,
      event_key: msg.key,
      message: msg.message,
    });
  }
}

// Dispatcher: sends to whichever channels the customer picked. Add a channel = add an entry.
@injectable()
export class Dispatcher {
  private channels: Record<string, Channel>;

  constructor(@inject(TYPES.NotificationRepository) repo: NotificationRepository) {
    this.channels = {
      mail: new RecordedChannel('mail', repo),
      'in-app': new RecordedChannel('in-app', repo),
      push: new RecordedChannel('push', repo),
    };
  }

  async dispatch(chosen: string[], msg: Message) {
    for (const name of chosen) await this.channels[name]?.send(msg);
  }
}
