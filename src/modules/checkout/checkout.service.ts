import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { badRequest } from '../../common/errors';
import { AddressService } from '../addresses/address.service';
import { CartService } from '../cart/cart.service';
import { InventoryService } from '../inventory/inventory.service';
import { createOrderFromCart } from '../orders/order.factory';
import { OrderService } from '../orders/order.service';
import { calculateDiscount } from './discount';

// Facade: the one entry point that coordinates cart, address, discount, stock and order.
@injectable()
export class CheckoutService {
  constructor(
    @inject(TYPES.Db) private db: Knex,
    @inject(TYPES.CartService) private cart: CartService,
    @inject(TYPES.AddressService) private addresses: AddressService,
    @inject(TYPES.InventoryService) private inventory: InventoryService,
    @inject(TYPES.OrderService) private orders: OrderService,
  ) {}

  async checkout(customerId: number, addressId: number, discountCode?: string) {
    const cart = await this.cart.get(customerId);
    if (cart.items.some((i) => !i.active)) throw badRequest('Cart has unavailable products');

    const address = await this.addresses.get(customerId, addressId);
    const discount = calculateDiscount(discountCode, cart.total);
    const order = createOrderFromCart(customerId, cart.items, address, discount);

    // All or nothing: a failed reservation rolls back every earlier one.
    return this.db.transaction(async (trx) => {
      for (const item of order.items) {
        await this.inventory.reserve(item.product_id, item.quantity, trx);
      }
      const created = await this.orders.create(order, trx);
      await this.cart.clear(customerId, trx);
      return created;
    });
  }
}
