import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { forbidden } from '../../common/errors';
import { AuthUser } from '../../common/middleware';
import { OrderService } from '../orders/order.service';
import { AdminReads } from './admin.reads';

// Protection Proxy: checks the caller is an admin, then forwards to the real reads.
// This repeats the route-level role check on purpose, so reads stay safe if a route is miswired.
@injectable()
export class AdminService {
  constructor(
    @inject(TYPES.AdminReads) private reads: AdminReads,
    @inject(TYPES.OrderService) private orders: OrderService,
  ) {}

  listOrders(actor: AuthUser) {
    this.assertAdmin(actor);
    return this.reads.listOrders();
  }

  listPayments(actor: AuthUser) {
    this.assertAdmin(actor);
    return this.reads.listPayments();
  }

  ship(actor: AuthUser, orderId: number) {
    this.assertAdmin(actor);
    return this.orders.ship(orderId);
  }

  private assertAdmin(actor: AuthUser) {
    if (actor.role !== 'admin') throw forbidden();
  }
}
