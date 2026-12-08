'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { createSupabaseAdminClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '../repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../services/order.service';
import { StripePaymentProvider } from '../payments/stripe/stripe.payment.provider';
import { createDemoCheckoutService } from '../services/payment/demo-checkout.server';
import { isDemoPaymentMode } from '../services/payment/payment-mode';
import { getOrderByIdSchema, updateOrderStatusSchema, validate } from '../validations';
import { ResendEmailProvider } from '../email/resend/resend.email.provider';
import { revalidatePath } from 'next/cache';
import type { OrderStatus } from '../repositories/interfaces/types';

/** Updates fulfillment or cancels an unpaid order through its payment service. */
export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
  trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const admin = await requireAdminUser();
    const input = validate(updateOrderStatusSchema, {
      orderId, status, shippingCarrier: trackingInfo?.shippingCarrier, trackingNumber: trackingInfo?.trackingNumber,
    });

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    const order = await orderService.getById(input.orderId, { role: 'ADMIN' });
    const updated = input.status === 'CANCELLED' && order.payment?.provider === 'simulated'
      ? await createDemoCheckoutService().cancelPending(input.orderId, admin.profile.role)
      : await orderService.updateStatus(input.orderId, input.status, input);

    // If marked as SHIPPED with tracking info, attempt to dispatch shipping update email
    if (!isDemoPaymentMode() && status === 'SHIPPED' && trackingInfo?.shippingCarrier && trackingInfo?.trackingNumber) {
      try {
        const supabaseAdmin = createSupabaseAdminClient();
        const { data: { user: authUser } } = await supabaseAdmin.auth.admin.getUserById(updated.userId);
        const customerEmail = authUser?.email;

        if (customerEmail) {
          const emailProvider = new ResendEmailProvider();
          // Attempt email send (non-blocking)
          await emailProvider.sendShippingUpdate({
            to: customerEmail,
            order: updated,
            carrier: trackingInfo.shippingCarrier,
            trackingNumber: trackingInfo.trackingNumber,
          });
        } else {
          console.warn(`[Admin] No auth email found for userId ${updated.userId}; skipping shipping notification email.`);
        }
      } catch (emailErr) {
        console.error('[Admin] Shipping email dispatch failed', emailErr instanceof Error ? emailErr.name : 'Unknown error');
      }
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin');
    revalidatePath('/account/orders');

    return { success: true, data: updated };
  } catch (error: unknown) {
    console.error('[Admin orders] Could not update order', error instanceof Error ? error.name : 'Unknown error');
    const message = safeActionErrorMessage(error, 'Sipariş durumu güncellenemedi.');
    return { success: false, error: message };
  }
}

/** Records a demo refund locally and keeps the legacy gateway behind explicit Stripe mode. */
export async function refundOrderAction(
  orderId: string,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const admin = await requireAdminUser();
    const input = validate(getOrderByIdSchema, { orderId });

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);
    const caller = { userId: admin.userId, role: admin.profile.role };
    const order = await orderService.getById(input.orderId, caller);
    const demo = isDemoPaymentMode() || order.payment?.provider === 'simulated';
    const demoCheckout = demo ? createDemoCheckoutService() : null;
    const refunded = demoCheckout
      ? await (order.status === 'PENDING'
        ? demoCheckout.cancelPending(input.orderId, admin.profile.role)
        : demoCheckout.refund(input.orderId, admin.profile.role))
      : await orderService.refundAndCancelOrder(input.orderId, caller, new StripePaymentProvider());

    // Attempt to dispatch refund notification email (non-blocking)
    if (!demo) try {
      const supabaseAdmin = createSupabaseAdminClient();
      const { data: { user: authUser } } = await supabaseAdmin.auth.admin.getUserById(refunded.userId);
      const customerEmail = authUser?.email;

      if (customerEmail) {
        const emailProvider = new ResendEmailProvider();
        await emailProvider.sendOrderRefund({
          to: customerEmail,
          order: refunded,
          refundAmount: refunded.totalAmount,
          customerName: refunded.shippingAddressSnapshot?.fullName,
        });
      }
    } catch (emailErr) {
      console.error('[Admin] Refund email dispatch failed', emailErr instanceof Error ? emailErr.name : 'Unknown error');
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin');
    revalidatePath('/account/orders');

    return { success: true, data: refunded };
  } catch (error: unknown) {
    console.error('[Admin orders] Could not refund order', error instanceof Error ? error.name : 'Unknown error');
    const message = safeActionErrorMessage(error, 'Sipariş iadesi kaydedilemedi.');
    return { success: false, error: message };
  }
}
