import type { InventoryEntity } from './types';

/**
 * Interface for Inventory Data Access
 */
export interface IInventoryRepository {
  /**
   * Retrieves inventory record for a specific variant.
   */
  getByVariantId(variantId: string): Promise<InventoryEntity | null>;

  /**
   * Lists all inventory items, optionally filtered to low-stock items.
   */
  listAll(filters?: { lowStockOnly?: boolean }): Promise<InventoryEntity[]>;

  /**
   * Checks if requested quantity is available in stock.
   */
  checkAvailability(variantId: string, quantity: number): Promise<boolean>;

  /**
   * Atomically decrements the stock quantity for a variant.
   * Returns updated inventory entity.
   */
  decrement(variantId: string, quantity: number, requireActiveListing?: boolean): Promise<InventoryEntity>;

  /**
   * Increments stock quantity (e.g. on order cancellation / restock).
   */
  increment(variantId: string, quantity: number): Promise<InventoryEntity>;

  /**
   * Sets or updates inventory level for a variant.
   */
  upsertStock(variantId: string, quantity: number, lowStockThreshold?: number): Promise<InventoryEntity>;
}
