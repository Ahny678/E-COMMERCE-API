import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Inventory {
  product_id: number;
  quantity: number;
  reserved: number;
}

@injectable()
export class InventoryRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  find(productId: number): Promise<Inventory | undefined> {
    return this.db<Inventory>('inventory').where({ product_id: productId }).first();
  }

  async setQuantity(productId: number, quantity: number): Promise<Inventory | undefined> {
    const [row] = await this.db<Inventory>('inventory')
      .where({ product_id: productId })
      .update({ quantity })
      .returning('*');
    return row;
  }

  // Single atomic statement: only succeeds if enough unreserved stock remains.
  async reserve(productId: number, qty: number, db: Knex = this.db): Promise<boolean> {
    const updated = await db('inventory')
      .where({ product_id: productId })
      .whereRaw('quantity - reserved >= ?', [qty])
      .increment('reserved', qty);
    return updated > 0;
  }

  // Payment succeeded: stock leaves the shelf and the reservation is released.
  async deduct(productId: number, qty: number, db: Knex = this.db): Promise<boolean> {
    const updated = await db('inventory')
      .where({ product_id: productId })
      .where('reserved', '>=', qty)
      .decrement({ quantity: qty, reserved: qty });
    return updated > 0;
  }
}
