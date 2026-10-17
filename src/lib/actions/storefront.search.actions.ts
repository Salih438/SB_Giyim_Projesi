'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { prismaAdmin } from '../db';
import { PrismaProductRepository } from '../repositories/prisma/product.prisma.repository';
import { ProductService, type SearchSuggestionsResult } from '../services/product.service';

export async function getSearchSuggestionsAction(
  query: string,
): Promise<{ success: boolean; data?: SearchSuggestionsResult; error?: string }> {
  try {
    const productRepo = new PrismaProductRepository(prismaAdmin);
    const productService = new ProductService(productRepo);

    const data = await productService.getSearchSuggestions(query, 6);
    return { success: true, data };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Arama önerileri alınamadı');
    return { success: false, error: message };
  }
}
