import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { EventBus } from '../../common/events';
import { conflict, notFound } from '../../common/errors';
import { NewOrder } from './order.factory';
import { OrderRepository, OrderStatus } from './order.repository';

// Lifecycle: Processing -> Paid -> Shipped. Each target status has one valid previous status.
const PREVIOUS: Record<'Paid' | 'Shipped', OrderStatus> = { Paid: 'Processing', Shipped: 'Paid' };

@injectable()
export class OrderService {
  constructor(
    @inject(TYPES.OrderRepository) private orders: OrderRepository,
    @inject(TYPES.EventBus) private bus: EventBus,
  ) {}

  create(order: NewOrder, trx?: Knex) {
    return this.orders.create(order, trx);
  }

  list(customerId: number) {
    return this.orders.listByCustomer(customerId);
  }

  listAll() {
    return this.orders.listAll();
  }

  async get(customerId: number, id: number) {
    const order = await this.orders.find(customerId, id);
    if (!order) throw notFound('Order not found');
    return order;
  }

  // Does not emit: callers inside a transaction emit after it commits.
  async transition(id: number, to: 'Paid' | 'Shipped', trx?: Knex) {
    const row = await this.orders.transition(id, PREVIOUS[to], to, trx);
    if (!row) throw conflict(`Order cannot move to ${to}`);
    return row;
  }

  async ship(id: number) {
    if (!(await this.orders.findById(id))) throw notFound('Order not found');
    const row = await this.transition(id, 'Shipped');
    await this.bus.emit('order.status_changed', {
      customerId: row.customer_id,
      orderId: id,
      status: 'Shipped',
    });
    return row;
  }
}
