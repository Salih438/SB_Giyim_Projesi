import { describe, expect, it } from 'vitest';
import { parseStorefrontProductFilters } from '@/lib/catalog/storefront-product-filters';

describe('public catalogue query parameters', () => {
  it('ignores repeated or malformed inputs instead of sending them to Prisma', () => {
    const parsed = parseStorefrontProductFilters({ search: ['shirt', 'coat'], sortBy: 'unknown', minPrice: '99999999', page: '99999', limit: '300', inStock: 'no' });
    expect(parsed).toMatchObject({ search: undefined, sortBy: 'newest', minPriceKurus: undefined, page: 1, limit: 12, inStock: undefined });
  });

  it('keeps valid price precision and bounded pagination', () => {
    expect(parseStorefrontProductFilters({ minPrice: '11.05', maxPrice: '25', sortBy: 'price-desc', page: '2', inStock: 'true' }))
      .toMatchObject({ minPriceKurus: 1105, maxPriceKurus: 2500, sortBy: 'price-desc', page: 2, inStock: 'true' });
  });
});
