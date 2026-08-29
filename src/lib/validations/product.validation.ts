import { z } from 'zod';

export const listProductsFilterSchema = z.object({
  categoryId: z.string().min(1).optional(),
  categoryIds: z.array(z.string().min(1)).optional(),
  size: z.string().min(1).optional(),
  color: z.string().min(1).optional(),
  search: z.string().min(1).optional(),
  minPrice: z.number().int().min(0).optional(),
  maxPrice: z.number().int().min(0).optional(),
  sortBy: z.enum(['newest', 'price-asc', 'price-desc', 'name-asc', 'name-desc']).default('newest').optional(),

  inStockOnly: z.boolean().optional(),
  page: z.number().int().min(1).default(1).optional(),
  limit: z.number().int().min(1).max(100).default(20).optional(),
  includeDeleted: z.boolean().default(false).optional(),
});


export type ListProductsFilterInput = z.infer<typeof listProductsFilterSchema>;

export const getProductBySlugSchema = z.object({
  slug: z.string().min(1, 'Slug is required'),
  includeDeleted: z.boolean().default(false).optional(),
});

export type GetProductBySlugInput = z.infer<typeof getProductBySlugSchema>;

export const getProductByIdSchema = z.object({
  id: z.string().min(1, 'Product ID is required'),
  includeDeleted: z.boolean().default(false).optional(),
});

export type GetProductByIdInput = z.infer<typeof getProductByIdSchema>;

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  description: z.string().max(2000).nullable().optional(),
  basePrice: z.number().int('Base price must be in kuruş (integer)').min(0),
  categoryId: z.string().min(1, 'Category ID is required'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
  id: z.string().min(1, 'Product ID is required'),
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  basePrice: z.number().int().min(0).optional(),
  categoryId: z.string().min(1).optional(),
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;
