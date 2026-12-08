import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICartRepository } from '../interfaces/cart.repository.interface';
import type { CartEntity, CartItemEntity } from '../interfaces/types';
import type { Prisma } from '@prisma/client';
import { CartNotFoundError } from '../../errors';

type CartItemWithVariantAndProduct = Prisma.CartItemGetPayload<{
  include: {
    variant: {
      include: { product: true; inventory: true };
    };
  };
}>;

const cartDetails = {
  items: { include: { variant: { include: { product: true, inventory: true } } } },
} satisfies Prisma.CartInclude;

type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartDetails }>;

/**
 * Prisma implementation of ICartRepository
 */
export class PrismaCartRepository extends BasePrismaRepository implements ICartRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  /** Looks up a cart without creating or changing it. */
  async findForOwner(owner: { userId: string } | { sessionId: string }): Promise<CartEntity | null> {
    const cart = await this.db.cart.findUnique({ where: owner, include: cartDetails });
    return cart ? this.mapCartToEntity(cart) : null;
  }

  async getOrCreateForUser(userId: string): Promise<CartEntity> {
    return this.getOrCreate({ userId });
  }

  async getOrCreateForSession(sessionId: string): Promise<CartEntity> {
    return this.getOrCreate({ sessionId });
  }

  private async getOrCreate(owner: { userId: string } | { sessionId: string }): Promise<CartEntity> {
    const existing = await this.findForOwner(owner);
    if (existing) return existing;
    const { id } = await this.db.cart.upsert({
      where: owner,
      create: owner,
      update: owner,
      select: { id: true },
    });
    const cart = await this.getById(id);
    if (!cart) throw new CartNotFoundError(id);
    return cart;
  }

  async lockForMerge(sourceId: string, targetId: string): Promise<void> {
    await this.db.$queryRaw`
      SELECT id FROM public.carts
      WHERE id IN (${sourceId}, ${targetId}) ORDER BY id FOR UPDATE
    `;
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
              deletedAt: item.variant.deletedAt,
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
