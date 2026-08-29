import Stripe from 'stripe';
import type {
  IPaymentProvider,
  InitiatePaymentParams,
  PaymentInitiationResult,
  RefundResult,
  WebhookEvent,
} from '../interfaces/payment.provider.interface';

export class StripePaymentProvider implements IPaymentProvider {
  public readonly name = 'stripe';
  private stripe: Stripe | null = null;
  private webhookSecret: string;

  constructor(apiKey?: string, webhookSecret?: string) {
    const key = apiKey || process.env['STRIPE_SECRET_KEY'];
    this.webhookSecret = webhookSecret || process.env['STRIPE_WEBHOOK_SECRET'] || '';

    if (key) {
      this.stripe = new Stripe(key, {
        apiVersion: '2025-02-24.acacia' as Stripe.LatestApiVersion,
        typescript: true,
      });
    }
  }

  async initiatePayment(params: InitiatePaymentParams): Promise<PaymentInitiationResult> {
    if (!this.stripe) {
      if (process.env['NODE_ENV'] === 'production') {
        throw new Error('STRIPE_SECRET_KEY is not configured in production environment.');
      }

      // Mock / Offline mode explicitly restricted to non-production environments
      const mockSessionId = `cs_test_mock_${Date.now()}_${params.orderId}`;
      return {
        paymentId: mockSessionId,
        checkoutUrl: `${params.successUrl}&mock_payment=true&session_id=${mockSessionId}`,
        status: 'pending',
      };
    }

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      params.items && params.items.length > 0
        ? params.items.map((item) => ({
            price_data: {
              currency: params.currency || 'try',
              product_data: {
                name: item.name,
              },
              unit_amount: item.unitPrice, // in kuruş
            },
            quantity: item.quantity,
          }))
        : [
            {
              price_data: {
                currency: params.currency || 'try',
                product_data: {
                  name: `Sipariş #${params.orderId.slice(0, 8)}`,
                },
                unit_amount: params.amount,
              },
              quantity: 1,
            },
          ];

    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      customer_email: params.customerEmail,
      client_reference_id: params.orderId,
      metadata: {
        orderId: params.orderId,
        ...(params.metadata ?? {}),
      },
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
    });

    return {
      paymentId: session.id,
      checkoutUrl: session.url ?? undefined,
      status: 'pending',
    };
  }

  async verifyWebhookSignature(payload: string | Buffer, signature: string): Promise<WebhookEvent> {
    if (!this.stripe) {
      if (process.env['NODE_ENV'] === 'production') {
        throw new Error('STRIPE_WEBHOOK_SECRET is required in production environment.');
      }

      // Parse payload directly in offline mock mode (non-production only)
      const rawString = typeof payload === 'string' ? payload : payload.toString('utf-8');
      const parsed = JSON.parse(rawString);
      return {
        id: parsed.id || `evt_mock_${Date.now()}`,
        type: parsed.type || 'checkout.session.completed',
        orderId: parsed.data?.object?.metadata?.orderId || parsed.data?.object?.client_reference_id,
        paymentIntentId: parsed.data?.object?.payment_intent,
        amount: parsed.data?.object?.amount_total,
        data: parsed.data?.object,
      };
    }

    if (!this.webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }

    const event = this.stripe.webhooks.constructEvent(payload, signature, this.webhookSecret);
    const eventObject = (event.data.object as unknown) as {
      metadata?: { orderId?: string };
      client_reference_id?: string;
      payment_intent?: string;
      amount_total?: number;
    };

    const orderId = eventObject.metadata?.orderId || eventObject.client_reference_id;

    return {
      id: event.id,
      type: event.type,
      orderId: orderId ?? undefined,
      paymentIntentId: typeof eventObject.payment_intent === 'string' ? eventObject.payment_intent : undefined,
      amount: eventObject.amount_total ?? undefined,
      data: event.data.object,
    };
  }

  async refundPayment(paymentId: string, amount?: number): Promise<RefundResult> {
    if (!this.stripe) {
      if (process.env['NODE_ENV'] === 'production') {
        throw new Error('STRIPE_SECRET_KEY is required for refunds in production environment.');
      }

      return {
        refundId: `re_mock_${Date.now()}`,
        status: 'succeeded',
        amount: amount ?? 0,
      };
    }

    // Use deterministic Stripe Idempotency Key to prevent double-refunding across retries
    const idempotencyKey = `refund_${paymentId}_${amount ?? 'full'}`;

    const refund = await this.stripe.refunds.create(
      {
        payment_intent: paymentId,
        ...(amount !== undefined && { amount }),
      },
      {
        idempotencyKey,
      },
    );

    return {
      refundId: refund.id,
      status: refund.status === 'succeeded' ? 'succeeded' : 'pending',
      amount: refund.amount ?? amount ?? 0,
    };
  }
}
