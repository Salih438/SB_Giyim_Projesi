import type { IInventoryRepository } from '@/lib/repositories/interfaces/inventory.repository.interface';
import type { InventoryEntity } from '@/lib/repositories/interfaces/types';
import { InsufficientStockError } from '@/lib/errors';

export class FakeInventoryRepository implements IInventoryRepository {
  public inventory: Map<string, InventoryEntity> = new Map();

  async getByVariantId(variantId: string): Promise<InventoryEntity | null> {
    const item = this.inventory.get(variantId);
    return item ? { ...item } : null;
  }

  async listAll(filters?: { lowStockOnly?: boolean }): Promise<InventoryEntity[]> {
    let list = Array.from(this.inventory.values()).map((item) => ({ ...item }));
    if (filters?.lowStockOnly) {
      list = list.filter((item) => item.quantity <= item.lowStockThreshold);
    }
    return list;
  }

  async checkAvailability(variantId: string, quantity: number): Promise<boolean> {
    const item = this.inventory.get(variantId);
    if (!item) return false;
    return item.quantity >= quantity;
  }

  async decrement(variantId: string, quantity: number): Promise<InventoryEntity> {
    const item = this.inventory.get(variantId);
    if (!item || item.quantity < quantity) {
      throw new InsufficientStockError(variantId, quantity, item?.quantity ?? 0);
    }
    const updated: InventoryEntity = {
      ...item,
      quantity: item.quantity - quantity,
    };
    this.inventory.set(variantId, updated);
    return { ...updated };
  }

  async increment(variantId: string, quantity: number): Promise<InventoryEntity> {
    const item = this.inventory.get(variantId) ?? {
      id: `inv_${variantId}`,
      variantId,
      quantity: 0,
      lowStockThreshold: 5,
    };
    const updated: InventoryEntity = {
      ...item,
      quantity: item.quantity + quantity,
    };
    this.inventory.set(variantId, updated);
    return { ...updated };
  }

  async upsertStock(variantId: string, quantity: number, lowStockThreshold = 5): Promise<InventoryEntity> {
    const item: InventoryEntity = {
      id: `inv_${variantId}`,
      variantId,
      quantity,
      lowStockThreshold,
    };
    this.inventory.set(variantId, item);
    return { ...item };
  }
}
