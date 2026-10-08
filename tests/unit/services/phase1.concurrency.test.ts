import { describe, it, expect, beforeEach } from 'vitest';
import { OrderService } from '@/lib/services/order.service';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { FakeCouponRepository } from '../fakes/fake.coupon.repository';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import { CouponAlreadyUsedError } from '@/lib/errors';

describe('Phase 1 Concurrency & Data Integrity Regression Suite', () => {
  let orderRepo: FakeOrderRepository;
  let cartRepo: FakeCartRepository;
  let invRepo: FakeInventoryRepository;
  let prodRepo: FakeProductRepository;
  let varRepo: FakeVariantRepository;
  let couponRepo: FakeCouponRepository;
  let txManager: FakeTransactionManager;
  let orderService: OrderService;

  const testUserId = 'a0000000-0000-0000-0000-000000000001';

  beforeEach(async () => {
    orderRepo = new FakeOrderRepository();
    cartRepo = new FakeCartRepository();
    invRepo = new FakeInventoryRepository();
    prodRepo = new FakeProductRepository();
    varRepo = new FakeVariantRepository();
    couponRepo = new FakeCouponRepository();

    txManager = new FakeTransactionManager(
      orderRepo,
      invRepo,
      cartRepo,
      prodRepo,
      varRepo,
      undefined,
      undefined,
      couponRepo,
    );

    orderService = new OrderService(orderRepo, cartRepo, txManager);

    await prodRepo.create({
      name: 'Oversize Trenchcoat',
      description: 'Klasik bej trençkot',
      basePrice: 150000, // 1500.00 TL
      categoryId: 'cat_outerwear',
    });

    const prod = prodRepo.products[0]!;
    const variant = await varRepo.create({
      productId: prod.id,
      color: 'Bej',
      size: 'M',
      sku: 'TRN-BEJ-M',
    });
    variant.product = prod;

    await invRepo.upsertStock(variant.id, 10);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // REGRESSION 1: Simultaneous Pending-Order Cancellation
  // ──────────────────────────────────────────────────────────────────────────
  it('prevents double inventory restoration when multiple cancellations occur simultaneously', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 2);

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
    });

    // Stock decremented from 10 to 8
    expect((await invRepo.getByVariantId(variant.id))!.quantity).toBe(8);

    // Track total inventory increments to prove exactly one execution restored stock
    let incrementCalls = 0;
    const originalIncrement = invRepo.increment.bind(invRepo);
    invRepo.increment = async (variantId: string, quantity: number) => {
      incrementCalls++;
      return originalIncrement(variantId, quantity);
    };

    // Fire 3 simultaneous cancellations (e.g. cron job + Stripe webhook + admin cancel racing)
    const [res1, res2, res3] = await Promise.all([
      orderService.handlePaymentFailure(order.id),
      orderService.handlePaymentFailure(order.id),
      orderService.handlePaymentFailure(order.id),
    ]);

    expect(res1.status).toBe('CANCELLED');
    expect(res2.status).toBe('CANCELLED');
    expect(res3.status).toBe('CANCELLED');

    // CRITICAL ASSERTION:
    // Exactly 1 caller claimed transition and restored inventory. Total incrementCalls must be exactly 1!
    expect(incrementCalls).toBe(1);

    // Stock must be restored to exactly 10 (never 12 or 14)
    const finalStock = (await invRepo.getByVariantId(variant.id))!.quantity;
    expect(finalStock).toBe(10);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // REGRESSION 2: Simultaneous Coupon Redemption by Same User
  // ──────────────────────────────────────────────────────────────────────────
  it('prevents duplicate coupon redemption when same user checks out simultaneously', async () => {
    const variant = varRepo.variants[0]!;

    const coupon = await couponRepo.create({
      code: 'RACE50',
      discountType: 'PERCENTAGE',
      discountValue: 50,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 100, // High global limit to prove per-user deduplication is the barrier
      isActive: true,
    });

    // Setup two carts for the same user
    const cart1 = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart1.id, variant.id, 1);

    // Create a distinct second cart for the same user
    const cart2Id = `cart_race_${Date.now()}`;
    cartRepo.carts.push({
      id: cart2Id,
      userId: testUserId,
      sessionId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    });
    await cartRepo.addItem(cart2Id, variant.id, 1);

    // Simulate simultaneous checkout race by the same user with the same coupon
    const [race1, race2] = await Promise.allSettled([
      orderService.createFromCart({
        cartId: cart1.id,
        userId: testUserId,
        couponCode: 'RACE50',
      }),
      orderService.createFromCart({
        cartId: cart2Id,
        userId: testUserId,
        couponCode: 'RACE50',
      }),
    ]);

    const succeeded = [race1, race2].filter((r) => r.status === 'fulfilled');
    const rejected = [race1, race2].filter((r) => r.status === 'rejected');

    // Exactly 1 must succeed, exactly 1 must be rejected
    expect(succeeded.length).toBe(1);
    expect(rejected.length).toBe(1);

    // The rejected call must have failed with CouponAlreadyUsedError
    const rejectionReason = (rejected[0] as PromiseRejectedResult).reason;
    expect(rejectionReason).toBeInstanceOf(CouponAlreadyUsedError);

    // Coupon usedCount must be 1
    const updatedCoupon = await couponRepo.getById(coupon.id);
    expect(updatedCoupon?.usedCount).toBe(1);

    // Coupon usages must have only 1 entry for this user
    expect(couponRepo.usages.filter((u) => u.couponId === coupon.id && u.userId === testUserId).length).toBe(1);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // REGRESSION 3: Separation of Concerns (Email out of OrderService)
  // ──────────────────────────────────────────────────────────────────────────
  it('verifies OrderService has zero email provider dependencies or dispatches', () => {
    // OrderService constructor accepts only (orderRepo, cartRepo, txManager)
    expect(OrderService.length).toBe(3);

    // OrderService prototype has no email dispatch methods
    const prototypeMethods = Object.getOwnPropertyNames(OrderService.prototype);
    const emailMethods = prototypeMethods.filter((m) => m.toLowerCase().includes('email'));
    expect(emailMethods).toEqual([]);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // REGRESSION 4: Shipping Address Snapshot Immutability
  // ──────────────────────────────────────────────────────────────────────────
  it('persists and freezes complete validated shipping address snapshot on order', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    const shippingAddress = {
      fullName: 'Zeynep Kaya',
      addressLine: 'İstiklal Cad. No: 120 Kat: 4',
      city: 'İstanbul',
      district: 'Beyoğlu',
      postalCode: '34433',
      phone: '05321112233',
    };

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      shippingAddress,
    });

    expect(order.shippingAddressSnapshot).toBeDefined();
    expect(order.shippingAddressSnapshot?.fullName).toBe('Zeynep Kaya');
    expect(order.shippingAddressSnapshot?.city).toBe('İstanbul');
    expect(order.shippingAddressSnapshot?.phone).toBe('05321112233');
  });

  // ──────────────────────────────────────────────────────────────────────────
  // REGRESSION 5: Stale Pending Order Cutoff Query
  // ──────────────────────────────────────────────────────────────────────────
  it('correctly filters expired vs fresh pending orders based on 30-minute cutoff', async () => {
    // Create an order simulating creation 40 minutes ago
    const pastDate = new Date(Date.now() - 40 * 60 * 1000);
    const staleOrder = await orderRepo.create({
      userId: testUserId,
      totalAmount: 5000,
      status: 'PENDING',
      items: [],
    });
    staleOrder.createdAt = pastDate;

    // Create a fresh order created just now
    const freshOrder = await orderRepo.create({
      userId: testUserId,
      totalAmount: 5000,
      status: 'PENDING',
      items: [],
    });

    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    const expiredOrders = await orderRepo.getPendingExpired(cutoff);

    expect(expiredOrders.some((o) => o.id === staleOrder.id)).toBe(true);
    expect(expiredOrders.some((o) => o.id === freshOrder.id)).toBe(false);
  });
});
