import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IInventoryRepository } from '../interfaces/inventory.repository.interface';
import type { InventoryEntity } from '../interfaces/types';
import { InsufficientStockError } from '../../errors';
import type { Inventory, Prisma } from '@prisma/client';

type InventoryWithVariant = Prisma.InventoryGetPayload<{
  include: {
    variant: {
      include: {
        product: true;
      };
    };
  };
}>;

/**
 * Prisma implementation of IInventoryRepository
 */
export class PrismaInventoryRepository extends BasePrismaRepository implements IInventoryRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getByVariantId(variantId: string): Promise<InventoryEntity | null> {
    const inv: Inventory | null = await this.db.inventory.findUnique({
      where: { variantId },
    });

    if (!inv) return null;

    return {
      id: inv.id,
      variantId: inv.variantId,
      quantity: inv.quantity,
      lowStockThreshold: inv.lowStockThreshold,
    };
  }

  async listAll(filters?: { lowStockOnly?: boolean }): Promise<InventoryEntity[]> {
    const items: InventoryWithVariant[] = await this.db.inventory.findMany({
      include: {
        variant: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        quantity: 'asc',
      },
    });

    let results = items.map((inv: InventoryWithVariant): InventoryEntity => ({
      id: inv.id,
      variantId: inv.variantId,
      quantity: inv.quantity,
      lowStockThreshold: inv.lowStockThreshold,
      variant: inv.variant
        ? {
            id: inv.variant.id,
            productId: inv.variant.productId,
            color: inv.variant.color,
            size: inv.variant.size,
            sku: inv.variant.sku,
            product: inv.variant.product
              ? {
                  id: inv.variant.product.id,
                  name: inv.variant.product.name,
                  description: inv.variant.product.description,
                  basePrice: inv.variant.product.basePrice,
                  categoryId: inv.variant.product.categoryId,
                  createdAt: inv.variant.product.createdAt,
                  updatedAt: inv.variant.product.updatedAt,
                  deletedAt: inv.variant.product.deletedAt,
                }
              : undefined,
          }
        : undefined,
    }));

    if (filters?.lowStockOnly) {
      results = results.filter((item) => item.quantity <= item.lowStockThreshold);
    }

    return results;
  }

  async checkAvailability(variantId: string, quantity: number): Promise<boolean> {
    const inv: Inventory | null = await this.db.inventory.findUnique({
      where: { variantId },
    });

    if (!inv) return false;
    return inv.quantity >= quantity;
  }

  async decrement(variantId: string, quantity: number, requireActiveListing = false): Promise<InventoryEntity> {
    // Single atomic conditional UPDATE to prevent race conditions
    const count = await this.db.$executeRaw`
      UPDATE inventory
      SET quantity = quantity - ${quantity}
      WHERE variant_id = ${variantId} AND quantity >= ${quantity}
        AND (${!requireActiveListing} OR EXISTS (
          SELECT 1 FROM public.variants AS variant
          JOIN public.products AS product ON product.id = variant.product_id
          WHERE variant.id = ${variantId} AND variant.deleted_at IS NULL AND product.deleted_at IS NULL
          FOR SHARE OF variant, product
        ))
    `;

    if (count === 0) {
      const current = await this.db.inventory.findUnique({
        where: { variantId },
      });
      throw new InsufficientStockError(variantId, quantity, current?.quantity ?? 0);
    }

    const updated = await this.db.inventory.findUnique({
      where: { variantId },
    });

    if (!updated) {
      throw new InsufficientStockError(variantId, quantity, 0);
    }

    return {
      id: updated.id,
      variantId: updated.variantId,
      quantity: updated.quantity,
      lowStockThreshold: updated.lowStockThreshold,
    };
  }

  async increment(variantId: string, quantity: number): Promise<InventoryEntity> {
    const updated: Inventory = await this.db.inventory.update({
      where: { variantId },
      data: {
        quantity: { increment: quantity },
      },
    });

    return {
      id: updated.id,
      variantId: updated.variantId,
      quantity: updated.quantity,
      lowStockThreshold: updated.lowStockThreshold,
    };
  }

  async upsertStock(variantId: string, quantity: number, lowStockThreshold = 5): Promise<InventoryEntity> {
    const record: Inventory = await this.db.inventory.upsert({
      where: { variantId },
      create: {
        variantId,
        quantity,
        lowStockThreshold,
      },
      update: {
        quantity,
        lowStockThreshold,
      },
    });

    return {
      id: record.id,
      variantId: record.variantId,
      quantity: record.quantity,
      lowStockThreshold: record.lowStockThreshold,
    };
  }
}
