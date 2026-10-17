import type { PaymentProvider } from './PaymentProvider.interface';

/** Provides deterministic local payment outcomes without moving money. */
export class SimulatedPaymentProvider implements PaymentProvider {
  async createPaymentIntent(orderId: string, amount: number): Promise<{ paymentId: string; clientSecret: string }> {
    if (!Number.isSafeInteger(amount) || amount < 0) throw new Error('Invalid payment amount');
    const paymentId = `sim_${crypto.randomUUID()}`;
    return { paymentId, clientSecret: `${paymentId}_secret_${orderId}` };
  }
  async confirmPayment(paymentId: string, outcome: 'success' | 'insufficient_funds' | 'three_ds_failed'): Promise<{ succeeded: boolean }> {
    if (!paymentId.startsWith('sim_')) throw new Error('Unknown simulated payment');
    return { succeeded: outcome === 'success' };
  }
  async refund(paymentId: string, amount: number): Promise<{ refundId: string }> {
    if (!paymentId.startsWith('sim_') || amount < 0) throw new Error('Invalid simulated refund');
    return { refundId: `sim_refund_${crypto.randomUUID()}` };
  }
}
