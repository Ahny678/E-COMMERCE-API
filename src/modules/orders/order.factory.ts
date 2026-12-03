import { badRequest } from '../../common/errors';
import { Address } from '../addresses/address.repository';
import { CartItem } from '../cart/cart.repository';

export interface NewOrder {
  customer_id: number;
  discount: number;
  total: number;
  address: Omit<Address, 'id' | 'customer_id'>;
  items: { product_id: number; name: string; unit_price: number; quantity: number }[];
}

// Factory function: freezes cart prices and the address into an order.
// Pure (no DB), so it is trivial to unit test.
export function createOrderFromCart(
  customerId: number,
  cartItems: CartItem[],
  address: Address,
  discount: number,
): NewOrder {
  if (cartItems.length === 0) throw badRequest('Cart is empty');

  const items = cartItems.map((i) => ({
    product_id: i.product_id,
    name: i.name,
    unit_price: i.price,
    quantity: i.quantity,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  const { line1, city, state, country } = address;

  return {
    customer_id: customerId,
    discount,
    total: Math.max(0, subtotal - discount),
    address: { line1, city, state, country },
    items,
  };
}
