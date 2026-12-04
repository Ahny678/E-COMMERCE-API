import 'reflect-metadata';
import express, { Application } from 'express';
import { Container } from 'inversify';
import { InversifyExpressServer } from 'inversify-express-utils';
import { createContainer } from './container';
import { errorHandler } from './common/middleware';

// Controllers register themselves via decorators when imported.
import './modules/health/health.controller';
import './modules/auth/auth.controller';
import './modules/categories/category.controller';
import './modules/products/product.controller';
import './modules/inventory/inventory.controller';
import './modules/addresses/address.controller';
import './modules/cart/cart.controller';
import './modules/orders/order.controller';
import './modules/checkout/checkout.controller';
import './modules/payments/payment.controller';
import './modules/notifications/notification.controller';
import './modules/admin/admin.controller';

export function createApp(container: Container = createContainer()): Application {
  const server = new InversifyExpressServer(container);

  server.setConfig((app) => {
    app.use(express.json());
  });
  server.setErrorConfig((app) => {
    app.use(errorHandler);
  });

  return server.build();
}
