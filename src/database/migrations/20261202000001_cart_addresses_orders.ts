import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('carts', (t) => {
    t.increments('id');
    t.integer('customer_id').notNullable().unique().references('users.id'); // one cart per customer
  });

  await knex.schema.createTable('cart_items', (t) => {
    t.integer('cart_id').notNullable().references('carts.id').onDelete('CASCADE');
    t.integer('product_id').notNullable().references('products.id');
    t.integer('quantity').notNullable();
    t.primary(['cart_id', 'product_id']);
    t.check('quantity > 0');
  });

  await knex.schema.createTable('addresses', (t) => {
    t.increments('id');
    t.integer('customer_id').notNullable().references('users.id');
    t.string('line1').notNullable();
    t.string('city').notNullable();
    t.string('state').notNullable();
    t.string('country').notNullable();
  });

  await knex.schema.createTable('orders', (t) => {
    t.increments('id');
    t.integer('customer_id').notNullable().references('users.id');
    t.string('status').notNullable().defaultTo('Processing'); // Processing -> Paid -> Shipped
    t.integer('discount').notNullable().defaultTo(0);
    t.integer('total').notNullable();
    t.jsonb('address').notNullable(); // frozen copy, not a reference
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('order_items', (t) => {
    t.integer('order_id').notNullable().references('orders.id').onDelete('CASCADE');
    t.integer('product_id').notNullable().references('products.id');
    t.string('name').notNullable();
    t.integer('unit_price').notNullable(); // frozen price
    t.integer('quantity').notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('order_items');
  await knex.schema.dropTable('orders');
  await knex.schema.dropTable('addresses');
  await knex.schema.dropTable('cart_items');
  await knex.schema.dropTable('carts');
}
