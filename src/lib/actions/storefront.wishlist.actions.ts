'use server';

import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';

/**
 * Server Action: Batch fetches product records by their ID array.
 * Used by client-side favorites/wishlist views.
 */
export async function getWishlistProductsAction(productIds: string[]): Promise<{
  success: boolean;
  products: ProductEntity[];
  error?: string;
}> {
  try {
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return { success: true, products: [] };
    }

    const productRepo = new PrismaProductRepository(prismaAdmin);
    const productService = new ProductService(productRepo);

    const products = await productService.getProductsByIds(productIds);

    return {
      success: true,
      products,
    };
  } catch (err: unknown) {
    console.error('[WishlistActions:getWishlistProductsAction] Error fetching wishlist products:', err);
    return {
      success: false,
      products: [],
      error: 'Favori ürünler yüklenirken bir sorun oluştu.',
    };
  }
}
