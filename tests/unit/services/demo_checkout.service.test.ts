import { describe, expect, it, vi } from 'vitest';
import { DemoCheckoutService } from '@/lib/services/payment/demo-checkout.service';
import { SimulatedPaymentProvider } from '@/lib/services/payment/SimulatedPaymentProvider';
import type { IDemoCheckoutRepository, IDemoCheckoutTransactionManager } from '@/lib/repositories/interfaces/demo-checkout.repository.interface';
import type { OrderEntity, PaymentEntity } from '@/lib/repositories/interfaces/types';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';

const now = new Date('2026-12-04T12:00:00Z');
const userId = 'a0000000-0000-4000-8000-000000000001';
const orderId = 'order_1';
const payment: PaymentEntity = {
  id: 'payment_1', orderId, provider: 'simulated', paymentIntentId: 'sim_fixture',
  status: 'PENDING', amount: 5000, currency: 'TRY', refundId: null, refundedAmount: 0,
  createdAt: now, updatedAt: now, expiresAt: new Date('2026-12-04T12:30:00Z'),
};

function fixture(overrides: Partial<OrderEntity> = {}) {
  const products = new FakeProductRepository();
  const variants = new FakeVariantRepository();
  const orders = new FakeOrderRepository();
  const manager = new FakeTransactionManager(orders, new FakeInventoryRepository(), new FakeCartRepository(), products, variants);
  orders.orders.push({
    id: orderId, userId, status: 'PENDING', totalAmount: payment.amount, discountAmount: 0,
    createdAt: now, updatedAt: now, payment, ...overrides,
  });

  const demoCheckout = {
    lockCart: vi.fn().mockResolvedValue(true),
    lockOrder: vi.fn().mockResolvedValue(true),
    findAttempt: vi.fn().mockResolvedValue(null),
    findPending: vi.fn().mockResolvedValue(null),
    createPayment: vi.fn(),
    updatePayment: vi.fn((_id: string, update: Partial<PaymentEntity>) => Promise.resolve({ ...payment, ...update })),
    consumeCartItems: vi.fn(),
    findExpired: vi.fn().mockResolvedValue([]),
  } satisfies IDemoCheckoutRepository;
  const transactions: IDemoCheckoutTransactionManager = {
    runDemo: (work) => manager.run((context) => work({ ...context, demoCheckout })),
  };
  const service = new DemoCheckoutService(transactions, new SimulatedPaymentProvider(), () => now);
  return { service, demoCheckout, orders, coupons: manager.coupons };
}

describe('demo checkout state transitions', () => {
  it('checks ownership and claims the pending order before writing a successful payment', async () => {
    const { service, orders, demoCheckout } = fixture();
    const transition = vi.spyOn(orders, 'transitionStatus');
    const result = await service.applyOutcome({ orderId, userId, outcome: 'success' });

    expect(demoCheckout.lockOrder).toHaveBeenCalledExactlyOnceWith(orderId, userId);
    expect(transition).toHaveBeenCalledExactlyOnceWith(orderId, 'PENDING', 'PROCESSING');
    expect(demoCheckout.updatePayment).toHaveBeenCalledExactlyOnceWith(payment.id, { status: 'SUCCEEDED', demoScenario: 'SUCCESS' });
    expect(transition.mock.invocationCallOrder[0]).toBeLessThan(demoCheckout.updatePayment.mock.invocationCallOrder[0]!);
    expect(result).toMatchObject({ orderStatus: 'PROCESSING', paymentStatus: 'SUCCEEDED' });
  });

  it('leaves payment untouched if the conditional transition cannot claim the order', async () => {
    const { service, orders, demoCheckout } = fixture();
    vi.spyOn(orders, 'transitionStatus').mockResolvedValueOnce(null);
    const result = await service.applyOutcome({ orderId, userId, outcome: 'success' });

    expect(demoCheckout.updatePayment).not.toHaveBeenCalled();
    expect(result).toMatchObject({ orderStatus: 'PENDING', paymentStatus: 'PENDING' });
  });

  it('does not settle an order belonging to another customer even if returned by the repository', async () => {
    const { service, orders, demoCheckout } = fixture({ userId: 'b0000000-0000-4000-8000-000000000002' });
    const transition = vi.spyOn(orders, 'transitionStatus');
    expect(await service.applyOutcome({ orderId, userId, outcome: 'success' })).toBeNull();
    expect(transition).not.toHaveBeenCalled();
    expect(demoCheckout.updatePayment).not.toHaveBeenCalled();
  });

  it('releases only the coupon redemption owned by the cancelled order', async () => {
    const { service, coupons } = fixture({ couponId: 'coupon_1' });
    await coupons.recordUsage('coupon_1', userId, 'another_order');
    const deleteUsage = vi.spyOn(coupons, 'deleteUsage');
    const decrement = vi.spyOn(coupons, 'decrementUsage');
    const result = await service.applyOutcome({ orderId, userId, outcome: 'insufficient_funds' });

    expect(deleteUsage).toHaveBeenCalledExactlyOnceWith('coupon_1', userId, orderId);
    expect(decrement).not.toHaveBeenCalled();
    expect(await coupons.hasUserUsed('coupon_1', userId)).toBe(true);
    expect(result).toMatchObject({ orderStatus: 'CANCELLED', paymentStatus: 'FAILED' });
  });

  it('does not expire an already successful payment even if its order is still pending', async () => {
    const { service, demoCheckout } = fixture({
      payment: { ...payment, status: 'SUCCEEDED', expiresAt: new Date('2026-12-04T11:00:00Z') },
    });
    expect(await service.expire(orderId)).toBe(false);
    expect(demoCheckout.updatePayment).not.toHaveBeenCalled();
  });
});
