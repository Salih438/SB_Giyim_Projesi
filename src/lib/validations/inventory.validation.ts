import { z } from 'zod';

export const checkAvailabilitySchema = z.object({
  variantId: z.string().min(1, 'Variant ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;

export const decrementStockSchema = z.object({
  variantId: z.string().min(1, 'Variant ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export type DecrementStockInput = z.infer<typeof decrementStockSchema>;

export const updateStockSchema = z.object({
  variantId: z.string().min(1, 'Variant ID is required'),
  quantity: z.number().int().min(0, 'Quantity must be non-negative'),
  lowStockThreshold: z.number().int().min(0).optional(),
});

export type UpdateStockInput = z.infer<typeof updateStockSchema>;

export const listInventorySchema = z.object({
  lowStockOnly: z.boolean().optional(),
});

export type ListInventoryInput = z.infer<typeof listInventorySchema>;
