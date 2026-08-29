import { OrderService } from '../src/lib/services/order.service';
import { FakeOrderRepository } from '../tests/unit/fakes/fake.order.repository';
import { FakeCartRepository } from '../tests/unit/fakes/fake.cart.repository';
import { FakeTransactionManager } from '../tests/unit/fakes/fake.transaction.manager';
import { FakeInventoryRepository } from '../tests/unit/fakes/fake.inventory.repository';
import { FakeVariantRepository } from '../tests/unit/fakes/fake.variant.repository';
import { FakeProductRepository } from '../tests/unit/fakes/fake.product.repository';
import { StripePaymentProvider } from '../src/lib/payments/stripe/stripe.payment.provider';
import { checkRateLimit, checkRateLimitAsync } from '../src/lib/security/rate-limiter';
import type { IPaymentProvider, RefundResult } from '../src/lib/payments/interfaces/payment.provider.interface';

// Mock Payment Provider with Call Counters to verify Idempotency
class MockStripeProviderWithTracking implements IPaymentProvider {
  public readonly name = 'stripe-mock-tracker';
  public refundCallCount = 0;
  public refundCalls: Array<{ paymentId: string; amount?: number }> = [];

  async initiatePayment() {
    return {
      paymentId: 'cs_test_mock',
      checkoutUrl: 'https://mock.stripe.com/pay',
      status: 'pending' as const,
    };
  }

  async verifyWebhookSignature() {
    return {
      id: 'evt_test_mock',
      type: 'checkout.session.completed',
      data: {},
    };
  }

  async refundPayment(paymentId: string, amount?: number): Promise<RefundResult> {
    this.refundCallCount++;
    this.refundCalls.push({ paymentId, amount });
    return {
      refundId: `re_tracked_${this.refundCallCount}`,
      status: 'succeeded',
      amount: amount ?? 10000,
    };
  }
}

async function runPhase1SecurityVerification() {
  console.log('========================================================================');
  console.log('🛡️ PHASE 1: PRODUCTION SECURITY & PAYMENT HARDENING REGRESSION SUITE');
  console.log('========================================================================\n');

  let passedAssertions = 0;
  let totalAssertions = 0;

  function assert(condition: boolean, title: string, details?: string) {
    totalAssertions++;
    if (condition) {
      passedAssertions++;
      console.log(`✅ [PASS] ${title}`);
      if (details) console.log(`   ${details}`);
    } else {
      console.error(`❌ [FAIL] ${title}`);
      if (details) console.error(`   ${details}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. INVENTORY ROLLBACK & DUPLICATE MUTATION PREVENTION
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- TEST 1: Duplicate Inventory Rollback Prevention on Cancellation ---');
  {
    const orderRepo = new FakeOrderRepository();
    const cartRepo = new FakeCartRepository();
    const invRepo = new FakeInventoryRepository();
    const prodRepo = new FakeProductRepository();
    const varRepo = new FakeVariantRepository();
    const txManager = new FakeTransactionManager(orderRepo, invRepo, cartRepo, prodRepo, varRepo);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    await invRepo.upsertStock('v1', 10);
    const order = await orderRepo.create({
      userId: 'user_b',
      totalAmount: 5000,
      status: 'PENDING',
      items: [{ variantId: 'v1', quantity: 2, unitPrice: 2500 }],
    });

    // Initial cancellation restores 2 items (10 + 2 = 12)
    await orderService.handlePaymentFailure(order.id);
    const invAfterFirstCancel = (await invRepo.getByVariantId('v1'))?.quantity;
    assert(invAfterFirstCancel === 12, 'First cancellation correctly restored inventory from 10 to 12', `Inventory: ${invAfterFirstCancel}`);

    // Second cancellation on already cancelled order MUST NOT increment inventory again
    await orderService.handlePaymentFailure(order.id);
    const invAfterSecondCancel = (await invRepo.getByVariantId('v1'))?.quantity;
    assert(invAfterSecondCancel === 12, 'Second cancellation was idempotent (inventory stayed at 12, no double-restore)', `Inventory: ${invAfterSecondCancel}`);
  }
  console.log('\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. REFUND ARCHITECTURE & IDEMPOTENCY (Simultaneous & Sequential Retries)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- TEST 2: Stripe Refund Architecture & Double-Refund Prevention ---');
  {
    const orderRepo = new FakeOrderRepository();
    const cartRepo = new FakeCartRepository();
    const invRepo = new FakeInventoryRepository();
    const prodRepo = new FakeProductRepository();
    const varRepo = new FakeVariantRepository();
    const txManager = new FakeTransactionManager(orderRepo, invRepo, cartRepo, prodRepo, varRepo);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);
    const trackingProvider = new MockStripeProviderWithTracking();

    await invRepo.upsertStock('v1', 5);
    const paidOrder = await orderRepo.create({
      userId: 'user_b',
      totalAmount: 15000,
      status: 'PROCESSING',
      items: [{ variantId: 'v1', quantity: 1, unitPrice: 15000 }],
    });

    // 1. Admin triggers refund
    const refundedOrder = await orderService.refundAndCancelOrder(
      paidOrder.id,
      { userId: 'admin_1', role: 'ADMIN' },
      trackingProvider,
    );

    assert(refundedOrder.status === 'CANCELLED', 'Paid order was successfully transitioned to CANCELLED upon refund', `Status: ${refundedOrder.status}`);
    assert(trackingProvider.refundCallCount === 1, 'Payment provider refundPayment was called exactly once', `Refund calls: ${trackingProvider.refundCallCount}`);
    const invAfterRefund = (await invRepo.getByVariantId('v1'))?.quantity;
    assert(invAfterRefund === 6, 'Inventory was safely restored from 5 to 6', `Inventory: ${invAfterRefund}`);

    // 2. Simultaneous / Sequential second refund attempt
    const secondAttempt = await orderService.refundAndCancelOrder(
      paidOrder.id,
      { userId: 'admin_1', role: 'ADMIN' },
      trackingProvider,
    );

    assert(secondAttempt.status === 'CANCELLED', 'Second refund attempt returned safely without error');
    assert(trackingProvider.refundCallCount === 1, 'Double-refund blocked: paymentProvider was NOT called a second time', `Total refund calls: ${trackingProvider.refundCallCount}`);
    const invAfterSecondAttempt = (await invRepo.getByVariantId('v1'))?.quantity;
    assert(invAfterSecondAttempt === 6, 'Inventory was NOT incremented a second time (retained at 6)', `Inventory: ${invAfterSecondAttempt}`);

    // 3. Customer attempting refund must be denied
    let customerUnauthorized = false;
    try {
      await orderService.refundAndCancelOrder(
        paidOrder.id,
        { userId: 'user_b', role: 'CUSTOMER' },
        trackingProvider,
      );
    } catch {
      customerUnauthorized = true;
    }
    assert(customerUnauthorized, 'Customer attempt to execute refund directly was rejected with Unauthorized error');
  }
  console.log('\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. MOCK PAYMENT PRODUCTION GATING
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- TEST 3: Mock Payment Elimination in Production Environment ---');
  {
    const originalEnv = process.env['NODE_ENV'];
    try {
      // Simulate NODE_ENV === 'production'
      (process.env as Record<string, string>)['NODE_ENV'] = 'production';

      const prodProviderWithoutKey = new StripePaymentProvider('');
      let prodInitiateError = false;
      try {
        await prodProviderWithoutKey.initiatePayment({
          orderId: 'ord_prod_test',
          amount: 5000,
          successUrl: 'https://example.com/success',
          cancelUrl: 'https://example.com/cancel',
        });
      } catch (err: unknown) {
        prodInitiateError = true;
        assert(
          err instanceof Error && err.message.includes('STRIPE_SECRET_KEY is not configured in production'),
          'StripePaymentProvider throws fatal error in production when STRIPE_SECRET_KEY is missing (no silent mock bypass)',
          err instanceof Error ? err.message : String(err),
        );
      }
      assert(prodInitiateError, 'Mock payment initiation strictly blocked in production mode');
    } finally {
      (process.env as Record<string, string>)['NODE_ENV'] = originalEnv;
    }
  }
  console.log('\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. DISTRIBUTED RATE LIMITER INTEGRITY & ISOLATION
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- TEST 4: Rate Limiter Bucket Isolation & Window Reset ---');
  {
    const userAKey = `user_a_${Date.now()}`;
    const userBKey = `user_b_${Date.now()}`;

    // Exhaust User A's bucket (limit: 3, window: 1000ms)
    checkRateLimit(userAKey, 3, 1000);
    checkRateLimit(userAKey, 3, 1000);
    const userAThird = checkRateLimit(userAKey, 3, 1000);
    const userAFourth = checkRateLimit(userAKey, 3, 1000);

    assert(userAThird.success === true && userAThird.remaining === 0, 'User A 3rd attempt succeeded with 0 remaining');
    assert(userAFourth.success === false && userAFourth.remaining === 0, 'User A 4th attempt exceeded limit (rejected)');

    // User B should NOT be affected by User A's rate limit
    const userBFirst = checkRateLimit(userBKey, 3, 1000);
    assert(userBFirst.success === true && userBFirst.remaining === 2, 'User B bucket is isolated and allowed (Remaining: 2)');

    // Async rate limiter API verification
    const asyncCheck = await checkRateLimitAsync(`async_${Date.now()}`, 5, 60000);
    assert(asyncCheck.success === true, 'checkRateLimitAsync returned valid RateLimitResult');
  }
  console.log('\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. LIVE APPLICATION BOUNDARY CHECKS (Localhost:3000)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- TEST 5: Live HTTP Boundary Verification ---');
  try {
    const cancelRes = await fetch('http://localhost:3000/checkout/cancel?orderId=ord_probe_999', {
      redirect: 'manual',
    });
    assert(
      cancelRes.status === 307 || cancelRes.status === 404,
      'Unauthenticated GET /checkout/cancel is rejected at application boundary',
      `Status: ${cancelRes.status}`,
    );

    const successRes = await fetch('http://localhost:3000/checkout/success?orderId=ord_probe_999', {
      redirect: 'manual',
    });
    assert(
      successRes.status === 307 || successRes.status === 404,
      'Unauthenticated GET /checkout/success is rejected at application boundary',
      `Status: ${successRes.status}`,
    );

    const adminRes = await fetch('http://localhost:3000/admin/products', {
      redirect: 'manual',
    });
    assert(
      adminRes.status === 307 || adminRes.status === 403,
      'Unauthenticated GET /admin/products is redirected to admin login',
      `Status: ${adminRes.status}`,
    );
  } catch (err: unknown) {
    console.log(`⚠️ Live HTTP server check skipped: ${err instanceof Error ? err.message : String(err)}`);
  }

  console.log('\n========================================================================');
  console.log(`🏁 PHASE 1 VERIFICATION RESULT: ${passedAssertions}/${totalAssertions} ASSERTIONS PASSED`);
  console.log('========================================================================\n');

  if (passedAssertions !== totalAssertions) {
    process.exit(1);
  }
}

runPhase1SecurityVerification().catch((err) => {
  console.error('Phase 1 Verification Script Error:', err);
  process.exit(1);
});
