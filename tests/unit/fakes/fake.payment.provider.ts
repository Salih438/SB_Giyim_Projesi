import type {
  IPaymentProvider,
  InitiatePaymentParams,
  PaymentInitiationResult,
  RefundResult,
  WebhookEvent,
} from '@/lib/payments/interfaces/payment.provider.interface';

export class FakePaymentProvider implements IPaymentProvider {
  public readonly name = 'fake_stripe';
  public shouldFailInitiation = false;
  public shouldFailSignature = false;
  public initiatedPayments: InitiatePaymentParams[] = [];
  public refunds: Array<{ paymentId: string; amount?: number }> = [];

  async initiatePayment(params: InitiatePaymentParams): Promise<PaymentInitiationResult> {
    if (this.shouldFailInitiation) {
      throw new Error('Payment gateway rejected transaction');
    }

    this.initiatedPayments.push(params);
    const paymentId = `cs_fake_${Date.now()}_${params.orderId}`;

    return {
      paymentId,
      checkoutUrl: `${params.successUrl}&payment_id=${paymentId}`,
      status: 'pending',
    };
  }

  async verifyWebhookSignature(payload: string | Buffer, signature: string): Promise<WebhookEvent> {
    if (this.shouldFailSignature || signature !== 'valid_test_signature') {
      throw new Error('Invalid webhook signature');
    }

    const raw = typeof payload === 'string' ? payload : payload.toString('utf-8');
    const parsed = JSON.parse(raw);

    return {
      id: parsed.id || 'evt_test_123',
      type: parsed.type || 'checkout.session.completed',
      orderId: parsed.orderId || parsed.data?.object?.metadata?.orderId,
      paymentIntentId: parsed.paymentIntentId || 'pi_test_123',
      amount: parsed.amount || 50000,
      data: parsed.data || {},
    };
  }

  async refundPayment(paymentId: string, amount?: number): Promise<RefundResult> {
    this.refunds.push({ paymentId, amount });
    return {
      refundId: `re_fake_${Date.now()}`,
      status: 'succeeded',
      amount: amount ?? 0,
    };
  }
}
