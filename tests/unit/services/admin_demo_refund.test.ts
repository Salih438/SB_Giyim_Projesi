import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { refundOrderAction, updateOrderStatusAction } from '@/lib/actions/admin.order.actions';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';
import { InvalidOrderStatusTransitionError, OrderNotFoundError } from '@/lib/errors';

const { getById, updateStatus, refundAndCancelOrder, cancelPending, refund } = vi.hoisted(() => ({
  getById: vi.fn(), updateStatus: vi.fn(), refundAndCancelOrder: vi.fn(), cancelPending: vi.fn(), refund: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ prismaAdmin: {} }));
vi.mock('@/lib/auth/admin-guard', () => ({
  requireAdminUser: async () => ({ userId: 'admin-fixture', profile: { role: 'ADMIN' } }),
}));
vi.mock('@/lib/services/order.service', () => ({
  OrderService: class {
    getById = getById;
    updateStatus = updateStatus;
    refundAndCancelOrder = refundAndCancelOrder;
  },
}));
vi.mock('@/lib/services/payment/demo-checkout.server', () => ({
  createDemoCheckoutService: () => ({ cancelPending, refund }),
}));
vi.mock('@/lib/payments/stripe/stripe.payment.provider', () => ({ StripePaymentProvider: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const orderId = 'order-demo';

describe('admin demo order operations', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('PAYMENT_MODE', 'demo');
  });

  afterEach(() => vi.unstubAllEnvs());

  it('uses the local refund handler for a paid demo order', async () => {
    getById.mockResolvedValueOnce({ status: 'PROCESSING', payment: { provider: 'simulated' } });
    refund.mockResolvedValueOnce({ id: orderId, status: 'REFUNDED' });
    expect(await refundOrderAction(orderId)).toMatchObject({ success: true });
    expect(refund).toHaveBeenCalledExactlyOnceWith(orderId, 'ADMIN');
    expect(StripePaymentProvider).not.toHaveBeenCalled();
    expect(refundAndCancelOrder).not.toHaveBeenCalled();
  });

  it('keeps a Stripe order outside the refund gateway in demo mode', async () => {
    getById.mockResolvedValueOnce({ status: 'PROCESSING', payment: { provider: 'stripe' } });
    refund.mockRejectedValueOnce(new OrderNotFoundError(orderId));
    expect(await refundOrderAction(orderId)).toMatchObject({ success: false });
    expect(StripePaymentProvider).not.toHaveBeenCalled();
    expect(refundAndCancelOrder).not.toHaveBeenCalled();
  });

  it('routes a cancellation through the unpaid transition and never falls back to a refund', async () => {
    getById.mockResolvedValueOnce({ status: 'PENDING', payment: { provider: 'simulated' } });
    cancelPending.mockRejectedValueOnce(new InvalidOrderStatusTransitionError('PROCESSING', 'CANCELLED'));
    expect(await updateOrderStatusAction(orderId, 'CANCELLED')).toMatchObject({ success: false });
    expect(cancelPending).toHaveBeenCalledExactlyOnceWith(orderId, 'ADMIN');
    expect(refund).not.toHaveBeenCalled();
    expect(updateStatus).not.toHaveBeenCalled();
    expect(StripePaymentProvider).not.toHaveBeenCalled();
  });
});
