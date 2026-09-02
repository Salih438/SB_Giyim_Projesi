import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICartRepository } from '../interfaces/cart.repository.interface';
import type { CartEntity, CartItemEntity } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

type CartItemWithVariantAndProduct = Prisma.CartItemGetPayload<{
  include: {
    variant: {
      include: { product: true; inventory: true };
    };
  };
}>;

type CartWithItems = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        variant: {
          include: { product: true; inventory: true };
        };
      };
    };
  };
}>;

/**
 * Prisma implementation of ICartRepository
 */
export class PrismaCartRepository extends BasePrismaRepository implements ICartRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getOrCreateForUser(userId: string): Promise<CartEntity> {
    let cart: CartWithItems | null = await this.db.cart.findFirst({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: { product: true, inventory: true },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await this.db.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              variant: {
                include: { product: true, inventory: true },
              },
            },
          },
        },
      });
    }

    return this.mapCartToEntity(cart);
  }

  async getOrCreateForSession(sessionId: string): Promise<CartEntity> {
    let cart: CartWithItems | null = await this.db.cart.findFirst({
      where: { sessionId },
      include: {
        items: {
          include: {
            variant: {
              include: { product: true, inventory: true },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await this.db.cart.create({
        data: { sessionId },
        include: {
          items: {
            include: {
              variant: {
                include: { product: true, inventory: true },
              },
            },
          },
        },
      });
    }

    return this.mapCartToEntity(cart);
  }

  async getById(cartId: string): Promise<CartEntity | null> {
    const cart: CartWithItems | null = await this.db.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            variant: {
              include: { product: true, inventory: true },
            },
          },
        },
      },
    });

    if (!cart) return null;
    return this.mapCartToEntity(cart);
  }

  async addItem(cartId: string, variantId: string, quantity: number): Promise<CartItemEntity> {
    const item: CartItemWithVariantAndProduct = await this.db.cartItem.upsert({
      where: {
        cartId_variantId: { cartId, variantId },
      },
      create: {
        cartId,
        variantId,
        quantity,
      },
      update: {
        quantity: { increment: quantity },
      },
      include: {
        variant: {
          include: { product: true, inventory: true },
        },
      },
    });

    return this.mapItemToEntity(item);
  }

  async updateItemQuantity(cartItemId: string, quantity: number): Promise<CartItemEntity> {
    const item: CartItemWithVariantAndProduct = await this.db.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
      include: {
        variant: {
          include: { product: true, inventory: true },
        },
      },
    });

    return this.mapItemToEntity(item);
  }

  async removeItem(cartItemId: string): Promise<void> {
    await this.db.cartItem.delete({
      where: { id: cartItemId },
    });
  }

  async getItems(cartId: string): Promise<CartItemEntity[]> {
    const items: CartItemWithVariantAndProduct[] = await this.db.cartItem.findMany({
      where: { cartId },
      include: {
        variant: {
          include: { product: true, inventory: true },
        },
      },
    });

    return items.map((item: CartItemWithVariantAndProduct): CartItemEntity => this.mapItemToEntity(item));
  }

  async clearCart(cartId: string): Promise<void> {
    await this.db.cartItem.deleteMany({
      where: { cartId },
    });
  }

  async deleteByUser(userId: string): Promise<void> {
    await this.db.cart.deleteMany({
      where: { userId },
    });
  }

  private mapItemToEntity(item: CartItemWithVariantAndProduct): CartItemEntity {
    return {
      id: item.id,
      cartId: item.cartId,
      variantId: item.variantId,
      quantity: item.quantity,
      variant: item.variant
        ? {
            id: item.variant.id,
            productId: item.variant.productId,
            color: item.variant.color,
            size: item.variant.size,
            sku: item.variant.sku,
            inventory: item.variant.inventory
              ? {
                  id: item.variant.inventory.id,
                  variantId: item.variant.inventory.variantId,
                  quantity: item.variant.inventory.quantity,
                  lowStockThreshold: item.variant.inventory.lowStockThreshold,
                }
              : null,
            product: item.variant.product
              ? {
                  id: item.variant.product.id,
                  name: item.variant.product.name,
                  description: item.variant.product.description,
                  basePrice: item.variant.product.basePrice,
                  categoryId: item.variant.product.categoryId,
                  createdAt: item.variant.product.createdAt,
                  updatedAt: item.variant.product.updatedAt,
                  deletedAt: item.variant.product.deletedAt,
                }
              : undefined,
          }
        : undefined,
    };
  }

  private mapCartToEntity(cart: CartWithItems): CartEntity {
    const items = cart.items ? cart.items.map((i: CartItemWithVariantAndProduct) => this.mapItemToEntity(i)) : [];
    return {
      id: cart.id,
      userId: cart.userId,
      sessionId: cart.sessionId,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
      items,
    };
  }
}
