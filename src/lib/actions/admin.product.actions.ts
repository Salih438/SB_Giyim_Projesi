'use server';

import { requireAdminUser } from '../auth/admin-guard';
import { prisma } from '../db';
import { PrismaProductRepository } from '../repositories/prisma/product.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { ProductService } from '../services/product.service';
import { InventoryService } from '../services/inventory.service';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const createProductWithVariantsFormSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  description: z.string().max(2000).optional().nullable(),
  basePrice: z.number().int().min(0, 'Price must be non-negative'),
  categoryId: z.string().min(1, 'Category is required'),
  variants: z
    .array(
      z.object({
        color: z.string().min(1, 'Color is required'),
        size: z.string().min(1, 'Size is required'),
        sku: z.string().min(1, 'SKU is required'),
        quantity: z.number().int().min(0, 'Stock must be non-negative'),
        lowStockThreshold: z.number().int().min(0).default(5).optional(),
      }),
    )
    .min(1, 'At least one variant is required'),
});

export type CreateProductWithVariantsInput = z.infer<typeof createProductWithVariantsFormSchema>;

export async function createProductWithVariantsAction(
  data: CreateProductWithVariantsInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const parsed = createProductWithVariantsFormSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const productRepo = new PrismaProductRepository(prisma);
    const variantRepo = new PrismaVariantRepository(prisma);
    const inventoryRepo = new PrismaInventoryRepository(prisma);

    const productService = new ProductService(productRepo);
    const inventoryService = new InventoryService(inventoryRepo, variantRepo);

    // 1. Create product via ProductService
    const createdProduct = await productService.create({
      name: parsed.data.name,
      description: parsed.data.description,
      basePrice: parsed.data.basePrice,
      categoryId: parsed.data.categoryId,
    });

    // 2. Create variants and their initial inventory
    for (const v of parsed.data.variants) {
      const createdVariant = await variantRepo.create({
        productId: createdProduct.id,
        color: v.color,
        size: v.size,
        sku: v.sku,
      });

      await inventoryService.updateStock({
        variantId: createdVariant.id,
        quantity: v.quantity,
        lowStockThreshold: v.lowStockThreshold ?? 5,
      });
    }

    revalidatePath('/admin/products');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');

    return { success: true, data: createdProduct };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create product';
    return { success: false, error: message };
  }
}

export async function updateProductAction(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    basePrice?: number;
    categoryId?: string;
  },
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const productRepo = new PrismaProductRepository(prisma);
    const productService = new ProductService(productRepo);

    const updated = await productService.update(id, data);

    revalidatePath('/admin/products');
    revalidatePath(`/admin/products/${id}/edit`);
    revalidatePath('/admin');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update product';
    return { success: false, error: message };
  }
}

export async function softDeleteProductAction(
  id: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdminUser();

    const productRepo = new PrismaProductRepository(prisma);
    const productService = new ProductService(productRepo);

    await productService.softDelete(id);

    revalidatePath('/admin/products');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    return { success: false, error: message };
  }
}
