'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaTransactionManager } from '../repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../services/order.service';
import { CartService } from '../services/cart.service';
import { SimulatedPaymentProvider } from '../services/payment/SimulatedPaymentProvider';
import { checkoutFormSchema } from '../validations';
import { checkRateLimitAsync } from '../security/rate-limiter';
import { InsufficientStockError } from '../errors';

export interface CheckoutActionResult { success: boolean; checkoutUrl?: string; orderId?: string; error?: string }

/** Validates checkout, atomically reserves inventory, and starts simulated payment. */
export async function createCheckoutSessionAction(input: unknown): Promise<CheckoutActionResult> {
  try {
    const source = typeof input === 'object' && input !== null ? input : {};
    const parsed = checkoutFormSchema.safeParse({
      ...source,
      acceptAgreements: (source as { acceptAgreements?: boolean }).acceptAgreements ?? true,
    });
    if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid checkout details.' };

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return { success: false, error: 'Sign in before placing an order.' };

    const limited = await checkRateLimitAsync(`checkout:${user.id}`, 10, 60000);
    if (!limited.success) return { success: false, error: `Too many attempts. Try again in ${limited.reset} seconds.` };

    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const cartService = new CartService(cartRepo, new PrismaVariantRepository(prismaAdmin));
    const cart = await cartService.getOrCreateCart({ userId: user.id });
    if (!cart.items?.length) return { success: false, error: 'Your cart is empty.' };

    const orderService = new OrderService(
      new PrismaOrderRepository(prismaAdmin),
      cartRepo,
      new PrismaTransactionManager(prismaAdmin),
    );
    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: user.id,
      couponCode: parsed.data.couponCode,
      shippingAmount: parsed.data.deliveryMethod === 'express' ? 5990 : undefined,
      shippingAddress: parsed.data.shippingAddress,
    });
    const intent = await new SimulatedPaymentProvider().createPaymentIntent(order.id, order.totalAmount);
    await prismaAdmin.payment.upsert({
      where: { orderId: order.id },
      update: { provider: 'simulated', paymentIntentId: intent.paymentId, amount: order.totalAmount, status: 'PENDING' },
      create: { orderId: order.id, provider: 'simulated', paymentIntentId: intent.paymentId, amount: order.totalAmount, status: 'PENDING' },
    });
    return {
      success: true,
      checkoutUrl: `/checkout/simulate?orderId=${encodeURIComponent(order.id)}&paymentId=${encodeURIComponent(intent.paymentId)}`,
      orderId: order.id,
    };
  } catch (error: unknown) {
    if (error instanceof InsufficientStockError) {
      return { success: false, error: 'One or more selected items no longer have enough stock. Review your cart and try again.' };
    }
    console.error('[Checkout] Unable to create checkout session', error instanceof Error ? error.name : 'Unknown error');
    return { success: false, error: 'Unable to start checkout. Please try again.' };
  }
}
