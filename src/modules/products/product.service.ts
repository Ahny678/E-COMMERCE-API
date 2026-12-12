import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { badRequest, notFound } from '../../common/errors';
import { CategoryRepository } from '../categories/category.repository';
import { Product, ProductFilters, ProductRepository } from './product.repository';

// What callers depend on. The caching proxy implements the same shape.
export type ProductApi = Pick<ProductService, 'list' | 'get' | 'create' | 'update'>;

type ProductInput = Omit<Product, 'id' | 'active'>;

@injectable()
export class ProductService {
  constructor(
    @inject(TYPES.ProductRepository) private products: ProductRepository,
    @inject(TYPES.CategoryRepository) private categories: CategoryRepository,
  ) {}

  list(filters: ProductFilters) {
    return this.products.list(filters);
  }

  async get(id: number) {
    const product = await this.products.findById(id);
    if (!product || !product.active) throw notFound('Product not found');
    return product;
  }

  async create(input: ProductInput) {
    await this.assertCategory(input.category_id);
    return this.products.create(input);
  }

  async update(id: number, input: Partial<ProductInput & { active: boolean }>) {
    if (input.category_id) await this.assertCategory(input.category_id);
    const product = await this.products.update(id, input);
    if (!product) throw notFound('Product not found');
    return product;
  }

  private async assertCategory(id: number) {
    if (!(await this.categories.findById(id))) throw badRequest('Unknown category');
  }
}
