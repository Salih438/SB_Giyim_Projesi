import { describe, it, expect, beforeEach } from 'vitest';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { ProductService } from '@/lib/services/product.service';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';

describe('ProductService - Wishlist Batch Retrieval', () => {
  let repo: FakeProductRepository;
  let service: ProductService;
  let p1: ProductEntity;
  let p2: ProductEntity;
  let p3: ProductEntity;

  beforeEach(async () => {
    repo = new FakeProductRepository();
    service = new ProductService(repo);

    p1 = await repo.create({
      name: 'İtalyan Yaka Klasik Gömlek',
      categoryId: 'cat_shirts',
      basePrice: 125000,
    });

    p2 = await repo.create({
      name: 'Kaşmir Karışımlı Palto',
      categoryId: 'cat_coats',
      basePrice: 450000,
    });

    p3 = await repo.create({
      name: 'Keten Slim Fit Pantolon',
      categoryId: 'cat_pants',
      basePrice: 145000,
    });
  });

  it('retrieves an array of products matching provided wishlist IDs', async () => {
    const products = await service.getProductsByIds([p1.id, p3.id]);
    expect(products.length).toBe(2);
    expect(products.some((p) => p.id === p1.id)).toBe(true);
    expect(products.some((p) => p.id === p3.id)).toBe(true);
    expect(products.some((p) => p.id === p2.id)).toBe(false);
  });

  it('returns empty array when wishlist IDs array is empty', async () => {
    const products = await service.getProductsByIds([]);
    expect(products).toEqual([]);
  });

  it('filters out non-existent or invalid product IDs safely', async () => {
    const products = await service.getProductsByIds([p2.id, 'invalid_id_9999']);
    expect(products.length).toBe(1);
    expect(products[0]?.id).toBe(p2.id);
  });
});
