import knex, { Knex } from 'knex';
import { knexConfig } from '../config/database';

// Knex manages its own connection pool; the container binds this once (singleton scope).
export function createDb(): Knex {
  return knex(knexConfig);
}
