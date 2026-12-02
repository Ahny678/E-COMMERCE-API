import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category_id: number;
  active: boolean;
}

export interface ProductFilters {
  q?: string;
  categoryId?: number;
}

@injectable()
export class ProductRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  list({ q, categoryId }: ProductFilters): Promise<Product[]> {
    const query = this.db<Product>('products').where({ active: true }).orderBy('id');
    if (q) query.whereILike('name', `%${q}%`);
    if (categoryId) query.where({ category_id: categoryId });
    return query;
  }

  findById(id: number): Promise<Product | undefined> {
    return this.db<Product>('products').where({ id }).first();
  }

  // A product always has an inventory record, so both rows are created together.
  create(data: Omit<Product, 'id' | 'active'>): Promise<Product> {
    return this.db.transaction(async (trx) => {
      const [product] = await trx<Product>('products').insert(data).returning('*');
      await trx('inventory').insert({ product_id: product.id });
      return product;
    });
  }

  async update(id: number, data: Partial<Omit<Product, 'id'>>): Promise<Product | undefined> {
    const [product] = await this.db<Product>('products').where({ id }).update(data).returning('*');
    return product;
  }
}
