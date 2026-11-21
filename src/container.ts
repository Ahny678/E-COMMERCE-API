import { Container } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from './types';
import { createDb } from './database/db';

export function createContainer(): Container {
  const container = new Container();

  container.bind<Knex>(TYPES.Db).toDynamicValue(() => createDb()).inSingletonScope();

  return container;
}
