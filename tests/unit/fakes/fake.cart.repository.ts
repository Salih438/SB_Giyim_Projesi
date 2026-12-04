import type { ICartRepository } from '@/lib/repositories/interfaces/cart.repository.interface';
import type { CartEntity, CartItemEntity } from '@/lib/repositories/interfaces/types';

export class FakeCartRepository implements ICartRepository {
  async lockForMerge(): Promise<void> {}
  public carts: CartEntity[] = [];
  public cartItems: CartItemEntity[] = [];

  async getOrCreateForUser(userId: string): Promise<CartEntity> {
    let cart = this.carts.find((c) => c.userId === userId);
    if (!cart) {
      cart = {
        id: `cart_user_${userId}`,
        userId,
        sessionId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      };
      this.carts.push(cart);
    }
    return this.hydrate(cart);
  }

  async getOrCreateForSession(sessionId: string): Promise<CartEntity> {
    let cart = this.carts.find((c) => c.sessionId === sessionId);
    if (!cart) {
      cart = {
        id: `cart_session_${sessionId}`,
        userId: null,
        sessionId,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      };
      this.carts.push(cart);
    }
    return this.hydrate(cart);
  }

  async getById(cartId: string): Promise<CartEntity | null> {
    const cart = this.carts.find((c) => c.id === cartId);
    if (!cart) return null;
    return this.hydrate(cart);
  }

  async addItem(cartId: string, variantId: string, quantity: number): Promise<CartItemEntity> {
    let item = this.cartItems.find((i) => i.cartId === cartId && i.variantId === variantId);
    if (item) {
      item.quantity += quantity;
    } else {
      item = {
        id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        cartId,
        variantId,
        quantity,
      };
      this.cartItems.push(item);
    }
    return { ...item };
  }

  async updateItemQuantity(cartItemId: string, quantity: number): Promise<CartItemEntity> {
    const idx = this.cartItems.findIndex((i) => i.id === cartItemId);
    if (idx === -1) throw new Error('CartItem not found');
    this.cartItems[idx]!.quantity = quantity;
    return { ...this.cartItems[idx]! };
  }

  async removeItem(cartItemId: string): Promise<void> {
    this.cartItems = this.cartItems.filter((i) => i.id !== cartItemId);
  }

  async getItems(cartId: string): Promise<CartItemEntity[]> {
    return this.cartItems.filter((i) => i.cartId === cartId).map((i) => ({ ...i }));
  }

  async clearCart(cartId: string): Promise<void> {
    this.cartItems = this.cartItems.filter((i) => i.cartId !== cartId);
  }

  async deleteByUser(userId: string): Promise<void> {
    const userCartIds = new Set(this.carts.filter((c) => c.userId === userId).map((c) => c.id));
    this.cartItems = this.cartItems.filter((i) => !userCartIds.has(i.cartId));
    this.carts = this.carts.filter((c) => c.userId !== userId);
  }

  private hydrate(cart: CartEntity): CartEntity {
    return {
      ...cart,
      items: this.cartItems.filter((i) => i.cartId === cart.id).map((i) => ({ ...i })),
    };
  }
}
