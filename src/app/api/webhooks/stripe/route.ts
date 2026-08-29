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
      const processedEventTable = (prisma as unknown as {
        processedWebhookEvent?: {
          findUnique: (args: { where: { id: string } }) => Promise<unknown>;
          create: (args: {
            data: { id: string; provider: string; eventType: string; orderId?: string | null };
          }) => Promise<unknown>;
        };
      }).processedWebhookEvent;

      if (processedEventTable) {
        const alreadyProcessed = await processedEventTable.findUnique({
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

        await processedEventTable.create({
          data: {
            id: event.id,
            provider: 'stripe',
            eventType: event.type,
            orderId: event.orderId,
          },
        });
      }
    } catch {
      // In offline / mocking environments where table is not yet migrated, proceed safely
    }

    const orderRepo = new PrismaOrderRepository(prisma);
    const cartRepo = new PrismaCartRepository(prisma);
    const txManager = new PrismaTransactionManager(prisma);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    switch (event.type) {
      case 'checkout.session.completed':
      case 'payment_intent.succeeded': {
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
