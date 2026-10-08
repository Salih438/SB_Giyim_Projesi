/**
 * Generic Payment Provider Abstraction — SB_Giyim_Projesi
 *
 * Enforces Dependency Inversion (SOLID Core).
 * Domain services interact exclusively with IPaymentProvider, never with concrete Stripe SDK.
 */

export interface InitiatePaymentParams {
  orderId: string;
  amount: number; // in kuruş (e.g. 24900 = 249.00 TL)
  currency?: string; // e.g. 'try'
  customerEmail?: string;
  customerName?: string;
  items?: Array<{
    name: string;
    unitPrice: number; // in kuruş
    quantity: number;
  }>;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export type PaymentInitiationStatus = 'requires_payment_method' | 'requires_action' | 'pending' | 'succeeded';

export interface PaymentInitiationResult {
  paymentId: string;
  clientSecret?: string;
  checkoutUrl?: string;
  status: PaymentInitiationStatus;
}

export type WebhookEventType =
  | 'payment_intent.succeeded'
  | 'payment_intent.payment_failed'
  | 'checkout.session.completed'
  | 'checkout.session.expired'
  | string;

export interface WebhookEvent<T = unknown> {
  id: string;
  type: WebhookEventType;
  orderId?: string;
  paymentIntentId?: string;
  amount?: number;
  currency?: string;
  data: T;
}

export interface RefundResult {
  refundId: string;
  status: 'succeeded' | 'pending' | 'failed';
  amount: number;
}

export interface IPaymentProvider {
  readonly name: string;
  initiatePayment(params: InitiatePaymentParams): Promise<PaymentInitiationResult>;
  verifyWebhookSignature(payload: string | Buffer, signature: string): Promise<WebhookEvent>;
  refundPayment(paymentId: string, amount?: number): Promise<RefundResult>;
}
