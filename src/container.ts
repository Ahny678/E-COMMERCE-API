import { Container } from 'inversify';
import { Knex } from 'knex';
import { TYPES } from './types';
import { createDb } from './database/db';
import { UserRepository } from './modules/auth/user.repository';
import { AuthService } from './modules/auth/auth.service';
import { CategoryRepository } from './modules/categories/category.repository';
import { CategoryService } from './modules/categories/category.service';
import { ProductRepository } from './modules/products/product.repository';
import { ProductService } from './modules/products/product.service';
import { CachedProductService } from './modules/products/cached-product.service';
import { InventoryRepository } from './modules/inventory/inventory.repository';
import { InventoryService } from './modules/inventory/inventory.service';
import { AddressRepository } from './modules/addresses/address.repository';
import { AddressService } from './modules/addresses/address.service';
import { CartRepository } from './modules/cart/cart.repository';
import { CartService } from './modules/cart/cart.service';
import { OrderRepository } from './modules/orders/order.repository';
import { OrderService } from './modules/orders/order.service';
import { CheckoutService } from './modules/checkout/checkout.service';
import { EventBus } from './common/events';
import { PaymentRepository } from './modules/payments/payment.repository';
import { PaymentService } from './modules/payments/payment.service';
import { NotificationRepository } from './modules/notifications/notification.repository';
import { Dispatcher } from './modules/notifications/dispatcher';
import { NotificationService } from './modules/notifications/notification.service';
import { AdminService } from './modules/admin/admin.service';
import { MockPaystack } from './modules/payments/providers/mock-paystack';
import { MockFlutterwave } from './modules/payments/providers/mock-flutterwave';

export function createContainer(): Container {
  const container = new Container({ defaultScope: 'Singleton' });

  container.bind<Knex>(TYPES.Db).toDynamicValue(() => createDb());

  container.bind(TYPES.UserRepository).to(UserRepository);
  container.bind(TYPES.AuthService).to(AuthService);
  container.bind(TYPES.CategoryRepository).to(CategoryRepository);
  container.bind(TYPES.CategoryService).to(CategoryService);
  container.bind(TYPES.ProductRepository).to(ProductRepository);
  container.bind(TYPES.RealProductService).to(ProductService);
  container.bind(TYPES.ProductService).to(CachedProductService); // callers get the proxy
  container.bind(TYPES.InventoryRepository).to(InventoryRepository);
  container.bind(TYPES.InventoryService).to(InventoryService);
  container.bind(TYPES.AddressRepository).to(AddressRepository);
  container.bind(TYPES.AddressService).to(AddressService);
  container.bind(TYPES.CartRepository).to(CartRepository);
  container.bind(TYPES.CartService).to(CartService);
  container.bind(TYPES.OrderRepository).to(OrderRepository);
  container.bind(TYPES.OrderService).to(OrderService);
  container.bind(TYPES.CheckoutService).to(CheckoutService);
  container.bind(TYPES.EventBus).to(EventBus);
  container.bind(TYPES.PaymentRepository).to(PaymentRepository);
  container.bind(TYPES.PaymentService).to(PaymentService);
  container.bind(TYPES.NotificationRepository).to(NotificationRepository);
  container.bind(TYPES.Dispatcher).to(Dispatcher);
  container.bind(TYPES.NotificationService).to(NotificationService);
  container.bind(TYPES.AdminService).to(AdminService);
  container.bind(TYPES.PaymentProviders).toConstantValue([new MockPaystack(), new MockFlutterwave()]);

  // Start listening for events (Observer) once the container is built.
  container.get<NotificationService>(TYPES.NotificationService).listen();

  return container;
}
