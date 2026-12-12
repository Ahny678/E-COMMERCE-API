import { CachedProductService, CACHE_TTL_MS } from '../../src/modules/products/cached-product.service';

const product = { id: 1, name: 'Shirt', description: '', price: 2500, category_id: 1, active: true };

function setup() {
  const inner = {
    list: jest.fn().mockResolvedValue([product]),
    get: jest.fn().mockResolvedValue(product),
    create: jest.fn().mockResolvedValue(product),
    update: jest.fn().mockResolvedValue(product),
  };
  return { inner, proxy: new CachedProductService(inner as any) };
}

describe('CachedProductService', () => {
  it('serves repeated reads from the cache', async () => {
    const { inner, proxy } = setup();
    await proxy.get(1);
    await proxy.get(1);
    await proxy.list({ q: 'shirt' });
    await proxy.list({ q: 'shirt' });
    expect(inner.get).toHaveBeenCalledTimes(1);
    expect(inner.list).toHaveBeenCalledTimes(1);
  });

  it('keys list results by filters', async () => {
    const { inner, proxy } = setup();
    await proxy.list({ q: 'a' });
    await proxy.list({ q: 'b' });
    expect(inner.list).toHaveBeenCalledTimes(2);
  });

  it('clears the cache when a product is created or updated', async () => {
    const { inner, proxy } = setup();
    await proxy.get(1);
    await proxy.update(1, { price: 3000 });
    await proxy.get(1);
    await proxy.create({ name: 'Hat', description: '', price: 1000, category_id: 1 });
    await proxy.get(1);
    expect(inner.get).toHaveBeenCalledTimes(3);
  });

  it('expires entries after the TTL', async () => {
    const { inner, proxy } = setup();
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(0);
    await proxy.get(1);
    now.mockReturnValue(CACHE_TTL_MS + 1);
    await proxy.get(1);
    expect(inner.get).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it('does not cache errors', async () => {
    const { inner, proxy } = setup();
    inner.get.mockRejectedValueOnce(new Error('Product not found'));
    await expect(proxy.get(9)).rejects.toThrow('Product not found');
    await proxy.get(9);
    expect(inner.get).toHaveBeenCalledTimes(2);
  });
});
