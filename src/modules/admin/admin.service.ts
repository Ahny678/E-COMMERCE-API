import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { OrderService } from '../orders/order.service';
import { PaymentService } from '../payments/payment.service';

// Admin-only access is enforced once, by the route chain (adminOnly) on AdminController.
@injectable()
export class AdminService {
  constructor(
    @inject(TYPES.OrderService) private orders: OrderService,
    @inject(TYPES.PaymentService) private payments: PaymentService,
  ) {}

  listOrders() {
    return this.orders.listAll();
  }

  listPayments() {
    return this.payments.listAll();
  }

  ship(orderId: number) {
    return this.orders.ship(orderId);
  }
}
