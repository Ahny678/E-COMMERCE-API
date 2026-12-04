import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { conflict, notFound } from '../../common/errors';
import { InventoryRepository } from './inventory.repository';

@injectable()
export class InventoryService {
  constructor(@inject(TYPES.InventoryRepository) private inventory: InventoryRepository) {}

  async get(productId: number) {
    const row = await this.inventory.find(productId);
    if (!row) throw notFound('Product not found');
    return { ...row, available: row.quantity - row.reserved };
  }

  async setQuantity(productId: number, quantity: number) {
    const current = await this.get(productId);
    if (quantity < current.reserved) throw conflict('Quantity is below reserved stock');
    await this.inventory.setQuantity(productId, quantity);
    return this.get(productId);
  }

  // Used by Checkout: blocks the order when stock is short.
  async reserve(productId: number, qty: number, trx?: Knex) {
    if (!(await this.inventory.reserve(productId, qty, trx))) {
      throw conflict(`Product ${productId} is out of stock`);
    }
  }

  async deduct(productId: number, qty: number, trx?: Knex) {
    if (!(await this.inventory.deduct(productId, qty, trx))) {
      throw conflict(`Product ${productId} has no reserved stock to deduct`);
    }
  }
}
