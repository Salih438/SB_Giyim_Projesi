import { cookies } from 'next/headers';
import { getStorefrontUser, readStorefrontUser } from '../supabase/storefront-user';
import { prismaAdmin } from '../db';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaTransactionManager } from '../repositories/prisma/transaction.prisma.manager';
import { CartService, type CartSummary } from '../services/cart.service';
import type { CartEntity } from '../repositories/interfaces/types';

const GUEST_CART_COOKIE = 'sb_cart_session';
const GUEST_CART_COOKIE_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface ResolvedCartContext {
  cart: CartEntity;
  cartSummary: CartSummary;
  cartService: CartService;
  userId: string | null;
  sessionId: string | null;
}

function emptyCart(): CartEntity {
  const now = new Date();
  return { id: 'transient_empty_cart', userId: null, sessionId: null, createdAt: now, updatedAt: now, items: [] };
}

async function mergeGuestCart(sourceId: string, targetId: string): Promise<void> {
  await new PrismaTransactionManager(prismaAdmin).run(async ({ carts, variants, inventory }) => {
    await carts.lockForMerge(sourceId, targetId);
    await new CartService(carts, variants).mergeCarts(
      sourceId, targetId, async (variantId) => (await inventory.getByVariantId(variantId))?.quantity ?? 0,
    );
  });
}

/** Resolves the current cart. Render paths read only, while mutations may start or merge a session. */
export async function getActiveCartContext(options: { createGuestCookie?: boolean } = {}): Promise<ResolvedCartContext> {
  const user = await (options.createGuestCookie ? readStorefrontUser() : getStorefrontUser());
  const cookieStore = await cookies();
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const cartService = new CartService(cartRepo, new PrismaVariantRepository(prismaAdmin));
  const userId = user?.id ?? null;
  let sessionId = cookieStore.get(GUEST_CART_COOKIE)?.value ?? null;

  if (options.createGuestCookie && !userId && !sessionId) {
    sessionId = crypto.randomUUID();
    cookieStore.set(GUEST_CART_COOKIE, sessionId, {
      path: '/', httpOnly: true, sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: GUEST_CART_COOKIE_AGE_SECONDS,
    });
  }

  const owner = userId ? { userId } : sessionId ? { sessionId } : null;
  const existing = owner && await cartRepo.findForOwner(owner);
  let cart = existing || (options.createGuestCookie && owner ? await cartService.getOrCreateCart(owner) : emptyCart());
  if (options.createGuestCookie && userId && sessionId) {
    const guestCart = await cartRepo.findForOwner({ sessionId });
    if (guestCart?.items?.length) {
      await mergeGuestCart(guestCart.id, cart.id);
      cart = (await cartService.getCartSummary(cart.id)).cart;
    }
    cookieStore.delete(GUEST_CART_COOKIE);
  }
  return { cart, cartSummary: cartService.summarizeCart(cart), cartService, userId, sessionId: userId ? null : sessionId };
}
