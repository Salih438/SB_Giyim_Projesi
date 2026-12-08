import type { ICartRepository } from '../repositories/interfaces/cart.repository.interface';
import type { IVariantRepository } from '../repositories/interfaces/variant.repository.interface';
import type { CartEntity, CartItemEntity } from '../repositories/interfaces/types';
import { CartNotFoundError, VariantNotFoundError } from '../errors';
import {
  validate,
  getOrCreateCartSchema,
  addCartItemSchema,
  updateCartItemQuantitySchema,
  removeCartItemSchema,
  getCartItemsSchema,
  type GetOrCreateCartInput,
} from '../validations';

export interface CartSummary {
  cart: CartEntity;
  itemCount: number;
  subtotal: number; // in kuruş
}

/**
 * Cart Business Logic Service
 * Manages customer carts, line item mutations, stock-clamped merging, and total price calculation.
 */
export class CartService {
  constructor(
    private readonly cartRepo: ICartRepository,
    private readonly variantRepo: IVariantRepository,
  ) {}

  /**
   * Retrieves an existing cart or creates a new one for an authenticated user or guest session.
   */
  async getOrCreateCart(input: GetOrCreateCartInput): Promise<CartEntity> {
    const validated = validate(getOrCreateCartSchema, input);

    if (validated.userId) {
      return this.cartRepo.getOrCreateForUser(validated.userId);
    }

    if (validated.sessionId) {
      return this.cartRepo.getOrCreateForSession(validated.sessionId);
    }

    throw new CartNotFoundError('No user or session identifier provided');
  }

  /**
   * Adds a variant to the cart with the requested quantity.
   */
  async addItem(cartId: string, variantId: string, quantity: number): Promise<CartItemEntity> {
    const input = validate(addCartItemSchema, { cartId, variantId, quantity });

    const [cart, variant] = await Promise.all([
      this.cartRepo.getById(input.cartId),
      this.variantRepo.getById(input.variantId),
    ]);

    if (!cart) throw new CartNotFoundError(input.cartId);
    if (!variant || variant.deletedAt || variant.product?.deletedAt) throw new VariantNotFoundError(input.variantId);

    return this.cartRepo.addItem(input.cartId, input.variantId, input.quantity);
  }

  /**
   * Updates quantity of a cart line item.
   * If quantity is 0, the item is removed from the cart.
   */
  async updateQuantity(cartItemId: string, quantity: number): Promise<CartItemEntity | null> {
    const input = validate(updateCartItemQuantitySchema, { cartItemId, quantity });

    if (input.quantity === 0) {
      await this.cartRepo.removeItem(input.cartItemId);
      return null;
    }

    return this.cartRepo.updateItemQuantity(input.cartItemId, input.quantity);
  }

  /**
   * Removes a line item from the cart.
   */
  async removeItem(cartItemId: string): Promise<void> {
    const input = validate(removeCartItemSchema, { cartItemId });
    await this.cartRepo.removeItem(input.cartItemId);
  }

  /**
   * Merges a guest cart into an authenticated customer cart.
   * Merges quantities for identical variantIds and clamps the combined quantity against live inventory.
   */
  async mergeCarts(
    sourceCartId: string,
    targetCartId: string,
    getStockForVariant: (variantId: string) => Promise<number>,
  ): Promise<CartEntity> {
    if (sourceCartId === targetCartId) {
      const existing = await this.cartRepo.getById(targetCartId);
      if (!existing) throw new CartNotFoundError(targetCartId);
      return existing;
    }

    const [sourceCart, targetCart] = await Promise.all([
      this.cartRepo.getById(sourceCartId),
      this.cartRepo.getById(targetCartId),
    ]);

    if (!targetCart) throw new CartNotFoundError(targetCartId);
    if (!sourceCart || !sourceCart.items || sourceCart.items.length === 0) {
      return targetCart;
    }

    try {
      const targetItems = targetCart.items ?? [];

      for (const sourceItem of sourceCart.items) {
        const existingTargetItem = targetItems.find((ti) => ti.variantId === sourceItem.variantId);
        const availableStock = await getStockForVariant(sourceItem.variantId);

        if (availableStock <= 0) {
          continue;
        }

        if (existingTargetItem) {
          const combinedQuantity = existingTargetItem.quantity + sourceItem.quantity;
          const clampedQuantity = Math.min(combinedQuantity, availableStock);
          await this.cartRepo.updateItemQuantity(existingTargetItem.id, clampedQuantity);
        } else {
          const clampedQuantity = Math.min(sourceItem.quantity, availableStock);
          if (clampedQuantity > 0) {
            await this.cartRepo.addItem(targetCartId, sourceItem.variantId, clampedQuantity);
          }
        }
      }
    } finally {
      await this.cartRepo.clearCart(sourceCartId);
    }

    const updated = await this.cartRepo.getById(targetCartId);
    return updated!;
  }

  /**
   * Calculates the subtotal amount for a cart based on line items and product base prices.
   * Canonical source of truth for cart totals (never duplicated in UI).
   */
  calculateTotal(cart: CartEntity): number {
    if (!cart.items || cart.items.length === 0) {
      return 0;
    }

    return cart.items.reduce((sum, item) => {
      const unitPrice = item.variant?.product?.basePrice ?? 0;
      return sum + unitPrice * item.quantity;
    }, 0);
  }

  /**
   * Retrieves cart by ID and computes the authoritative summary (subtotal + count).
   */
  async getCartSummary(cartId: string): Promise<CartSummary> {
    const input = validate(getCartItemsSchema, { cartId });
    const cart = await this.cartRepo.getById(input.cartId);

    if (!cart) {
      throw new CartNotFoundError(input.cartId);
    }

    return this.summarizeCart(cart);
  }

  /** Calculates the display totals for an already loaded cart. */
  summarizeCart(cart: CartEntity): CartSummary {
    const subtotal = this.calculateTotal(cart);
    const itemCount = cart.items?.reduce((count, item) => count + item.quantity, 0) ?? 0;

    return {
      cart,
      itemCount,
      subtotal,
    };
  }

  /**
   * Deletes all carts for a user (e.g. for GDPR/KVKK erasure).
   */
  async deleteUserCarts(userId: string): Promise<void> {
    await this.cartRepo.deleteByUser(userId);
  }
}
