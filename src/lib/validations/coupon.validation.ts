import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().min(1, 'Kupon kodu giriniz').max(50),
  subtotalAmount: z.number().int().min(0, 'Subtotal must be non-negative'), // in kuruş
  userId: z.string().uuid().optional(),
});

export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;

export const createCouponSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').max(50),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  discountValue: z.number().int().min(1, 'Discount value must be positive'),
  minOrderAmount: z.number().int().min(0).default(0),
  expiresAt: z.date().optional().nullable(),
  usageLimit: z.number().int().min(1).optional().nullable(),
  isActive: z.boolean().default(true),
});

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
