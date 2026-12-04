import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createDb } from '../../src/database/db';
import { EventBus } from '../../src/common/events';
import { TYPES } from '../../src/types';

const container = createContainer();
const app = createApp(container);
const bus = container.get<EventBus>(TYPES.EventBus);
const db = createDb();
const stamp = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

afterAll(() => db.destroy());

async function signup(name: string, channels: string[] = []) {
  const res = await request(app)
    .post('/auth/signup')
    .send({ name, email: `${name}${stamp}@x.com`, password: 'password1', notificationChannels: channels });
  return { auth: { Authorization: `Bearer ${res.body.token}` }, id: res.body.user.id as number };
}

describe('payments, lifecycle, notifications, admin', () => {
  let admin: Record<string, string>;
  let alice: Record<string, string>;
  let aliceId: number;
  let productId: number;
  let orderId: number;
  const count = (channel: string) =>
    db('notifications').where({ customer_id: aliceId, channel }).count('* as n').first().then((r: any) => Number(r.n));

  beforeAll(async () => {
    await signup('admin');
    await db('users').where({ email: `admin${stamp}@x.com` }).update({ role: 'admin' });
    const login = await request(app).post('/auth/login').send({ email: `admin${stamp}@x.com`, password: 'password1' });
    admin = { Authorization: `Bearer ${login.body.token}` };

    const a = await signup('alice', ['mail', 'in-app']);
    alice = a.auth;
    aliceId = a.id;

    const cat = await request(app).post('/categories').set(admin).send({ name: `c${stamp}` });
    productId = (await request(app).post('/products').set(admin)
      .send({ name: 'Shirt', price: 2500, category_id: cat.body.id })).body.id;
    await request(app).put(`/inventory/${productId}`).set(admin).send({ quantity: 5 });

    const addr = await request(app).post('/addresses').set(alice)
      .send({ line1: '1 Main', city: 'Lagos', state: 'LA', country: 'NG' });
    await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 2 });
    orderId = (await request(app).post('/checkout').set(alice).send({ addressId: addr.body.id })).body.id;
  });

  const pay = (body: object) => request(app).post('/payments').set(alice).send({ orderId, provider: 'paystack', method: 'card', ...body });
  const stock = async () => (await request(app).get(`/inventory/${productId}`).set(admin)).body;

  it('rejects unsupported provider or method', async () => {
    expect((await pay({ reference: 'ref-bad-0001', provider: 'nope' })).status).toBe(400);
    expect((await pay({ reference: 'ref-bad-0002', method: 'ussd' })).status).toBe(400);
  });

  it('keeps the order Processing and stock reserved when payment fails', async () => {
    const res = await pay({ reference: `fail-${stamp}`, simulate: 'failure' });
    expect(res.body.status).toBe('failed');
    expect((await request(app).get(`/orders/${orderId}`).set(alice)).body.status).toBe('Processing');
    expect(await stock()).toMatchObject({ quantity: 5, reserved: 2 });
  });

  it('marks Paid and deducts stock on success; a retried reference is applied once', async () => {
    const ref = `ok-${stamp}`;
    const first = await pay({ reference: ref });
    expect(first.body.status).toBe('success');
    expect((await request(app).get(`/orders/${orderId}`).set(alice)).body.status).toBe('Paid');
    expect(await stock()).toMatchObject({ quantity: 3, reserved: 0 });

    const mail = await count('mail');
    const retry = await pay({ reference: ref });
    expect(retry.body.id).toBe(first.body.id);
    expect(await stock()).toMatchObject({ quantity: 3, reserved: 0 });
    expect(await count('mail')).toBe(mail);
  });

  it('refuses to pay an order that is no longer Processing', async () => {
    expect((await pay({ reference: `again-${stamp}` })).status).toBe(409);
  });

  it('notifies only the chosen channels, once per event', async () => {
    expect(await count('push')).toBe(0);
    expect(await count('mail')).toBe(3); // payment failed, payment success, order Paid
    const inbox = (await request(app).get('/notifications').set(alice)).body;
    expect(inbox.map((n: any) => n.message)).toContain(`Order #${orderId} is now Paid`);

    // Same event delivered twice -> still one notification.
    await bus.emit('order.status_changed', { customerId: aliceId, orderId, status: 'Paid' });
    expect(await count('in-app')).toBe(3);
  });

  it('protects admin reads and shipping', async () => {
    expect((await request(app).get('/admin/payments').set(alice)).status).toBe(403);
    expect((await request(app).post(`/admin/orders/${orderId}/ship`).set(alice)).status).toBe(403);
    expect((await request(app).get('/admin/payments').set(admin)).body.length).toBeGreaterThanOrEqual(2);
    expect((await request(app).get('/admin/orders').set(admin)).body.length).toBeGreaterThanOrEqual(1);
  });

  it('ships a paid order once and notifies the customer', async () => {
    const res = await request(app).post(`/admin/orders/${orderId}/ship`).set(admin);
    expect(res.body.status).toBe('Shipped');
    expect((await request(app).post(`/admin/orders/${orderId}/ship`).set(admin)).status).toBe(409);
    const inbox = (await request(app).get('/notifications').set(alice)).body;
    expect(inbox.map((n: any) => n.message)).toContain(`Order #${orderId} is now Shipped`);
  });

  it('cannot ship an unpaid order', async () => {
    await request(app).put(`/cart/items/${productId}`).set(alice).send({ quantity: 1 });
    const addr = (await request(app).get('/addresses').set(alice)).body[0];
    const unpaid = (await request(app).post('/checkout').set(alice).send({ addressId: addr.id })).body.id;
    expect((await request(app).post(`/admin/orders/${unpaid}/ship`).set(admin)).status).toBe(409);
  });
});
