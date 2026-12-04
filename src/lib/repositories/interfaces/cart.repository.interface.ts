import type { CartEntity, CartItemEntity } from './types';

/**
 * Interface for Cart and Cart Item Data Access
 */
export interface ICartRepository {
  /** Locks the two carts in a consistent order during a guest-to-customer merge. */
  lockForMerge(sourceId: string, targetId: string): Promise<void>;
  /**
   * Retrieves or creates a cart for an authenticated user.
   */
  getOrCreateForUser(userId: string): Promise<CartEntity>;

  /**
   * Retrieves or creates a cart for a guest session.
   */
  getOrCreateForSession(sessionId: string): Promise<CartEntity>;

  /**
   * Finds a cart by its ID, including all items and associated variant/product info.
   */
  getById(cartId: string): Promise<CartEntity | null>;

  /**
   * Adds an item to the cart or increments quantity if it already exists.
   */
  addItem(cartId: string, variantId: string, quantity: number): Promise<CartItemEntity>;

  /**
   * Updates the exact quantity of a specific cart item.
   */
  updateItemQuantity(cartItemId: string, quantity: number): Promise<CartItemEntity>;

  /**
   * Removes an item from the cart.
   */
  removeItem(cartItemId: string): Promise<void>;

  /**
   * Gets all items in a cart.
   */
  getItems(cartId: string): Promise<CartItemEntity[]>;

  /**
   * Clears all items from a cart.
   */
  clearCart(cartId: string): Promise<void>;

  /**
   * Deletes all carts associated with a user (e.g. for account erasure).
   */
  deleteByUser(userId: string): Promise<void>;
}
