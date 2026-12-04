import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Payment {
  id: number;
  order_id: number;
  provider: string;
  method: string;
  amount: number;
  status: 'success' | 'failed';
  provider_ref: string;
}

@injectable()
export class PaymentRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  findByRef(providerRef: string): Promise<Payment | undefined> {
    return this.db<Payment>('payments').where({ provider_ref: providerRef }).first();
  }

  listAll(): Promise<Payment[]> {
    return this.db<Payment>('payments').orderBy('id', 'desc');
  }

  // Returns undefined when provider_ref already exists (a retried event).
  async create(data: Omit<Payment, 'id'>, db: Knex = this.db): Promise<Payment | undefined> {
    const [row] = await db<Payment>('payments')
      .insert(data)
      .onConflict('provider_ref')
      .ignore()
      .returning('*');
    return row;
  }
}
