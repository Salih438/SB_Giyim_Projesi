'use server';

import { prisma } from '../db';
import { PrismaProductRepository } from '../repositories/prisma/product.prisma.repository';
import { ProductService, type SearchSuggestionsResult } from '../services/product.service';

export async function getSearchSuggestionsAction(
  query: string,
): Promise<{ success: boolean; data?: SearchSuggestionsResult; error?: string }> {
  try {
    const productRepo = new PrismaProductRepository(prisma);
    const productService = new ProductService(productRepo);

    const data = await productService.getSearchSuggestions(query, 6);
    return { success: true, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Arama önerileri alınamadı';
    return { success: false, error: message };
  }
}
