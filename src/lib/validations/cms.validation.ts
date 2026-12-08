import { z } from 'zod';

export const siteSettingSchema = z.object({
  key: z.string().min(1, 'Key is required'),
  value: z.string(),
});

export const updateSiteSettingsSchema = z.record(z.string(), z.string());

export const customPageSchema = z.object({
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase alphanumeric and hyphens'),
  title: z.string().min(1, 'Title is required').max(200),
  content: z.string().min(1, 'Content is required'),
  isPublished: z.boolean().default(true).optional(),
});

export type CustomPageInput = z.infer<typeof customPageSchema>;

export const updateCustomPageSchema = z.object({
  id: z.string().min(1, 'Page ID is required'),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).optional(),
  isPublished: z.boolean().optional(),
});

export type UpdateCustomPageInput = z.infer<typeof updateCustomPageSchema>;

export const productImageUrlSchema = z.string().max(2048).refine((value) =>
  (/^https?:\/\//i.test(value) && URL.canParse(value))
  || /^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9_.-]*$/i.test(value),
  'Geçerli bir görsel adresi giriniz.',
);

export const productImageSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  variantId: z.string().nullable().optional(),
  url: productImageUrlSchema,
  altText: z.string().max(200).nullable().optional(),
  displayOrder: z.number().int().default(0).optional(),
  isPrimary: z.boolean().default(false).optional(),
});

export type ProductImageInput = z.infer<typeof productImageSchema>;
