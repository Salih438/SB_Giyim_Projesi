'use server';

import { safeActionErrorMessage } from '../security/action-error';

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
        altText: z.string().max(200).optional().nullable(),
        isPrimary: z.boolean().default(false),
        displayOrder: z.number().int().default(0),
      }),
    )
    .max(20).optional(),
  variants: z
    .array(
      z.object({
        color: z.string().min(1, 'Color is required').max(80),
        size: z.string().min(1, 'Size is required').max(30),
        sku: z.string().min(1, 'SKU is required').max(100),
        quantity: z.number().int().min(0, 'Quantity must be non-negative'),
        lowStockThreshold: z.number().int().min(0).default(5),
      }),
    )
    .min(1, 'At least one variant must be created').max(100),
}).strict();

export type CreateProductWithVariantsInput = z.infer<typeof createProductWithVariantsFormSchema>;

const updateProductInputSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  basePrice: z.number().int().min(0).optional(),
  categoryId: z.string().min(1).max(100).optional(),
  images: z.array(z.object({
    url: z.string().url().max(2048),
    altText: z.string().max(200).nullable().optional(),
    isPrimary: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(1000).optional(),
  }).strict()).max(20).optional(),
}).strict();

export async function createProductWithVariantsAction(
  formData: CreateProductWithVariantsInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const parsed = createProductWithVariantsFormSchema.safeParse(formData);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const createdProduct = await prismaAdmin.$transaction(async (tx) => {
      const productRepo = new PrismaProductRepository(tx);
      const variantRepo = new PrismaVariantRepository(tx);
      const inventoryRepo = new PrismaInventoryRepository(tx);
      const productImageRepo = new PrismaProductImageRepository(tx);
      const productService = new ProductService(productRepo);
      const inventoryService = new InventoryService(inventoryRepo, variantRepo);
      const productImageService = new ProductImageService(productImageRepo);
      const product = await productService.create({
        name: parsed.data.name,
        description: parsed.data.description,
        basePrice: parsed.data.basePrice,
        categoryId: parsed.data.categoryId,
      });
      for (const image of parsed.data.images ?? []) {
        await productImageService.add({
          productId: product.id,
          url: image.url,
          altText: image.altText || product.name,
          isPrimary: image.isPrimary,
          displayOrder: image.displayOrder,
        });
      }
      for (const variantInput of parsed.data.variants) {
        const variant = await variantRepo.create({
          productId: product.id,
          color: variantInput.color,
          size: variantInput.size,
          sku: variantInput.sku,
        });
        await inventoryService.updateStock({
          variantId: variant.id,
          quantity: variantInput.quantity,
          lowStockThreshold: variantInput.lowStockThreshold,
        });
      }
      return product;
    });

    revalidatePath('/admin/products');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');
    revalidatePath('/products');

    return { success: true, data: createdProduct };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to create product');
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

    const parsed = updateProductInputSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };

    const updated = await prismaAdmin.$transaction(async (tx) => {
      const productRepo = new PrismaProductRepository(tx);
      const productImageRepo = new PrismaProductImageRepository(tx);
      const productService = new ProductService(productRepo);
      const productImageService = new ProductImageService(productImageRepo);
      const product = await productService.update(id, {
        name: parsed.data.name,
        description: parsed.data.description,
        basePrice: parsed.data.basePrice,
        categoryId: parsed.data.categoryId,
      });
      if (parsed.data.images && parsed.data.images.length > 0) {
        await productImageService.deleteByProduct(id);
        for (const image of parsed.data.images) {
          await productImageService.add({
            productId: id,
            url: image.url,
            altText: image.altText || product.name,
            isPrimary: image.isPrimary ?? false,
            displayOrder: image.displayOrder ?? 0,
          });
        }
      }
      return product;
    });

    revalidatePath('/admin/products');
    revalidatePath(`/admin/products/${id}/edit`);
    revalidatePath('/admin');
    revalidatePath('/products');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to update product');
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
    const message = safeActionErrorMessage(error, 'Failed to delete product');
    return { success: false, error: message };
  }
}
