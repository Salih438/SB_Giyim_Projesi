import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';
import { ResendEmailProvider } from '@/lib/email/resend/resend.email.provider';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature') || '';

    const paymentProvider = new StripePaymentProvider();
    let event;

    try {
      event = await paymentProvider.verifyWebhookSignature(rawBody, signature);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid signature';
      return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
    }

    const orderId = event.orderId;

    if (!orderId) {
      return NextResponse.json({ received: true, message: 'No orderId in event' });
    }

    // Webhook Idempotency Check (Persistent Database-Backed Record)
    // Ensures that duplicate Stripe webhook deliveries NEVER repeat state mutations or inventory rollbacks.
    try {
      const alreadyProcessed = await prisma.processedWebhookEvent.findUnique({
        where: { id: event.id },
      });

      if (alreadyProcessed) {
        return NextResponse.json({
          received: true,
          idempotent: true,
          eventId: event.id,
          message: 'Event already processed',
        });
      }

      await prisma.processedWebhookEvent.create({
        data: {
          id: event.id,
          provider: 'stripe',
          eventType: event.type,
          orderId: event.orderId,
        },
      });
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
      console.warn('[Webhook] Idempotency record error (non-fatal):', dbErr);
    }

    const orderRepo = new PrismaOrderRepository(prisma);
    const cartRepo = new PrismaCartRepository(prisma);
    const txManager = new PrismaTransactionManager(prisma);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    // Guard: Check order state before processing
    const existingOrder = await orderRepo.getById(orderId);
    if (!existingOrder) {
      return NextResponse.json({ received: true, message: `Order ${orderId} not found` });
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
          console.error('[Webhook] Email dispatch failed (non-blocking):', emailErr);
        }
        break;
      }

      case 'checkout.session.expired':
      case 'payment_intent.payment_failed': {
        // Idempotent order cancellation and inventory rollback
        await orderService.handlePaymentFailure(orderId);
        break;
      }

      default:
        // Ignore unhandled event types
        break;
    }

    return NextResponse.json({ received: true, orderId });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Webhook handler error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
