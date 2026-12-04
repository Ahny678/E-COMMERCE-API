import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { EventBus } from '../../common/events';
import { badRequest, conflict } from '../../common/errors';
import { InventoryService } from '../inventory/inventory.service';
import { OrderService } from '../orders/order.service';
import { PaymentRepository } from './payment.repository';
import { PaymentProvider } from './providers/payment.provider';

export interface PayInput {
  orderId: number;
  provider: string;
  method: string;
  reference: string;
  simulate?: 'success' | 'failure';
}

@injectable()
export class PaymentService {
  constructor(
    @inject(TYPES.Db) private db: Knex,
    @inject(TYPES.PaymentRepository) private payments: PaymentRepository,
    @inject(TYPES.PaymentProviders) private providers: PaymentProvider[],
    @inject(TYPES.OrderService) private orders: OrderService,
    @inject(TYPES.InventoryService) private inventory: InventoryService,
    @inject(TYPES.EventBus) private bus: EventBus,
  ) {}

  listAll() {
    return this.payments.listAll();
  }

  async pay(customerId: number, input: PayInput) {
    const order = await this.orders.get(customerId, input.orderId);

    // Idempotency: a retry with a known reference returns the original result, no side effects.
    const existing = await this.payments.findByRef(input.reference);
    if (existing) {
      if (existing.order_id !== order.id) throw conflict('Reference already used');
      return existing;
    }

    if (order.status !== 'Processing') throw conflict('Order is not awaiting payment');

    const provider = this.providers.find((p) => p.name === input.provider);
    if (!provider || !provider.methods.includes(input.method)) {
      throw badRequest('Unsupported provider or method');
    }

    const result = await provider.charge({
      amount: order.total,
      method: input.method,
      reference: input.reference,
      simulate: input.simulate,
    });
    const paid = result.status === 'success';

    // Record the attempt and, on success, deduct stock and mark the order Paid together.
    const payment = await this.db.transaction(async (trx) => {
      const created = await this.payments.create(
        {
          order_id: order.id,
          provider: provider.name,
          method: input.method,
          amount: order.total,
          status: result.status,
          provider_ref: result.providerRef,
        },
        trx,
      );
      if (created && paid) {
        for (const item of [...order.items].sort((a, b) => a.product_id - b.product_id)) {
          await this.inventory.deduct(item.product_id, item.quantity, trx);
        }
        await this.orders.transition(order.id, 'Paid', trx);
      }
      return created;
    });
    if (!payment) return (await this.payments.findByRef(result.providerRef))!; // lost a race: already applied

    // Events fire after commit so listeners never see uncommitted data.
    await this.bus.emit('payment.completed', {
      customerId,
      orderId: order.id,
      status: payment.status,
      providerRef: payment.provider_ref,
    });
    if (paid) {
      await this.bus.emit('order.status_changed', { customerId, orderId: order.id, status: 'Paid' });
    }
    return payment;
  }
}
