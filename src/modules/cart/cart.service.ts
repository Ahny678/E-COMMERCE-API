import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { ProductService } from '../products/product.service';
import { CartRepository } from './cart.repository';

@injectable()
export class CartService {
  constructor(
    @inject(TYPES.CartRepository) private carts: CartRepository,
    @inject(TYPES.ProductService) private products: ProductService,
  ) {}

  async get(customerId: number) {
    const cartId = await this.carts.findOrCreateId(customerId);
    const items = await this.carts.items(cartId);
    const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return { items, total };
  }

  // Add or update: sets the quantity for a product.
  async setItem(customerId: number, productId: number, quantity: number) {
    await this.products.get(productId); // 404 if missing or inactive
    const cartId = await this.carts.findOrCreateId(customerId);
    await this.carts.setItem(cartId, productId, quantity);
    return this.get(customerId);
  }

  async removeItem(customerId: number, productId: number) {
    const cartId = await this.carts.findOrCreateId(customerId);
    await this.carts.removeItem(cartId, productId);
    return this.get(customerId);
  }

  async clear(customerId: number, trx?: Knex) {
    const cartId = await this.carts.findOrCreateId(customerId);
    await this.carts.clear(cartId, trx);
  }
}
