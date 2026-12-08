import { NextRequest, NextResponse } from 'next/server';
import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { ResendEmailProvider } from '@/lib/email/resend/resend.email.provider';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (isDemoPaymentMode()) return NextResponse.json({ error: 'Stripe is disabled in demo mode.' }, { status: 404 });
  let claimedEventId: string | undefined;
  try {
    const contentLength = Number(req.headers.get('content-length') ?? 0);
    if (contentLength > 1_000_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    const rawBody = await req.text();
    if (rawBody.length > 1_000_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    const signature = req.headers.get('stripe-signature') || '';

    const paymentProvider = new StripePaymentProvider();
    let event;

    try {
      event = await paymentProvider.verifyWebhookSignature(rawBody, signature);
    } catch (err: unknown) {
      console.warn('[Webhook] Signature verification rejected', err instanceof Error ? err.name : 'Unknown error');
      return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
    }

    const orderId = event.orderId;

    if (!orderId) {
      return NextResponse.json({ received: true, message: 'No orderId in event' });
    }

    // Webhook Idempotency Check (Persistent Database-Backed Record)
    // Ensures that duplicate Stripe webhook deliveries NEVER repeat state mutations or inventory rollbacks.
    const alreadyProcessed = await prismaAdmin.processedWebhookEvent.findUnique({ where: { id: event.id } });

    if (alreadyProcessed) {
      return NextResponse.json({ received: true, idempotent: true, eventId: event.id, message: 'Event already processed' });
    }

    try {
      await prismaAdmin.processedWebhookEvent.create({
        data: {
          id: event.id,
          provider: 'stripe',
          eventType: event.type,
          orderId: event.orderId,
        },
      });
      claimedEventId = event.id;
    } catch (dbErr: unknown) {
      // If unique constraint violation (P2002), another concurrent webhook execution already recorded it
      if (typeof dbErr === 'object' && dbErr !== null && 'code' in dbErr && (dbErr as { code: string }).code === 'P2002') {
        return NextResponse.json({
          received: true,
          idempotent: true,
          eventId: event.id,
          message: 'Event already processed by concurrent request',
        });
      }
      throw dbErr;
    }

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    // Guard: Check order state before processing
    const existingOrder = await orderRepo.getById(orderId);
    if (!existingOrder) {
      return NextResponse.json({ received: true, message: `Order ${orderId} not found` });
    }
    if (existingOrder.payment && existingOrder.payment.provider !== 'stripe') {
      return NextResponse.json({ received: true, message: 'Order uses a different payment provider' });
    }

    switch (event.type) {
      case 'checkout.session.completed':
      case 'payment_intent.succeeded': {
        // If order was already cancelled or refunded (e.g. late webhook delivery), do not transition to PROCESSING
        if (existingOrder.status === 'CANCELLED' || existingOrder.status === 'REFUNDED') {
          console.warn(`[Webhook] Received payment success for already ${existingOrder.status} order: ${orderId}. Requires manual review.`);
          return NextResponse.json({
            received: true,
            warning: `Order ${orderId} is ${existingOrder.status}; payment success logged but state preserved`,
          });
        }

        // Authoritative Stripe Amount Verification: Must be present AND match order total
        if (event.amount === undefined || event.amount === null || event.amount !== existingOrder.totalAmount) {
          console.error(`[Webhook] Amount verification failed for order ${orderId}: expected ${existingOrder.totalAmount}, got ${event.amount}`);
          return NextResponse.json({
            received: true,
            warning: `Amount verification failed for order ${orderId}: expected ${existingOrder.totalAmount}, got ${event.amount}. Order not marked PAID.`,
          });
        }

        // Authoritative Stripe Currency Verification: Must be present AND match TRY
        if (!event.currency || event.currency.toLowerCase() !== 'try') {
          console.error(`[Webhook] Currency verification failed for order ${orderId}: expected try, got ${event.currency}`);
          return NextResponse.json({
            received: true,
            warning: `Currency verification failed for order ${orderId}: expected try, got ${event.currency}. Order not marked PAID.`,
          });
        }

        // Idempotent order transition to PROCESSING
        const order = await orderService.handlePaymentSuccess(orderId);

        // Asynchronously dispatch transactional confirmation email
        try {
          const customerEmail = (event.data as { customer_details?: { email?: string }; customer_email?: string })?.customer_details?.email
            || (event.data as { customer_email?: string })?.customer_email;

          if (customerEmail) {
            const emailProvider = new ResendEmailProvider();
            await emailProvider.sendOrderConfirmation({
              to: customerEmail,
              order,
              customerName: (event.data as { customer_details?: { name?: string } })?.customer_details?.name,
            });
          }
        } catch (emailErr) {
          console.error('[Webhook] Email dispatch failed', emailErr instanceof Error ? emailErr.name : 'Unknown error');
        }
        break;
      }

      case 'checkout.session.expired':
      case 'payment_intent.payment_failed': {
        // Idempotent order cancellation and inventory rollback
        const cancelledOrder = await orderService.handlePaymentFailure(orderId);

        // Asynchronously dispatch cancellation email only after successful transition
        if (cancelledOrder.status === 'CANCELLED') {
          try {
            const customerEmail =
              (event.data as { customer_details?: { email?: string }; customer_email?: string })?.customer_details?.email ||
              (event.data as { customer_email?: string })?.customer_email;

            if (customerEmail) {
              const emailProvider = new ResendEmailProvider();
              await emailProvider.sendOrderCancellation({
                to: customerEmail,
                order: cancelledOrder,
                customerName: (event.data as { customer_details?: { name?: string } })?.customer_details?.name ?? cancelledOrder.shippingAddressSnapshot?.fullName,
                reason: event.type === 'checkout.session.expired' ? 'Ödeme oturum süresi doldu' : 'Ödeme işlemi başarısız oldu',
              });
            }
          } catch (emailErr) {
            console.error('[Webhook] Cancellation email dispatch failed', emailErr instanceof Error ? emailErr.name : 'Unknown error');
          }
        }
        break;
      }

      default:
        // Ignore unhandled event types
        break;
    }

    return NextResponse.json({ received: true, orderId });
  } catch (error: unknown) {
    if (claimedEventId) {
      try {
        await prismaAdmin.processedWebhookEvent.delete({ where: { id: claimedEventId } });
      } catch (cleanupError: unknown) {
        console.error('[Webhook] Failed to release event claim', cleanupError instanceof Error ? cleanupError.name : 'Unknown error');
      }
    }
    console.error('[Webhook] Processing failed', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
