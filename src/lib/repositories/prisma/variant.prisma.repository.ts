import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IVariantRepository } from '../interfaces/variant.repository.interface';
import type { VariantEntity } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

type VariantWithInventoryAndProduct = Prisma.VariantGetPayload<{
  include: {
    inventory: true;
    product: true;
  };
}>;

type VariantWithInventory = Prisma.VariantGetPayload<{
  include: {
    inventory: true;
  };
}>;

/**
 * Prisma implementation of IVariantRepository
 */
export class PrismaVariantRepository extends BasePrismaRepository implements IVariantRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getById(id: string): Promise<VariantEntity | null> {
    const v: VariantWithInventoryAndProduct | null = await this.db.variant.findUnique({
      where: { id },
      include: {
        inventory: true,
        product: true,
      },
    });

    if (!v) return null;

    return {
      id: v.id,
      productId: v.productId,
      color: v.color,
      size: v.size,
      sku: v.sku,
      deletedAt: v.deletedAt,
      inventory: v.inventory
        ? {
            id: v.inventory.id,
            variantId: v.inventory.variantId,
            quantity: v.inventory.quantity,
            lowStockThreshold: v.inventory.lowStockThreshold,
          }
        : null,
      product: v.product
        ? {
            id: v.product.id,
            name: v.product.name,
            description: v.product.description,
            basePrice: v.product.basePrice,
            categoryId: v.product.categoryId,
            createdAt: v.product.createdAt,
            updatedAt: v.product.updatedAt,
            deletedAt: v.product.deletedAt,
          }
        : undefined,
    };
  }

  async getBySku(sku: string): Promise<VariantEntity | null> {
    const v: VariantWithInventoryAndProduct | null = await this.db.variant.findUnique({
      where: { sku },
      include: {
        inventory: true,
        product: true,
      },
    });

    if (!v) return null;

    return {
      id: v.id,
      productId: v.productId,
      color: v.color,
      size: v.size,
      sku: v.sku,
      inventory: v.inventory
        ? {
            id: v.inventory.id,
            variantId: v.inventory.variantId,
            quantity: v.inventory.quantity,
            lowStockThreshold: v.inventory.lowStockThreshold,
          }
        : null,
    };
  }

  async listByProduct(productId: string): Promise<VariantEntity[]> {
    const variants: VariantWithInventory[] = await this.db.variant.findMany({
      where: { productId },
      include: {
        inventory: true,
      },
      orderBy: [{ color: 'asc' }, { size: 'asc' }],
    });

    return variants.map((v: VariantWithInventory): VariantEntity => ({
      id: v.id,
      productId: v.productId,
      color: v.color,
      size: v.size,
      sku: v.sku,
      inventory: v.inventory
        ? {
            id: v.inventory.id,
            variantId: v.inventory.variantId,
            quantity: v.inventory.quantity,
            lowStockThreshold: v.inventory.lowStockThreshold,
          }
        : null,
    }));
  }

  async create(data: {
    productId: string;
    color: string;
    size: string;
    sku: string;
  }): Promise<VariantEntity> {
    const created: VariantWithInventory = await this.db.variant.create({
      data: {
        productId: data.productId,
        color: data.color,
        size: data.size,
        sku: data.sku,
      },
      include: {
        inventory: true,
      },
    });

    return {
      id: created.id,
      productId: created.productId,
      color: created.color,
      size: created.size,
      sku: created.sku,
      inventory: created.inventory
        ? {
            id: created.inventory.id,
            variantId: created.inventory.variantId,
            quantity: created.inventory.quantity,
            lowStockThreshold: created.inventory.lowStockThreshold,
          }
        : null,
    };
  }

  async update(
    id: string,
    data: Partial<{
      color: string;
      size: string;
      sku: string;
    }>,
  ): Promise<VariantEntity> {
    const updated: VariantWithInventory = await this.db.variant.update({
      where: { id },
      data: {
        ...(data.color !== undefined && { color: data.color }),
        ...(data.size !== undefined && { size: data.size }),
        ...(data.sku !== undefined && { sku: data.sku }),
      },
      include: {
        inventory: true,
      },
    });

    return {
      id: updated.id,
      productId: updated.productId,
      color: updated.color,
      size: updated.size,
      sku: updated.sku,
      inventory: updated.inventory
        ? {
            id: updated.inventory.id,
            variantId: updated.inventory.variantId,
            quantity: updated.inventory.quantity,
            lowStockThreshold: updated.inventory.lowStockThreshold,
          }
        : null,
    };
  }
}
