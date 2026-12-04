import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('payments', (t) => {
    t.increments('id');
    t.integer('order_id').notNullable().references('orders.id');
    t.string('provider').notNullable();
    t.string('method').notNullable();
    t.integer('amount').notNullable(); // minor units
    t.string('status').notNullable(); // success | failed
    t.string('provider_ref').notNullable().unique(); // a retried event is applied once
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // One row per delivered notification. The unique key makes retries harmless.
  await knex.schema.createTable('notifications', (t) => {
    t.increments('id');
    t.integer('customer_id').notNullable().references('users.id');
    t.string('channel').notNullable();
    t.string('event_key').notNullable();
    t.string('message').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.unique(['event_key', 'channel']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('notifications');
  await knex.schema.dropTable('payments');
}
