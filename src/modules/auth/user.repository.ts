import { inject, injectable } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from '../../types';
import { Role } from '../../common/middleware';

export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  notification_channels: string[];
}

@injectable()
export class UserRepository {
  constructor(@inject(TYPES.Db) private db: Knex) {}

  findById(id: number): Promise<User | undefined> {
    return this.db<User>('users').where({ id }).first();
  }

  findByEmail(email: string): Promise<User | undefined> {
    return this.db<User>('users').where({ email }).first();
  }

  async create(data: Omit<User, 'id' | 'role'>): Promise<User> {
    const [user] = await this.db<User>('users').insert(data).returning('*');
    return user;
  }
}
