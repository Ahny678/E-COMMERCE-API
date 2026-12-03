import request from 'supertest';
import { createApp } from '../../src/app';
import { createDb } from '../../src/database/db';

const app = createApp();
const db = createDb();
const email = `t${Date.now()}@x.com`;
const adminEmail = `a${Date.now()}@x.com`;

afterAll(() => db.destroy());

describe('auth, catalogue, inventory', () => {
  let customer: string;
  let admin: string;
  let categoryId: number;
  let productId: number;

  it('signs up and logs in', async () => {
    const s = await request(app)
      .post('/auth/signup')
      .send({ name: 'T', email, password: 'password1', notificationChannels: ['mail', 'push'] });
    expect(s.status).toBe(200);
    customer = s.body.token;

    const l = await request(app).post('/auth/login').send({ email, password: 'password1' });
    expect(l.status).toBe(200);
    expect((await request(app).post('/auth/login').send({ email, password: 'nope' })).status).toBe(401);
    expect((await request(app).post('/auth/signup').send({ name: 'T', email, password: 'password1' })).status).toBe(409);
    expect((await request(app).post('/auth/signup').send({ email: 'bad' })).status).toBe(400);

    await request(app).post('/auth/signup').send({ name: 'A', email: adminEmail, password: 'password1' });
    await db('users').where({ email: adminEmail }).update({ role: 'admin' });
    admin = (await request(app).post('/auth/login').send({ email: adminEmail, password: 'password1' })).body.token;
  });

  it('protects admin routes', async () => {
    expect((await request(app).post('/categories').send({ name: 'x' })).status).toBe(401);
    expect((await request(app).post('/categories').set('Authorization', `Bearer ${customer}`).send({ name: 'x' })).status).toBe(403);
  });

  it('manages and browses the catalogue', async () => {
    const c = await request(app).post('/categories').set('Authorization', `Bearer ${admin}`).send({ name: `cat${Date.now()}` });
    categoryId = c.body.id;
    const p = await request(app).post('/products').set('Authorization', `Bearer ${admin}`)
      .send({ name: 'Blue Shirt', price: 2500, category_id: categoryId });
    expect(p.status).toBe(200);
    productId = p.body.id;

    expect((await request(app).get(`/products/${productId}`)).body.price).toBe(2500);
    expect((await request(app).get(`/products?q=blue&category_id=${categoryId}`)).body).toHaveLength(1);
    expect((await request(app).get('/products?category_id=999999')).body).toHaveLength(0);
  });

  it('tracks inventory and blocks overselling', async () => {
    const auth = { Authorization: `Bearer ${admin}` };
    expect((await request(app).get(`/inventory/${productId}`).set(auth)).body.available).toBe(0);
    const set = await request(app).put(`/inventory/${productId}`).set(auth).send({ quantity: 5 });
    expect(set.body.available).toBe(5);

    const { InventoryService } = await import('../../src/modules/inventory/inventory.service');
    const { InventoryRepository } = await import('../../src/modules/inventory/inventory.repository');
    const inv = new InventoryService(new InventoryRepository(db));
    await inv.reserve(productId, 3);
    await expect(inv.reserve(productId, 3)).rejects.toThrow('out of stock');
    expect((await request(app).put(`/inventory/${productId}`).set(auth).send({ quantity: 2 })).status).toBe(409);
  });
});
