import { createOrderFromCart } from '../../src/modules/orders/order.factory';
import { calculateDiscount } from '../../src/modules/checkout/discount';

const address = { id: 1, customer_id: 1, line1: '1 Main', city: 'Lagos', state: 'LA', country: 'NG' };
const items = [
  { product_id: 1, name: 'Shirt', price: 2500, quantity: 2, active: true },
  { product_id: 2, name: 'Hat', price: 1000, quantity: 1, active: true },
];

describe('createOrderFromCart', () => {
  it('freezes prices and address and computes the total', () => {
    const order = createOrderFromCart(1, items, address, 600);
    expect(order.total).toBe(5400);
    expect(order.items[0]).toEqual({ product_id: 1, name: 'Shirt', unit_price: 2500, quantity: 2 });
    expect(order.address).toEqual({ line1: '1 Main', city: 'Lagos', state: 'LA', country: 'NG' });
  });

  it('rejects an empty cart', () => {
    expect(() => createOrderFromCart(1, [], address, 0)).toThrow('Cart is empty');
  });
});

describe('calculateDiscount', () => {
  it('applies a percentage and rejects unknown codes', () => {
    expect(calculateDiscount(undefined, 1000)).toBe(0);
    expect(calculateDiscount('save10', 1005)).toBe(100);
    expect(() => calculateDiscount('NOPE', 1000)).toThrow('Invalid discount code');
  });
});
