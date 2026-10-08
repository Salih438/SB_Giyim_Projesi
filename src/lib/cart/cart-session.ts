import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { CartService } from '../services/cart.service';
import type { CartEntity } from '../repositories/interfaces/types';
import type { CartSummary } from '../services/cart.service';

const GUEST_CART_COOKIE = 'sb_cart_session';

export interface ResolvedCartContext {
  cart: CartEntity;
  cartSummary: CartSummary;
  cartService: CartService;
  userId: string | null;
  sessionId: string | null;
}

/**
 * Resolves the active cart context for the current request.
 * Safe for Server Component render (does not attempt to mutate cookies during GET).
 */
export async function getActiveCartContext(options: { createGuestCookie?: boolean } = {}): Promise<ResolvedCartContext> {
  const cookieStore = await cookies();
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const variantRepo = new PrismaVariantRepository(prismaAdmin);
  const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
  const cartService = new CartService(cartRepo, variantRepo);

  const guestSessionId = cookieStore.get(GUEST_CART_COOKIE)?.value;

  if (user) {
    // Authenticated user cart
    const userCart = await cartService.getOrCreateCart({ userId: user.id });

    // Check if there is a guest cart to merge
    if (guestSessionId) {
      const guestCart = await cartRepo.getOrCreateForSession(guestSessionId);

      if (guestCart.items && guestCart.items.length > 0) {
        await cartService.mergeCarts(
          guestCart.id,
          userCart.id,
          async (variantId: string) => {
            const inv = await inventoryRepo.getByVariantId(variantId);
            return inv?.quantity ?? 0;
          },
        );
      }

      // In Server Action context, clear guest cookie
      if (options.createGuestCookie) {
        try {
          cookieStore.delete(GUEST_CART_COOKIE);
        } catch {
          // Ignore if called in read-only render context
        }
      }
    }

    const cartSummary = await cartService.getCartSummary(userCart.id);

    return {
      cart: cartSummary.cart,
      cartSummary,
      cartService,
      userId: user.id,
      sessionId: null,
    };
  } else {
    // Guest session cart
    let sessionId = guestSessionId;

    if (!sessionId) {
      if (options.createGuestCookie) {
        sessionId = crypto.randomUUID();
        try {
          cookieStore.set(GUEST_CART_COOKIE, sessionId, {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 30, // 30 days
          });
        } catch {
          // Read-only fallback
        }
      } else {
        // Transient empty cart for initial guest render
        const emptyCart: CartEntity = {
          id: 'transient_guest_cart',
          userId: null,
          sessionId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [],
        };
        return {
          cart: emptyCart,
          cartSummary: {
            cart: emptyCart,
            itemCount: 0,
            subtotal: 0,
          },
          cartService,
          userId: null,
          sessionId: null,
        };
      }
    }

    const guestCart = await cartService.getOrCreateCart({ sessionId: sessionId! });
    const cartSummary = await cartService.getCartSummary(guestCart.id);

    return {
      cart: cartSummary.cart,
      cartSummary,
      cartService,
      userId: null,
      sessionId: sessionId!,
    };
  }
}
