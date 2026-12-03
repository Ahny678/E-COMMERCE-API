// Dependency-injection identifiers. Add one per service/repository as modules are built.
export const TYPES = {
  Db: Symbol.for('Db'),
  UserRepository: Symbol.for('UserRepository'),
  AuthService: Symbol.for('AuthService'),
  CategoryRepository: Symbol.for('CategoryRepository'),
  CategoryService: Symbol.for('CategoryService'),
  ProductRepository: Symbol.for('ProductRepository'),
  ProductService: Symbol.for('ProductService'),
  InventoryRepository: Symbol.for('InventoryRepository'),
  InventoryService: Symbol.for('InventoryService'),
  AddressRepository: Symbol.for('AddressRepository'),
  AddressService: Symbol.for('AddressService'),
  CartRepository: Symbol.for('CartRepository'),
  CartService: Symbol.for('CartService'),
  OrderRepository: Symbol.for('OrderRepository'),
  OrderService: Symbol.for('OrderService'),
  CheckoutService: Symbol.for('CheckoutService'),
};
