'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { PrismaTransactionManager } from '../repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../services/order.service';
import { CartService } from '../services/cart.service';
import { StripePaymentProvider } from '../payments/stripe/stripe.payment.provider';
import { checkoutFormSchema, type ShippingAddressInput } from '../validations';
import { checkRateLimitAsync } from '../security/rate-limiter';
import { headers } from 'next/headers';

export interface CheckoutActionResult {
  success: boolean;
  checkoutUrl?: string;
  orderId?: string;
  error?: string;
}

/**
 * Initiates an atomic checkout process:
 * Validates shipping address, verifies inventory, creates PENDING order,
 * decrements stock, clears cart, and initiates Stripe payment session.
 */
export async function createCheckoutSessionAction(input: {
  shippingAddress: ShippingAddressInput;
  deliveryMethod: 'standard' | 'express';
  couponCode?: string;
  acceptAgreements?: boolean;
}): Promise<CheckoutActionResult> {
  try {
    const parsed = checkoutFormSchema.safeParse({
      ...input,
      acceptAgreements: input.acceptAgreements ?? true,
    });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? 'Geçersiz form bilgileri',
      };
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: 'Sipariş vermek için lütfen önce giriş yapınız.',
      };
    }

    // Rate Limiting: max 10 checkout attempts per minute per authenticated user
    const rateCheck = await checkRateLimitAsync(`checkout:${user.id}`, 10, 60000);
    if (!rateCheck.success) {
      return {
        success: false,
        error: `Çok fazla ödeme denemesi yapıldı. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
      };
    }

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const variantRepo = new PrismaVariantRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);

    const orderService = new OrderService(orderRepo, cartRepo, txManager);
    const cartService = new CartService(cartRepo, variantRepo);

    // Get user cart
    const userCart = await cartService.getOrCreateCart({ userId: user.id });
    if (!userCart.items || userCart.items.length === 0) {
      return {
        success: false,
        error: 'Sepetiniz boş. Lütfen sepetinize ürün ekleyin.',
      };
    }

    // Express shipping is fixed 59.90 TL, standard shipping is computed server-side by OrderService based on post-discount subtotal
    const shippingAmount = parsed.data.deliveryMethod === 'express' ? 5990 : undefined;

    // Atomic order creation, coupon validation & reservation, inventory decrement, shipping address snapshot
    const order = await orderService.createFromCart({
      cartId: userCart.id,
      userId: user.id,
      couponCode: parsed.data.couponCode,
      shippingAmount,
      shippingAddress: parsed.data.shippingAddress,
    });

    // Determine host for redirect URLs
    const headerList = await headers();
    const host = headerList.get('host') || 'localhost:3000';
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const origin = `${protocol}://${host}`;

    const paymentProvider = new StripePaymentProvider();
    const paymentResult = await paymentProvider.initiatePayment({
      orderId: order.id,
      amount: order.totalAmount,
      currency: 'try',
      customerEmail: user.email,
      customerName: parsed.data.shippingAddress.fullName,
      items: [
        {
          name: `SB Giyim Siparişi #${order.id.slice(0, 8)}`,
          unitPrice: order.totalAmount,
          quantity: 1,
        },
      ],
      successUrl: `${origin}/checkout/success?orderId=${order.id}`,
      cancelUrl: `${origin}/checkout/cancel?orderId=${order.id}`,
      metadata: {
        orderId: order.id,
        userId: user.id,
        phone: parsed.data.shippingAddress.phone,
        city: parsed.data.shippingAddress.city,
      },
    });

    return {
      success: true,
      checkoutUrl: paymentResult.checkoutUrl,
      orderId: order.id,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Ödeme başlatılırken bir hata oluştu';
    return {
      success: false,
      error: message,
    };
  }
}
