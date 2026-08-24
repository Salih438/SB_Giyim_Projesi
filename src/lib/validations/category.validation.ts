import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens'),
  parentId: z.string().min(1).nullable().optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z.object({
  id: z.string().min(1, 'Category ID is required'),
  name: z.string().min(1).max(100).optional(),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  parentId: z.string().min(1).nullable().optional(),
});

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const getCategoryBySlugSchema = z.object({
  slug: z.string().min(1, 'Category slug is required'),
});

export type GetCategoryBySlugInput = z.infer<typeof getCategoryBySlugSchema>;

export const getCategoryByIdSchema = z.object({
  id: z.string().min(1, 'Category ID is required'),
});

export type GetCategoryByIdInput = z.infer<typeof getCategoryByIdSchema>;

export const deleteCategorySchema = z.object({
  id: z.string().min(1, 'Category ID is required'),
});

export type DeleteCategoryInput = z.infer<typeof deleteCategorySchema>;
