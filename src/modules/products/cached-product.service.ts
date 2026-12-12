import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { ProductApi, ProductService } from './product.service';

export const CACHE_TTL_MS = 30_000;

interface Entry {
  value: unknown;
  expires: number;
}

// Caching Proxy: same interface as ProductService, so callers can't tell the difference.
// Reads are served from memory for a short time; any admin write clears the cache.
// Product responses carry no stock, so a cached read can never show wrong availability.
@injectable()
export class CachedProductService implements ProductApi {
  private cache = new Map<string, Entry>();

  constructor(@inject(TYPES.RealProductService) private inner: ProductService) {}

  list(filters: Parameters<ProductApi['list']>[0]) {
    return this.cached(`list:${JSON.stringify(filters)}`, () => this.inner.list(filters));
  }

  get(id: number) {
    return this.cached(`get:${id}`, () => this.inner.get(id));
  }

  async create(input: Parameters<ProductApi['create']>[0]) {
    const product = await this.inner.create(input);
    this.cache.clear();
    return product;
  }

  async update(id: number, input: Parameters<ProductApi['update']>[1]) {
    const product = await this.inner.update(id, input);
    this.cache.clear();
    return product;
  }

  // Errors (e.g. 404) are not cached because the load throws before anything is stored.
  private async cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.value as T;
    const value = await load();
    this.cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
    return value;
  }
}
