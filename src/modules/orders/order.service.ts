import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { notFound } from '../../common/errors';
import { NewOrder } from './order.factory';
import { OrderRepository } from './order.repository';

@injectable()
export class OrderService {
  constructor(@inject(TYPES.OrderRepository) private orders: OrderRepository) {}

  create(order: NewOrder, trx?: Knex) {
    return this.orders.create(order, trx);
  }

  list(customerId: number) {
    return this.orders.listByCustomer(customerId);
  }

  async get(customerId: number, id: number) {
    const order = await this.orders.find(customerId, id);
    if (!order) throw notFound('Order not found');
    return order;
  }
}
