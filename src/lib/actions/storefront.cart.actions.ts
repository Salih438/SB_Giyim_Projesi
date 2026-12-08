'use server';

import { safeActionErrorMessage } from '../security/action-error';
import { VariantNotFoundError } from '../errors';

import { getActiveCartContext } from '../cart/cart-session';
import { prismaAdmin } from '../db';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { CartSummary } from '../services/cart.service';
import type { CartItemEntity } from '../repositories/interfaces/types';

const addToCartSchema = z.object({
  variantId: z.string().min(1, 'Variant ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(50),
});

const updateQuantitySchema = z.object({
  cartItemId: z.string().min(1, 'Cart Item ID is required'),
  quantity: z.number().int().min(0, 'Quantity cannot be negative').max(50),
});

const removeItemSchema = z.object({
  cartItemId: z.string().min(1, 'Cart Item ID is required'),
});

export interface CartActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Retrieves the current authoritative cart summary.
 */
export async function getCartSummaryAction(): Promise<CartActionResult<CartSummary>> {
  try {
    const { cartSummary } = await getActiveCartContext();
    return { success: true, data: cartSummary };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to fetch cart');
    return { success: false, error: message };
  }
}

/**
 * Adds an item to the current active cart with mandatory real-time stock enforcement.
 */
export async function addToCartAction(input: {
  variantId: string;
  quantity: number;
}): Promise<CartActionResult<CartSummary>> {
  try {
    const parsed = addToCartSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
    const { cart, cartService } = await getActiveCartContext({ createGuestCookie: true });

    // Check existing quantity of this variant already in cart
    const existingItem = cart.items?.find((item: CartItemEntity) => item.variantId === parsed.data.variantId);
    const existingQty = existingItem?.quantity ?? 0;
    const requestedTotalQty = existingQty + parsed.data.quantity;

    // Check stock availability
    const inv = await inventoryRepo.getByVariantId(parsed.data.variantId);
    const availableStock = inv?.quantity ?? 0;

    if (availableStock <= 0) {
      return { success: false, error: 'Seçtiğiniz ürünün stoğu tükenmiştir.' };
    }

    if (requestedTotalQty > availableStock) {
      return {
        success: false,
        error: `Yetersiz stok. Sepetinizdeki miktar ile birlikte en fazla ${availableStock} adet ekleyebilirsiniz.`,
      };
    }

    await cartService.addItem(cart.id, parsed.data.variantId, parsed.data.quantity);
    const updatedSummary = await cartService.getCartSummary(cart.id);

    revalidatePath('/cart');
    revalidatePath('/products');
    revalidatePath('/');

    return { success: true, data: updatedSummary };
  } catch (error: unknown) {
    if (error instanceof VariantNotFoundError) return { success: false, error: 'Seçtiğiniz ürün artık satışta değil.' };
    const message = safeActionErrorMessage(error, 'Sepete eklenirken hata oluştu');
    return { success: false, error: message };
  }
}

/**
 * Updates cart line item quantity with real-time stock enforcement.
 */
export async function updateCartItemQuantityAction(input: {
  cartItemId: string;
  quantity: number;
}): Promise<CartActionResult<CartSummary>> {
  try {
    const parsed = updateQuantitySchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const { cart, cartService } = await getActiveCartContext();
    const item = cart.items?.find((i: CartItemEntity) => i.id === parsed.data.cartItemId);

    if (!item) {
      return { success: false, error: 'Sepet öğesi bulunamadı' };
    }

    if (parsed.data.quantity > 0) {
      const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
      const inv = await inventoryRepo.getByVariantId(item.variantId);
      const availableStock = inv?.quantity ?? 0;

      if (parsed.data.quantity > availableStock) {
        return {
          success: false,
          error: `Yetersiz stok. Mevcut stok: ${availableStock} adet.`,
        };
      }
    }

    await cartService.updateQuantity(parsed.data.cartItemId, parsed.data.quantity);
    const updatedSummary = await cartService.getCartSummary(cart.id);

    revalidatePath('/cart');
    revalidatePath('/');

    return { success: true, data: updatedSummary };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Miktar güncellenirken hata oluştu');
    return { success: false, error: message };
  }
}

/**
 * Removes a line item from the cart.
 */
export async function removeCartItemAction(input: {
  cartItemId: string;
}): Promise<CartActionResult<CartSummary>> {
  try {
    const parsed = removeItemSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }

    const { cart, cartService } = await getActiveCartContext();

    // Verify caller ownership/membership in active cart
    const itemExists = cart.items?.some((i: CartItemEntity) => i.id === parsed.data.cartItemId);
    if (!itemExists) {
      return { success: false, error: 'Sepet öğesi bulunamadı veya yetkiniz yok' };
    }

    await cartService.removeItem(parsed.data.cartItemId);
    const updatedSummary = await cartService.getCartSummary(cart.id);

    revalidatePath('/cart');
    revalidatePath('/');

    return { success: true, data: updatedSummary };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Ürün sepetten silinirken hata oluştu');
    return { success: false, error: message };
  }
}
