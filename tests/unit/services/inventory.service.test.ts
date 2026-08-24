import { describe, it, expect, beforeEach } from 'vitest';
import { InventoryService } from '@/lib/services/inventory.service';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { InsufficientStockError, VariantNotFoundError, ValidationError } from '@/lib/errors';

describe('InventoryService', () => {
  let inventoryRepo: FakeInventoryRepository;
  let variantRepo: FakeVariantRepository;
  let service: InventoryService;

  beforeEach(() => {
    inventoryRepo = new FakeInventoryRepository();
    variantRepo = new FakeVariantRepository();
    service = new InventoryService(inventoryRepo, variantRepo);
  });

  describe('listAll and listLowStock', () => {
    it('lists all inventory items', async () => {
      const v1 = await variantRepo.create({ productId: 'p1', color: 'White', size: 'M', sku: 'SKU1' });
      const v2 = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'L', sku: 'SKU2' });
      await inventoryRepo.upsertStock(v1.id, 20, 5);
      await inventoryRepo.upsertStock(v2.id, 3, 5);

      const all = await service.listAll();
      expect(all).toHaveLength(2);
    });

    it('filters only low stock items', async () => {
      const v1 = await variantRepo.create({ productId: 'p1', color: 'White', size: 'M', sku: 'SKU1' });
      const v2 = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'L', sku: 'SKU2' });
      await inventoryRepo.upsertStock(v1.id, 20, 5);
      await inventoryRepo.upsertStock(v2.id, 3, 5);

      const lowStock = await service.listLowStock();
      expect(lowStock).toHaveLength(1);
      expect(lowStock[0]!.variantId).toBe(v2.id);
    });
  });

  describe('checkAvailability', () => {
    it('returns true when requested quantity is less than or equal to stock', async () => {
      const v = await variantRepo.create({ productId: 'p1', color: 'White', size: 'M', sku: 'SKU1' });
      await inventoryRepo.upsertStock(v.id, 10);

      const available = await service.checkAvailability(v.id, 5);
      expect(available).toBe(true);
    });

    it('returns false when requested quantity exceeds stock', async () => {
      const v = await variantRepo.create({ productId: 'p1', color: 'White', size: 'M', sku: 'SKU1' });
      await inventoryRepo.upsertStock(v.id, 3);

      const available = await service.checkAvailability(v.id, 5);
      expect(available).toBe(false);
    });
  });

  describe('decrementStock', () => {
    it('decrements stock correctly when stock is sufficient', async () => {
      const v = await variantRepo.create({ productId: 'p1', color: 'Blue', size: 'L', sku: 'SKU2' });
      await inventoryRepo.upsertStock(v.id, 15);

      const updated = await service.decrementStock(v.id, 5);
      expect(updated.quantity).toBe(10);
    });

    it('throws InsufficientStockError when requested quantity exceeds available stock', async () => {
      const v = await variantRepo.create({ productId: 'p1', color: 'Blue', size: 'L', sku: 'SKU2' });
      await inventoryRepo.upsertStock(v.id, 2);

      await expect(service.decrementStock(v.id, 5)).rejects.toThrow(
        InsufficientStockError,
      );
    });

    it('throws VariantNotFoundError when variant does not exist', async () => {
      await expect(service.decrementStock('var_non_existent', 1)).rejects.toThrow(
        VariantNotFoundError,
      );
    });

    it('throws ValidationError when quantity is zero or negative', async () => {
      await expect(service.decrementStock('var_1', 0)).rejects.toThrow(
        ValidationError,
      );
    });
  });
});
