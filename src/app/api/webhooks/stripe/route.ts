import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';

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

    const orderRepo = new PrismaOrderRepository(prisma);
    const cartRepo = new PrismaCartRepository(prisma);
    const txManager = new PrismaTransactionManager(prisma);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    const orderId = event.orderId;

    if (!orderId) {
      return NextResponse.json({ received: true, message: 'No orderId in event' });
    }

    switch (event.type) {
      case 'checkout.session.completed':
      case 'payment_intent.succeeded': {
        // Idempotent order transition to PROCESSING
        await orderService.handlePaymentSuccess(orderId);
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
