import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface CartItem {
  product_id: number;
  name: string;
  price: number; // current price, re-read from products every time
  quantity: number;
  active: boolean;
}

@injectable()
export class CartRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  async findOrCreateId(customerId: number): Promise<number> {
    await this.db('carts').insert({ customer_id: customerId }).onConflict('customer_id').ignore();
    const cart = await this.db('carts').where({ customer_id: customerId }).first();
    return cart.id;
  }

  items(cartId: number): Promise<CartItem[]> {
    return this.db('cart_items as ci')
      .join('products as p', 'p.id', 'ci.product_id')
      .where('ci.cart_id', cartId)
      .orderBy('p.id')
      .select('p.id as product_id', 'p.name', 'p.price', 'p.active', 'ci.quantity');
  }

  async setItem(cartId: number, productId: number, quantity: number) {
    await this.db('cart_items')
      .insert({ cart_id: cartId, product_id: productId, quantity })
      .onConflict(['cart_id', 'product_id'])
      .merge();
  }

  async removeItem(cartId: number, productId: number) {
    await this.db('cart_items').where({ cart_id: cartId, product_id: productId }).del();
  }

  async clear(cartId: number, db: Knex = this.db) {
    await db('cart_items').where({ cart_id: cartId }).del();
  }
}
