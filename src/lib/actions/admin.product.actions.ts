'use server';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import { PrismaProductRepository } from '../repositories/prisma/product.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { PrismaProductImageRepository } from '../repositories/prisma/product_image.prisma.repository';
import { ProductService } from '../services/product.service';
import { InventoryService } from '../services/inventory.service';
import { ProductImageService } from '../services/product_image.service';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const createProductWithVariantsFormSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  description: z.string().max(2000).optional().nullable(),
  basePrice: z.number().int().min(0, 'Price must be non-negative'),
  categoryId: z.string().min(1, 'Category is required'),
  images: z
    .array(
      z.object({
        url: z.string().url('Geçerli bir resim URLsi giriniz'),
        altText: z.string().optional().nullable(),
        isPrimary: z.boolean().default(false),
        displayOrder: z.number().int().default(0),
      }),
    )
    .optional(),
  variants: z
    .array(
      z.object({
        color: z.string().min(1, 'Color is required'),
        size: z.string().min(1, 'Size is required'),
        sku: z.string().min(1, 'SKU is required'),
        quantity: z.number().int().min(0, 'Quantity must be non-negative'),
        lowStockThreshold: z.number().int().min(0).default(5),
      }),
    )
    .min(1, 'At least one variant must be created'),
});

export type CreateProductWithVariantsInput = z.infer<typeof createProductWithVariantsFormSchema>;

export async function createProductWithVariantsAction(
  formData: CreateProductWithVariantsInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const parsed = createProductWithVariantsFormSchema.safeParse(formData);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const productRepo = new PrismaProductRepository(prismaAdmin);
    const variantRepo = new PrismaVariantRepository(prismaAdmin);
    const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
    const productImageRepo = new PrismaProductImageRepository(prismaAdmin);

    const productService = new ProductService(productRepo);
    const inventoryService = new InventoryService(inventoryRepo, variantRepo);
    const productImageService = new ProductImageService(productImageRepo);

    // 1. Create product via ProductService
    const createdProduct = await productService.create({
      name: parsed.data.name,
      description: parsed.data.description,
      basePrice: parsed.data.basePrice,
      categoryId: parsed.data.categoryId,
    });

    // 2. Persist Product Images via ProductImageService
    if (parsed.data.images && parsed.data.images.length > 0) {
      for (const img of parsed.data.images) {
        await productImageService.add({
          productId: createdProduct.id,
          url: img.url,
          altText: img.altText || createdProduct.name,
          isPrimary: img.isPrimary ?? false,
          displayOrder: img.displayOrder ?? 0,
        });
      }
    }

    // 3. Create variants and their initial inventory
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
    revalidatePath('/products');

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
    images?: Array<{ url: string; altText?: string | null; isPrimary?: boolean; displayOrder?: number }>;
  },
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const productRepo = new PrismaProductRepository(prismaAdmin);
    const productImageRepo = new PrismaProductImageRepository(prismaAdmin);

    const productService = new ProductService(productRepo);
    const productImageService = new ProductImageService(productImageRepo);

    const updated = await productService.update(id, {
      name: data.name,
      description: data.description,
      basePrice: data.basePrice,
      categoryId: data.categoryId,
    });

    // If new images provided, sync them via domain service
    if (data.images && data.images.length > 0) {
      // Clear existing and replace
      await productImageService.deleteByProduct(id);

      for (const img of data.images) {
        await productImageService.add({
          productId: id,
          url: img.url,
          altText: img.altText || updated.name,
          isPrimary: img.isPrimary ?? false,
          displayOrder: img.displayOrder ?? 0,
        });
      }
    }

    revalidatePath('/admin/products');
    revalidatePath(`/admin/products/${id}/edit`);
    revalidatePath('/admin');
    revalidatePath('/products');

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

    const productRepo = new PrismaProductRepository(prismaAdmin);
    const productService = new ProductService(productRepo);

    await productService.softDelete(id);

    revalidatePath('/admin/products');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');
    revalidatePath('/products');

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    return { success: false, error: message };
  }
}
