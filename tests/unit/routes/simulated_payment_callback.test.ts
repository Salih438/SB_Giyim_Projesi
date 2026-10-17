import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockPaymentFindUnique = vi.fn();
const mockOrderUpdateMany = vi.fn();
const mockPaymentUpdateMany = vi.fn();
const mockInventoryUpdate = vi.fn();
const mockCouponUsageDeleteMany = vi.fn();
const mockCouponUpdateMany = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { getUser: mockGetUser } })),
}));

vi.mock('@/lib/db', () => ({
  prismaAdmin: {
    $transaction: vi.fn(async (work: (tx: object) => Promise<unknown>) => work({
      payment: { findUnique: mockPaymentFindUnique, updateMany: mockPaymentUpdateMany },
      order: { updateMany: mockOrderUpdateMany },
      inventory: { update: mockInventoryUpdate },
      couponUsage: { deleteMany: mockCouponUsageDeleteMany },
      coupon: { updateMany: mockCouponUpdateMany },
    })),
  },
}));

import { POST } from '@/app/api/checkout/simulate/callback/route';

const ownerId = 'a0000000-0000-0000-0000-000000000001';
const requestFor = (body: unknown): Request => new Request('http://localhost/api/checkout/simulate/callback', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});

describe('simulated payment callback authorization and consistency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: ownerId } }, error: null });
    mockOrderUpdateMany.mockResolvedValue({ count: 1 });
    mockPaymentUpdateMany.mockResolvedValue({ count: 1 });
    mockInventoryUpdate.mockResolvedValue({});
    mockCouponUsageDeleteMany.mockResolvedValue({ count: 0 });
    mockCouponUpdateMany.mockResolvedValue({ count: 1 });
  });

  it('requires an authenticated Supabase session', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const response = await POST(requestFor({ orderId: 'order_1', paymentId: 'sim_test', outcome: 'success' }));
    expect(response.status).toBe(401);
    expect(mockPaymentFindUnique).not.toHaveBeenCalled();
  });

  it('does not let another customer settle an order', async () => {
    mockPaymentFindUnique.mockResolvedValueOnce({ order: { userId: 'b0000000-0000-0000-0000-000000000002' } });
    const response = await POST(requestFor({ orderId: 'order_1', paymentId: 'sim_test', outcome: 'success' }));
    expect(response.status).toBe(404);
    expect(mockOrderUpdateMany).not.toHaveBeenCalled();
  });

  it('uses a conditional order transition before marking payment successful', async () => {
    mockPaymentFindUnique.mockResolvedValueOnce({
      id: 'payment_1', provider: 'simulated', paymentIntentId: 'sim_test', status: 'PENDING',
      order: { id: 'order_1', userId: ownerId, status: 'PENDING', items: [], couponId: null },
    });
    const response = await POST(requestFor({ orderId: 'order_1', paymentId: 'sim_test', outcome: 'success' }));
    expect(response.status).toBe(200);
    expect(mockOrderUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'order_1', userId: ownerId, status: 'PENDING' } }));
    expect(mockPaymentUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'SUCCEEDED' } }));
  });

  it('only releases coupon usage when this order had a usage reservation', async () => {
    mockPaymentFindUnique.mockResolvedValueOnce({
      id: 'payment_1', provider: 'simulated', paymentIntentId: 'sim_test', status: 'PENDING',
      order: { id: 'order_1', userId: ownerId, status: 'PENDING', items: [], couponId: 'coupon_1' },
    });
    await POST(requestFor({ orderId: 'order_1', paymentId: 'sim_test', outcome: 'insufficient_funds' }));
    expect(mockCouponUsageDeleteMany).toHaveBeenCalledWith(expect.objectContaining({ where: { couponId: 'coupon_1', userId: ownerId, orderId: 'order_1' } }));
    expect(mockCouponUpdateMany).not.toHaveBeenCalled();
  });
});
