import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';

export interface Address {
  id: number;
  customer_id: number;
  line1: string;
  city: string;
  state: string;
  country: string;
}

@injectable()
export class AddressRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  list(customerId: number): Promise<Address[]> {
    return this.db<Address>('addresses').where({ customer_id: customerId }).orderBy('id');
  }

  find(customerId: number, id: number): Promise<Address | undefined> {
    return this.db<Address>('addresses').where({ customer_id: customerId, id }).first();
  }

  async create(data: Omit<Address, 'id'>): Promise<Address> {
    const [address] = await this.db<Address>('addresses').insert(data).returning('*');
    return address;
  }

  async remove(customerId: number, id: number): Promise<boolean> {
    return (await this.db('addresses').where({ customer_id: customerId, id }).del()) > 0;
  }
}
