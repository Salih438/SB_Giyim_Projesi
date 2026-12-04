import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/checkout/simulate/callback/route';

const { getUser, applyOutcome } = vi.hoisted(() => ({ getUser: vi.fn(), applyOutcome: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { getUser } })),
}));
vi.mock('@/lib/services/payment/demo-checkout.server', () => ({
  createDemoCheckoutService: () => ({ applyOutcome }),
}));

const ownerId = 'a0000000-0000-4000-8000-000000000001';
const orderId = 'order_1';
const paymentId = 'sim_test';
const requestFor = (body: unknown): Request => new Request('http://localhost/api/checkout/simulate/callback', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});

describe('simulated payment callback authorization and consistency', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('PAYMENT_MODE', 'demo');
    getUser.mockResolvedValue({ data: { user: { id: ownerId } }, error: null });
  });

  afterEach(() => vi.unstubAllEnvs());

  it('requires an authenticated Supabase session', async () => {
    getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const response = await POST(requestFor({ orderId, paymentId, outcome: 'success' }));
    expect(response.status).toBe(401);
    expect(applyOutcome).not.toHaveBeenCalled();
  });

  it('uses only the signed-in caller and hides orders that the service cannot find for that caller', async () => {
    applyOutcome.mockResolvedValueOnce(null);
    const response = await POST(requestFor({ orderId, paymentId, outcome: 'success' }));
    expect(response.status).toBe(404);
    expect(applyOutcome).toHaveBeenCalledExactlyOnceWith({ orderId, paymentId, outcome: 'success', userId: ownerId });
  });

  it('returns the actual saved success produced by the transaction', async () => {
    const saved = { orderId, orderStatus: 'PROCESSING', paymentStatus: 'SUCCEEDED', scenario: 'SUCCESS', failureReason: null };
    applyOutcome.mockResolvedValueOnce(saved);
    const response = await POST(requestFor({ orderId, paymentId, outcome: 'success' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(saved);
    expect(applyOutcome).toHaveBeenCalledExactlyOnceWith({ orderId, paymentId, outcome: 'success', userId: ownerId });
  });

  it('returns an already persisted decline when a conflicting success is submitted later', async () => {
    const saved = {
      orderId, orderStatus: 'CANCELLED', paymentStatus: 'FAILED',
      scenario: 'INSUFFICIENT_FUNDS', failureReason: 'INSUFFICIENT_FUNDS',
    };
    applyOutcome.mockResolvedValueOnce(saved);
    const response = await POST(requestFor({ orderId, outcome: 'success' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(saved);
  });

  it('rejects client-supplied amount, card data, or identity before calling the service', async () => {
    const response = await POST(requestFor({ orderId, outcome: 'success', amount: 0, cardNumber: 'synthetic', userId: ownerId }));
    expect(response.status).toBe(400);
    expect(applyOutcome).not.toHaveBeenCalled();
  });
});
