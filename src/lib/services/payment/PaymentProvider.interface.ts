/** Gateway-neutral simulated payment operations. */
export interface PaymentProvider {
  createPaymentIntent(orderId: string, amount: number): Promise<{ paymentId: string; clientSecret: string }>;
  confirmPayment(paymentId: string, outcome: 'success' | 'insufficient_funds' | 'three_ds_failed'): Promise<{ succeeded: boolean }>;
  refund(paymentId: string, amount: number): Promise<{ refundId: string }>;
}
