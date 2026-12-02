import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.string('email').notNullable().unique();
    t.string('password_hash').notNullable();
    t.string('role').notNullable().defaultTo('customer');
    t.specificType('notification_channels', 'text[]').notNullable().defaultTo('{}');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('categories', (t) => {
    t.increments('id');
    t.string('name').notNullable().unique();
  });

  await knex.schema.createTable('products', (t) => {
    t.increments('id');
    t.string('name').notNullable();
    t.text('description').notNullable().defaultTo('');
    t.integer('price').notNullable(); // minor units (kobo/cents)
    t.integer('category_id').notNullable().references('categories.id');
    t.boolean('active').notNullable().defaultTo(true);
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.check('price >= 0');
  });

  await knex.schema.createTable('inventory', (t) => {
    t.integer('product_id').primary().references('products.id');
    t.integer('quantity').notNullable().defaultTo(0);
    t.integer('reserved').notNullable().defaultTo(0);
    t.check('quantity >= 0');
    t.check('reserved >= 0 AND reserved <= quantity');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('inventory');
  await knex.schema.dropTable('products');
  await knex.schema.dropTable('categories');
  await knex.schema.dropTable('users');
}
