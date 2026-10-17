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
import { SimulatedPaymentProvider } from '../services/payment/SimulatedPaymentProvider';
import { ResendEmailProvider } from '../email/resend/resend.email.provider';
import { revalidatePath } from 'next/cache';
import type { OrderStatus } from '../repositories/interfaces/types';

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
  trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    const updated = await orderService.updateStatus(orderId, status, trackingInfo);

    // If marked as SHIPPED with tracking info, attempt to dispatch shipping update email
    if (status === 'SHIPPED' && trackingInfo?.shippingCarrier && trackingInfo?.trackingNumber) {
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
        console.error('[Admin] Shipping email dispatch error (non-blocking):', emailErr);
      }
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin');
    revalidatePath('/account/orders');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to update order status');
    return { success: false, error: message };
  }
}

export async function refundOrderAction(
  orderId: string,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const admin = await requireAdminUser();

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);
    const payment = await prismaAdmin.payment.findUnique({ where: { orderId } });
    const paymentProvider = payment?.provider === 'simulated'
      ? new SimulatedPaymentProvider()
      : new StripePaymentProvider();

    const refunded = await orderService.refundAndCancelOrder(
      orderId,
      { userId: admin.userId, role: 'ADMIN' },
      paymentProvider,
    );

    // Attempt to dispatch refund notification email (non-blocking)
    try {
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
      console.error('[Admin] Refund email dispatch error (non-blocking):', emailErr);
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin');
    revalidatePath('/account/orders');

    return { success: true, data: refunded };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to process refund');
    return { success: false, error: message };
  }
}
