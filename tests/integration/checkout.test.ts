import request from 'supertest';
import { createApp } from '../../src/app';
import { createDb } from '../../src/database/db';

const app = createApp();
const db = createDb();
const stamp = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

afterAll(() => db.destroy());

async function signup(name: string) {
  const res = await request(app)
    .post('/auth/signup')
    .send({ name, email: `${name}${stamp}@x.com`, password: 'password1' });
  return { Authorization: `Bearer ${res.body.token}` };
}

describe('cart, addresses, checkout, orders', () => {
  let admin: Record<string, string>;
  let alice: Record<string, string>;
  let bob: Record<string, string>;
  let productId: number;
  let addressId: number;
  let orderId: number;

  beforeAll(async () => {
    admin = await signup('admin');
    await db('users').where({ email: `admin${stamp}@x.com` }).update({ role: 'admin' });
    admin = (await request(app).post('/auth/login').send({ email: `admin${stamp}@x.com`, password: 'password1' })
      .then((r) => ({ Authorization: `Bearer ${r.body.token}` })));
    alice = await signup('alice');
    bob = await signup('bob');

    const cat = await request(app).post('/categories').set(admin).send({ name: `c${stamp}` });
    const p = await request(app).post('/products').set(admin)
      .send({ name: 'Shirt', price: 2500, category_id: cat.body.id });
    productId = p.body.id;
    await request(app).put(`/inventory/${productId}`).set(admin).send({ quantity: 5 });
  });

  it('requires login', async () => {
    expect((await request(app).get('/cart')).status).toBe(401);
  });

  it('adds, updates and removes cart items', async () => {
    const add = await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 1 });
    expect(add.body.total).toBe(2500);
    const upd = await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 2 });
    expect(upd.body.items).toHaveLength(1);
    expect(upd.body.total).toBe(5000);
    expect((await request(app).delete(`/cart/items/${productId}`).set(alice)).body.items).toHaveLength(0);
    expect((await request(app).put('/cart/items/999999').set(alice).send({ quantity: 1 })).status).toBe(404);
  });

  it('saves addresses per customer', async () => {
    const a = await request(app).post('/addresses').set(alice)
      .send({ line1: '1 Main', city: 'Lagos', state: 'LA', country: 'NG' });
    addressId = a.body.id;
    expect((await request(app).get('/addresses').set(alice)).body).toHaveLength(1);
    expect((await request(app).get('/addresses').set(bob)).body).toHaveLength(0);
  });

  it('checks out: freezes price, reserves stock, empties cart', async () => {
    await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 2 });
    const res = await request(app).post('/checkout').set(alice).send({ addressId, discountCode: 'SAVE10' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'Processing', discount: 500, total: 4500 });
    orderId = res.body.id;

    expect((await request(app).get(`/inventory/${productId}`).set(admin)).body.reserved).toBe(2);
    expect((await request(app).get('/cart').set(alice)).body.items).toHaveLength(0);

    await request(app).put(`/products/${productId}`).set(admin).send({ price: 9999 });
    const order = await request(app).get(`/orders/${orderId}`).set(alice);
    expect(order.body.items[0].unit_price).toBe(2500);
  });

  it('lists only own orders', async () => {
    expect((await request(app).get('/orders').set(alice)).body).toHaveLength(1);
    expect((await request(app).get('/orders').set(bob)).body).toHaveLength(0);
    expect((await request(app).get(`/orders/${orderId}`).set(bob)).status).toBe(404);
  });

  it('blocks checkout when out of stock, with no partial reservation', async () => {
    await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 4 }); // only 3 left
    const res = await request(app).post('/checkout').set(alice).send({ addressId });
    expect(res.status).toBe(409);
    expect((await request(app).get(`/inventory/${productId}`).set(admin)).body.reserved).toBe(2);
    expect((await request(app).get('/cart').set(alice)).body.items).toHaveLength(1);
  });

  it('rejects an address owned by another customer', async () => {
    expect((await request(app).post('/checkout').set(bob).send({ addressId })).status).toBe(404);
  });
});
