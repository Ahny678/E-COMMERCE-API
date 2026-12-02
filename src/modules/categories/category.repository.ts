import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Category {
  id: number;
  name: string;
}

@injectable()
export class CategoryRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  list(): Promise<Category[]> {
    return this.db<Category>('categories').orderBy('name');
  }

  findById(id: number): Promise<Category | undefined> {
    return this.db<Category>('categories').where({ id }).first();
  }

  findByName(name: string): Promise<Category | undefined> {
    return this.db<Category>('categories').where({ name }).first();
  }

  async create(name: string): Promise<Category> {
    const [category] = await this.db<Category>('categories').insert({ name }).returning('*');
    return category;
  }
}
