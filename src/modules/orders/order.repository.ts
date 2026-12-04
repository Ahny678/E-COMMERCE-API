import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { NewOrder } from './order.factory';

export type OrderStatus = 'Processing' | 'Paid' | 'Shipped';

export interface Order extends NewOrder {
  id: number;
  status: OrderStatus;
  created_at: string;
}

@injectable()
export class OrderRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  async create(order: NewOrder, db: Knex = this.db): Promise<Order> {
    const { items, ...fields } = order;
    const [row] = await db('orders').insert(fields).returning('*');
    await db('order_items').insert(items.map((i) => ({ ...i, order_id: row.id })));
    return { ...row, items };
  }

  async listByCustomer(customerId: number): Promise<Order[]> {
    const rows = await this.db('orders').where({ customer_id: customerId }).orderBy('id', 'desc');
    return this.withItems(rows);
  }

  async listAll(): Promise<Order[]> {
    return this.withItems(await this.db('orders').orderBy('id', 'desc'));
  }

  async findById(id: number): Promise<Order | undefined> {
    return (await this.withItems(await this.db('orders').where({ id })))[0];
  }

  // Only moves the order if it is still in the expected state.
  async transition(id: number, from: OrderStatus, to: OrderStatus, db: Knex = this.db) {
    const [row] = await db('orders').where({ id, status: from }).update({ status: to }).returning('*');
    return row as { id: number; customer_id: number; status: OrderStatus } | undefined;
  }

  async find(customerId: number, id: number): Promise<Order | undefined> {
    const rows = await this.db('orders').where({ customer_id: customerId, id });
    return (await this.withItems(rows))[0];
  }

  private async withItems(rows: any[]): Promise<Order[]> {
    if (rows.length === 0) return [];
    const items = await this.db('order_items')
      .whereIn('order_id', rows.map((r) => r.id))
      .select('order_id', 'product_id', 'name', 'unit_price', 'quantity');
    return rows.map((r) => ({
      ...r,
      items: items.filter((i) => i.order_id === r.id).map(({ order_id, ...item }) => item),
    }));
  }
}
