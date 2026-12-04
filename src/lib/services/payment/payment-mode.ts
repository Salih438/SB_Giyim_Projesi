/** Defaults to simulated payments and only enables Stripe with explicit server configuration. */
export function isDemoPaymentMode(): boolean {
  return process.env.PAYMENT_MODE !== 'stripe';
}
