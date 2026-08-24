import { z } from 'zod';

export const getOrCreateCartSchema = z
  .object({
    userId: z.string().uuid().nullable().optional(),
    sessionId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => !!data.userId || !!data.sessionId, {
    message: 'Either userId or sessionId must be provided to retrieve or create a cart',
  });

export type GetOrCreateCartInput = z.infer<typeof getOrCreateCartSchema>;

export const addCartItemSchema = z.object({
  cartId: z.string().min(1, 'Cart ID is required'),
  variantId: z.string().min(1, 'Variant ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;

export const updateCartItemQuantitySchema = z.object({
  cartItemId: z.string().min(1, 'Cart Item ID is required'),
  quantity: z.number().int().min(0, 'Quantity cannot be negative'),
});

export type UpdateCartItemQuantityInput = z.infer<typeof updateCartItemQuantitySchema>;

export const removeCartItemSchema = z.object({
  cartItemId: z.string().min(1, 'Cart Item ID is required'),
});

export type RemoveCartItemInput = z.infer<typeof removeCartItemSchema>;

export const getCartItemsSchema = z.object({
  cartId: z.string().min(1, 'Cart ID is required'),
});

export type GetCartItemsInput = z.infer<typeof getCartItemsSchema>;
