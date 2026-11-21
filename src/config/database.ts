import type { Knex } from 'knex';
import path from 'path';
import { config } from './env';

export const knexConfig: Knex.Config = {
  client: 'pg',
  connection: config.databaseUrl,
  migrations: {
    directory: path.join(__dirname, '../database/migrations'),
    extension: 'ts',
  },
};
