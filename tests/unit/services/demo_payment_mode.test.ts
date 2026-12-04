import { afterEach, describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';

vi.mock('stripe', () => ({ default: vi.fn() }));

describe('demo payment isolation', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([undefined, 'demo'])('blocks Stripe operations before constructing an SDK client in mode %s', async (mode) => {
    vi.stubEnv('PAYMENT_MODE', mode);
    const provider = new StripePaymentProvider('fixture-api-key', 'fixture-signing-key');

    await expect(provider.initiatePayment({
      orderId: 'fixture-order', amount: 1, successUrl: 'http://localhost/success', cancelUrl: 'http://localhost/cancel',
    })).rejects.toThrow('Stripe is disabled in demo mode');
    await expect(provider.verifyWebhookSignature('{}', 'fixture-signature')).rejects.toThrow('Stripe is disabled in demo mode');
    await expect(provider.refundPayment('fixture-payment', 1)).rejects.toThrow('Stripe is disabled in demo mode');
    expect(Stripe).not.toHaveBeenCalled();
  });
});
