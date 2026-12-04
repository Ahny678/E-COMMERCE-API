import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { EventBus } from '../../common/events';
import { UserRepository } from '../auth/user.repository';
import { Dispatcher } from './dispatcher';
import { NotificationRepository } from './notification.repository';

@injectable()
export class NotificationService {
  constructor(
    @inject(TYPES.EventBus) private bus: EventBus,
    @inject(TYPES.UserRepository) private users: UserRepository,
    @inject(TYPES.Dispatcher) private dispatcher: Dispatcher,
    @inject(TYPES.NotificationRepository) private notifications: NotificationRepository,
  ) {}

  // Subscribes to events once at startup (Observer). Payments/Orders never call this module.
  listen() {
    this.bus.on('payment.completed', (e) =>
      this.notify(e.customerId, `payment:${e.providerRef}`, `Payment ${e.status} for order #${e.orderId}`),
    );
    this.bus.on('order.status_changed', (e) =>
      this.notify(e.customerId, `order:${e.orderId}:${e.status}`, `Order #${e.orderId} is now ${e.status}`),
    );
  }

  inbox(customerId: number) {
    return this.notifications.inbox(customerId);
  }

  private async notify(customerId: number, key: string, message: string) {
    const user = await this.users.findById(customerId);
    if (user) await this.dispatcher.dispatch(user.notification_channels, { customerId, key, message });
  }
}
