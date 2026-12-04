import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { OrderService } from '../orders/order.service';
import { PaymentService } from '../payments/payment.service';

// The real subject: unguarded reads across all customers. Only reachable through AdminService.
@injectable()
export class AdminReads {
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
}
