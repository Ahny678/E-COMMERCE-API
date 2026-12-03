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
import { InventoryRepository } from './modules/inventory/inventory.repository';
import { InventoryService } from './modules/inventory/inventory.service';
import { AddressRepository } from './modules/addresses/address.repository';
import { AddressService } from './modules/addresses/address.service';
import { CartRepository } from './modules/cart/cart.repository';
import { CartService } from './modules/cart/cart.service';
import { OrderRepository } from './modules/orders/order.repository';
import { OrderService } from './modules/orders/order.service';
import { CheckoutService } from './modules/checkout/checkout.service';

export function createContainer(): Container {
  const container = new Container({ defaultScope: 'Singleton' });

  container.bind<Knex>(TYPES.Db).toDynamicValue(() => createDb());

  container.bind(TYPES.UserRepository).to(UserRepository);
  container.bind(TYPES.AuthService).to(AuthService);
  container.bind(TYPES.CategoryRepository).to(CategoryRepository);
  container.bind(TYPES.CategoryService).to(CategoryService);
  container.bind(TYPES.ProductRepository).to(ProductRepository);
  container.bind(TYPES.ProductService).to(ProductService);
  container.bind(TYPES.InventoryRepository).to(InventoryRepository);
  container.bind(TYPES.InventoryService).to(InventoryService);
  container.bind(TYPES.AddressRepository).to(AddressRepository);
  container.bind(TYPES.AddressService).to(AddressService);
  container.bind(TYPES.CartRepository).to(CartRepository);
  container.bind(TYPES.CartService).to(CartService);
  container.bind(TYPES.OrderRepository).to(OrderRepository);
  container.bind(TYPES.OrderService).to(OrderService);
  container.bind(TYPES.CheckoutService).to(CheckoutService);

  return container;
}
