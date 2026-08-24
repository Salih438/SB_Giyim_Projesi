import type { IInventoryRepository } from '../repositories/interfaces/inventory.repository.interface';
import type { IVariantRepository } from '../repositories/interfaces/variant.repository.interface';
import type { InventoryEntity } from '../repositories/interfaces/types';
import { VariantNotFoundError, InsufficientStockError } from '../errors';
import {
  validate,
  checkAvailabilitySchema,
  decrementStockSchema,
  updateStockSchema,
  listInventorySchema,
  type UpdateStockInput,
  type ListInventoryInput,
} from '../validations';

/**
 * Inventory Business Logic Service
 * Enforces stock availability invariants and atomic adjustments.
 */
export class InventoryService {
  constructor(
    private readonly inventoryRepo: IInventoryRepository,
    private readonly variantRepo: IVariantRepository,
  ) {}

  /**
   * Lists all inventory items across variants.
   */
  async listAll(filters?: ListInventoryInput): Promise<InventoryEntity[]> {
    const validated = validate(listInventorySchema, filters ?? {});
    return this.inventoryRepo.listAll(validated);
  }

  /**
   * Lists only inventory items that have fallen to or below their low stock threshold.
   */
  async listLowStock(): Promise<InventoryEntity[]> {
    return this.inventoryRepo.listAll({ lowStockOnly: true });
  }

  /**
   * Verifies if requested quantity of a variant is currently in stock.
   */
  async checkAvailability(variantId: string, quantity: number): Promise<boolean> {
    const input = validate(checkAvailabilitySchema, { variantId, quantity });
    return this.inventoryRepo.checkAvailability(input.variantId, input.quantity);
  }

  /**
   * Atomically decrements stock for a variant.
   * Throws InsufficientStockError if inventory level is inadequate.
   */
  async decrementStock(variantId: string, quantity: number): Promise<InventoryEntity> {
    const input = validate(decrementStockSchema, { variantId, quantity });

    const variant = await this.variantRepo.getById(input.variantId);
    if (!variant) {
      throw new VariantNotFoundError(input.variantId);
    }

    const available = await this.inventoryRepo.checkAvailability(input.variantId, input.quantity);
    if (!available) {
      const current = await this.inventoryRepo.getByVariantId(input.variantId);
      throw new InsufficientStockError(input.variantId, input.quantity, current?.quantity ?? 0);
    }

    return this.inventoryRepo.decrement(input.variantId, input.quantity);
  }

  /**
   * Increments stock for a variant (e.g. order cancellation).
   */
  async incrementStock(variantId: string, quantity: number): Promise<InventoryEntity> {
    const input = validate(decrementStockSchema, { variantId, quantity });
    return this.inventoryRepo.increment(input.variantId, input.quantity);
  }

  /**
   * Sets or updates stock quantity for a variant.
   */
  async updateStock(input: UpdateStockInput): Promise<InventoryEntity> {
    const validated = validate(updateStockSchema, input);
    const variant = await this.variantRepo.getById(validated.variantId);

    if (!variant) {
      throw new VariantNotFoundError(validated.variantId);
    }

    return this.inventoryRepo.upsertStock(
      validated.variantId,
      validated.quantity,
      validated.lowStockThreshold,
    );
  }

  /**
   * Retrieves current stock level for a variant.
   */
  async getStock(variantId: string): Promise<InventoryEntity | null> {
    const input = validate(checkAvailabilitySchema, { variantId, quantity: 1 });
    return this.inventoryRepo.getByVariantId(input.variantId);
  }
}
