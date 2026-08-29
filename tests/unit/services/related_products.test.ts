import { describe, it, expect, beforeEach } from 'vitest';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { ProductService } from '@/lib/services/product.service';

describe('ProductService - Related Products Engine', () => {
  let repo: FakeProductRepository;
  let service: ProductService;

  const categoryShirt = 'cat_shirts';
  const categoryPants = 'cat_pants';

  beforeEach(async () => {
    repo = new FakeProductRepository();
    service = new ProductService(repo);

    // Create products in cat_shirts
    await repo.create({
      name: 'Klasik Oxford Gömlek',
      categoryId: categoryShirt,
      basePrice: 85000,
    });

    await repo.create({
      name: 'Keten Slim Fit Gömlek',
      categoryId: categoryShirt,
      basePrice: 95000,
    });

    await repo.create({
      name: 'İpek Karışımlı Hakim Yaka Gömlek',
      categoryId: categoryShirt,
      basePrice: 125000,
    });

    // Create product in cat_pants
    await repo.create({
      name: 'Yün Karışımlı Klasik Pantolon',
      categoryId: categoryPants,
      basePrice: 145000,
    });
  });

  it('retrieves related products sharing the same category while excluding the active product', async () => {
    const allShirts = repo.products.filter((p) => p.categoryId === categoryShirt);
    const activeProduct = allShirts[0]!;

    const related = await service.getRelatedProducts(activeProduct.id, 4);

    expect(related.length).toBe(2);
    expect(related.some((p) => p.id === activeProduct.id)).toBe(false);
    expect(related.every((p) => p.categoryId === categoryShirt)).toBe(true);
  });

  it('respects limit parameter', async () => {
    const allShirts = repo.products.filter((p) => p.categoryId === categoryShirt);
    const activeProduct = allShirts[0]!;

    const related = await service.getRelatedProducts(activeProduct.id, 1);
    expect(related.length).toBe(1);
  });
});
