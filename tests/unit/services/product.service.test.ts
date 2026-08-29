import { describe, it, expect, beforeEach } from 'vitest';
import { ProductService } from '@/lib/services/product.service';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { ProductNotFoundError, ValidationError } from '@/lib/errors';

describe('ProductService', () => {
  let productRepo: FakeProductRepository;
  let service: ProductService;

  beforeEach(() => {
    productRepo = new FakeProductRepository();
    service = new ProductService(productRepo);
  });

  describe('create', () => {
    it('successfully creates a product when input is valid', async () => {
      const created = await service.create({
        name: 'Oxford Shirt',
        description: '100% cotton',
        basePrice: 49900,
        categoryId: 'cat_shirts',
      });

      expect(created.id).toBeDefined();
      expect(created.name).toBe('Oxford Shirt');
      expect(created.basePrice).toBe(49900);
      expect(productRepo.products).toHaveLength(1);
    });

    it('throws ValidationError when required fields are missing or invalid', async () => {
      await expect(
        service.create({
          name: '',
          basePrice: -10,
          categoryId: '',
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('update', () => {
    it('successfully updates a product', async () => {
      const created = await service.create({
        name: 'Old Shirt',
        basePrice: 30000,
        categoryId: 'cat_1',
      });

      const updated = await service.update(created.id, {
        name: 'Updated Shirt',
        basePrice: 35000,
      });

      expect(updated.name).toBe('Updated Shirt');
      expect(updated.basePrice).toBe(35000);
    });

    it('throws ProductNotFoundError when updating non-existent product', async () => {
      await expect(
        service.update('fake-id', { name: 'New Name' }),
      ).rejects.toThrow(ProductNotFoundError);
    });
  });

  describe('getBySlug', () => {
    it('returns product when slug exists and product is active', async () => {
      const created = await service.create({
        name: 'Chino Trousers',
        basePrice: 59900,
        categoryId: 'cat_pants',
      });

      const found = await service.getBySlug('chino-trousers');
      expect(found.id).toBe(created.id);
      expect(found.name).toBe('Chino Trousers');
    });

    it('throws ProductNotFoundError when slug does not exist', async () => {
      await expect(service.getBySlug('non-existent-product')).rejects.toThrow(
        ProductNotFoundError,
      );
    });
  });

  describe('getById', () => {
    it('returns product when id exists', async () => {
      const created = await service.create({
        name: 'Denim Jacket',
        basePrice: 89900,
        categoryId: 'cat_outerwear',
      });

      const found = await service.getById(created.id);
      expect(found.id).toBe(created.id);
    });

    it('throws ProductNotFoundError when id does not exist', async () => {
      await expect(service.getById('non-existent-id')).rejects.toThrow(ProductNotFoundError);
    });
  });

  describe('listFiltered', () => {
    it('filters products by category and excludes soft-deleted products by default', async () => {
      const p1 = await service.create({ name: 'P1', basePrice: 100, categoryId: 'cat_1' });
      await service.create({ name: 'P2', basePrice: 200, categoryId: 'cat_2' });
      const p3 = await service.create({ name: 'P3', basePrice: 300, categoryId: 'cat_1' });

      // Soft delete p3
      await service.softDelete(p3.id);

      const result = await service.listFiltered({ categoryId: 'cat_1' });
      expect(result.total).toBe(1);
      expect(result.items[0]?.id).toBe(p1.id);
    });

    it('filters products by categoryIds array (recursive subcategories)', async () => {
      const p1 = await service.create({ name: 'P1', basePrice: 100, categoryId: 'cat_parent' });
      const p2 = await service.create({ name: 'P2', basePrice: 200, categoryId: 'cat_child' });
      await service.create({ name: 'P3', basePrice: 300, categoryId: 'cat_other' });

      const result = await service.listFiltered({ categoryIds: ['cat_parent', 'cat_child'] });
      expect(result.total).toBe(2);
      expect(result.items.map((i) => i.id)).toContain(p1.id);
      expect(result.items.map((i) => i.id)).toContain(p2.id);
    });

    it('filters products by minPrice and maxPrice range and sorts by price-asc', async () => {
      const p1 = await service.create({ name: 'P1', basePrice: 10000, categoryId: 'cat_1' });
      const p2 = await service.create({ name: 'P2', basePrice: 25000, categoryId: 'cat_1' });
      await service.create({ name: 'P3', basePrice: 50000, categoryId: 'cat_1' });

      const result = await service.listFiltered({
        minPrice: 20000,
        maxPrice: 30000,
        sortBy: 'price-asc',
      });

      expect(result.total).toBe(1);
      expect(result.items[0]?.id).toBe(p2.id);
    });

    it('sorts products alphabetically by name-asc', async () => {
      await service.create({ name: 'Zebra Desenli Gömlek', basePrice: 10000, categoryId: 'cat_1' });
      await service.create({ name: 'Akdeniz Keten Ceket', basePrice: 25000, categoryId: 'cat_1' });
      await service.create({ name: 'Mavi Polo Yaka Tişört', basePrice: 15000, categoryId: 'cat_1' });

      const result = await service.listFiltered({ sortBy: 'name-asc' });
      expect(result.items[0]?.name).toBe('Akdeniz Keten Ceket');
      expect(result.items[1]?.name).toBe('Mavi Polo Yaka Tişört');
      expect(result.items[2]?.name).toBe('Zebra Desenli Gömlek');
    });
  });

  describe('getSearchSuggestions', () => {
    it('returns empty result when query is empty or too short', async () => {
      const res = await service.getSearchSuggestions('');
      expect(res.products).toEqual([]);
      expect(res.totalMatches).toBe(0);
    });

    it('returns matching products for a valid search query', async () => {
      await service.create({ name: 'Slim Fit Keten Gömlek', basePrice: 79900, categoryId: 'cat_shirts' });
      await service.create({ name: 'Oversize Keten Ceket', basePrice: 149900, categoryId: 'cat_jackets' });
      await service.create({ name: 'Klasik İpek Kravat', basePrice: 29900, categoryId: 'cat_acc' });

      const res = await service.getSearchSuggestions('Keten', 5);
      expect(res.products.length).toBe(2);
      expect(res.totalMatches).toBe(2);
      expect(res.products.map((p) => p.name)).toContain('Slim Fit Keten Gömlek');
      expect(res.products.map((p) => p.name)).toContain('Oversize Keten Ceket');
    });
  });
});


