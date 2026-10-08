import { describe, it, expect, beforeEach } from 'vitest';
import { OrderService } from '@/lib/services/order.service';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { FakeCouponRepository } from '../fakes/fake.coupon.repository';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import {
  CouponAlreadyUsedError,
  CouponExpiredError,
  CouponInactiveError,
  CouponLimitReachedError,
  CouponMinAmountNotMetError,
  CouponNotFoundError,
} from '@/lib/errors';

describe('OrderService — Coupon & Discount Verification Suite', () => {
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

    // Seed product and variants
    await prodRepo.create({
      name: 'Denim Ceket',
      description: 'Klasik denim ceket',
      basePrice: 60000, // 600.00 TL
      categoryId: 'cat_outerwear',
    });

    const prod = prodRepo.products[0]!;
    const variant = await varRepo.create({
      productId: prod.id,
      color: 'Mavi',
      size: 'M',
      sku: 'DEN-BLU-M',
    });
    variant.product = prod;

    await invRepo.upsertStock(variant.id, 50, 5);
  });

  it('successfully applies a PERCENTAGE coupon and increments usage', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1); // 600.00 TL (60000 kuruş)

    const coupon = await couponRepo.create({
      code: 'YUZDE10',
      discountType: 'PERCENTAGE',
      discountValue: 10, // 10%
      minOrderAmount: 20000, // 200 TL
      expiresAt: null,
      usageLimit: 100,
      isActive: true,
    });

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      couponCode: 'YUZDE10',
    });

    // 60000 * 10% = 6000 kuruş discount
    // Discounted subtotal = 54000 kuruş (>= 50000 -> Free shipping = 0)
    // Total = 54000 kuruş
    expect(order.discountAmount).toBe(6000);
    expect(order.couponId).toBe(coupon.id);
    expect(order.totalAmount).toBe(54000);

    // Verify atomic coupon usage was incremented
    const updatedCoupon = await couponRepo.getById(coupon.id);
    expect(updatedCoupon?.usedCount).toBe(1);
  });

  it('correctly applies standard shipping fee when post-discount subtotal falls below 500 TL threshold', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1); // 600.00 TL (60000 kuruş)

    await couponRepo.create({
      code: 'INDIRIM150',
      discountType: 'FIXED_AMOUNT',
      discountValue: 15000, // 150.00 TL
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 10,
      isActive: true,
    });

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      couponCode: 'INDIRIM150',
    });

    // Subtotal: 600.00 TL (60000 kuruş)
    // Discount: 150.00 TL (15000 kuruş)
    // Post-discount subtotal: 450.00 TL (45000 kuruş) < 500.00 TL threshold
    // Shipping: 39.90 TL (3990 kuruş)
    // Total = 45000 + 3990 = 48990 kuruş
    expect(order.discountAmount).toBe(15000);
    expect(order.totalAmount).toBe(48990);
  });

  it('rejects an inactive coupon and rolls back transaction', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    await couponRepo.create({
      code: 'PASIFKUPON',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: null,
      isActive: false,
    });

    await expect(
      orderService.createFromCart({
        cartId: cart.id,
        userId: testUserId,
        couponCode: 'PASIFKUPON',
      }),
    ).rejects.toThrow(CouponInactiveError);

    // Ensure cart was not cleared and no order was created
    expect(orderRepo.orders.length).toBe(0);
    const cartAfter = await cartRepo.getById(cart.id);
    expect(cartAfter?.items?.length).toBe(1);
  });

  it('rejects an expired coupon and preserves inventory', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // Yesterday
    await couponRepo.create({
      code: 'SURESIBTMIS',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderAmount: 0,
      expiresAt: pastDate,
      usageLimit: null,
      isActive: true,
    });

    await expect(
      orderService.createFromCart({
        cartId: cart.id,
        userId: testUserId,
        couponCode: 'SURESIBTMIS',
      }),
    ).rejects.toThrow(CouponExpiredError);

    // Stock should not be decremented
    const inv = await invRepo.getByVariantId(variant.id);
    expect(inv?.quantity).toBe(50);
  });

  it('rejects coupon when minimum order amount requirement is not met', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1); // 600.00 TL (60000 kuruş)

    await couponRepo.create({
      code: 'MIN1000TL',
      discountType: 'FIXED_AMOUNT',
      discountValue: 20000,
      minOrderAmount: 100000, // Requires 1000.00 TL
      expiresAt: null,
      usageLimit: null,
      isActive: true,
    });

    await expect(
      orderService.createFromCart({
        cartId: cart.id,
        userId: testUserId,
        couponCode: 'MIN1000TL',
      }),
    ).rejects.toThrow(CouponMinAmountNotMetError);
  });

  it('rejects unknown coupon codes', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    await expect(
      orderService.createFromCart({
        cartId: cart.id,
        userId: testUserId,
        couponCode: 'YOKBOYLEBIRKUPON',
      }),
    ).rejects.toThrow(CouponNotFoundError);
  });

  it('enforces atomic usage limit and prevents double redemption when limit is reached', async () => {
    const variant = varRepo.variants[0]!;
    const coupon = await couponRepo.create({
      code: 'TEKKULLANIM',
      discountType: 'FIXED_AMOUNT',
      discountValue: 10000,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 1, // Exactly 1 use allowed
      isActive: true,
    });

    // First customer checkout
    const cart1 = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart1.id, variant.id, 1);

    const order1 = await orderService.createFromCart({
      cartId: cart1.id,
      userId: testUserId,
      couponCode: 'TEKKULLANIM',
    });
    expect(order1.discountAmount).toBe(10000);

    const couponAfter1 = await couponRepo.getById(coupon.id);
    expect(couponAfter1?.usedCount).toBe(1);

    // Second customer checkout with the same coupon
    const user2Id = 'b0000000-0000-0000-0000-000000000002';
    const cart2 = await cartRepo.getOrCreateForUser(user2Id);
    await cartRepo.addItem(cart2.id, variant.id, 1);

    await expect(
      orderService.createFromCart({
        cartId: cart2.id,
        userId: user2Id,
        couponCode: 'TEKKULLANIM',
      }),
    ).rejects.toThrow(CouponLimitReachedError);

    // Only 1 order created, usedCount remains 1
    expect(orderRepo.orders.length).toBe(1);
    const couponAfter2 = await couponRepo.getById(coupon.id);
    expect(couponAfter2?.usedCount).toBe(1);
  });

  it('clamps FIXED_AMOUNT discount so total never becomes negative', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1); // 600.00 TL (60000 kuruş)

    await couponRepo.create({
      code: 'DEVINDIRIM',
      discountType: 'FIXED_AMOUNT',
      discountValue: 100000, // 1000.00 TL (exceeds subtotal)
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: null,
      isActive: true,
    });

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      couponCode: 'DEVINDIRIM',
    });

    // Discount clamped to itemsSubtotal = 60000 kuruş
    // Discounted subtotal = 0 kuruş (< 50000 -> 3990 standard shipping)
    // Total = 3990 kuruş
    expect(order.discountAmount).toBe(60000);
    expect(order.totalAmount).toBe(3990);
  });

  it('prevents duplicate coupon redemption by the same user (CouponAlreadyUsedError)', async () => {
    const variant = varRepo.variants[0]!;
    await couponRepo.create({
      code: 'MULTI10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 10, // Global limit is 10
      isActive: true,
    });

    // First use by testUserId succeeds
    const cart1 = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart1.id, variant.id, 1);

    const order1 = await orderService.createFromCart({
      cartId: cart1.id,
      userId: testUserId,
      couponCode: 'MULTI10',
    });
    expect(order1.status).toBe('PENDING');

    // Second use by SAME user must throw CouponAlreadyUsedError
    const cart2 = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart2.id, variant.id, 1);

    await expect(
      orderService.createFromCart({
        cartId: cart2.id,
        userId: testUserId,
        couponCode: 'MULTI10',
      }),
    ).rejects.toThrow(CouponAlreadyUsedError);
  });

  it('allows different users to redeem the same coupon up to usageLimit', async () => {
    const variant = varRepo.variants[0]!;
    const coupon = await couponRepo.create({
      code: 'WELCOME10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 5,
      isActive: true,
    });

    // User 1 checkout
    const cart1 = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart1.id, variant.id, 1);
    await orderService.createFromCart({
      cartId: cart1.id,
      userId: testUserId,
      couponCode: 'WELCOME10',
    });

    // User 2 checkout
    const user2Id = 'b0000000-0000-0000-0000-000000000002';
    const cart2 = await cartRepo.getOrCreateForUser(user2Id);
    await cartRepo.addItem(cart2.id, variant.id, 1);
    await orderService.createFromCart({
      cartId: cart2.id,
      userId: user2Id,
      couponCode: 'WELCOME10',
    });

    const updatedCoupon = await couponRepo.getById(coupon.id);
    expect(updatedCoupon?.usedCount).toBe(2);
  });

  it('rolls back coupon usage and decrements usedCount on handlePaymentFailure (unpaid order cancellation)', async () => {
    const variant = varRepo.variants[0]!;
    const coupon = await couponRepo.create({
      code: 'ROLLBACK10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 1,
      isActive: true,
    });

    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      couponCode: 'ROLLBACK10',
    });

    expect(await couponRepo.hasUserUsed(coupon.id, testUserId)).toBe(true);
    expect((await couponRepo.getById(coupon.id))?.usedCount).toBe(1);

    // Cancel the pending order
    const cancelled = await orderService.handlePaymentFailure(order.id);
    expect(cancelled.status).toBe('CANCELLED');

    // Verify coupon rollback: usedCount decremented and usage record removed
    expect((await couponRepo.getById(coupon.id))?.usedCount).toBe(0);
    expect(await couponRepo.hasUserUsed(coupon.id, testUserId)).toBe(false);

    // The user can now re-use the coupon on a new order!
    const newCart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(newCart.id, variant.id, 1);

    const newOrder = await orderService.createFromCart({
      cartId: newCart.id,
      userId: testUserId,
      couponCode: 'ROLLBACK10',
    });
    expect(newOrder.status).toBe('PENDING');
    expect((await couponRepo.getById(coupon.id))?.usedCount).toBe(1);
  });

  it('does NOT roll back coupon usage on admin refund of a paid order (retained promo rule)', async () => {
    const variant = varRepo.variants[0]!;
    const coupon = await couponRepo.create({
      code: 'PAIDREFUND',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderAmount: 0,
      expiresAt: null,
      usageLimit: 1,
      isActive: true,
    });

    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      couponCode: 'PAIDREFUND',
    });

    // Transition to paid/processing
    await orderService.handlePaymentSuccess(order.id);

    // Admin refunds order
    const refunded = await orderService.refundAndCancelOrder(
      order.id,
      { role: 'ADMIN' },
    );
    expect(refunded.status).toBe('REFUNDED');

    // Rule: coupon usage is NOT rolled back on paid refunds
    expect((await couponRepo.getById(coupon.id))?.usedCount).toBe(1);
    expect(await couponRepo.hasUserUsed(coupon.id, testUserId)).toBe(true);
  });

  it('persists shippingAddressSnapshot on created order', async () => {
    const variant = varRepo.variants[0]!;
    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 1);

    const shippingAddress = {
      fullName: 'Ahmet Yılmaz',
      addressLine: 'Bağdat Cad. No: 42 D: 5',
      city: 'İstanbul',
      district: 'Kadıköy',
      postalCode: '34710',
      phone: '05551234567',
    };

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
      shippingAddress,
    });

    expect(order.shippingAddressSnapshot).toEqual(shippingAddress);
  });

  it('restores inventory exactly once even when handlePaymentFailure is called multiple times', async () => {
    const variant = varRepo.variants[0]!;
    const initialStock = (await invRepo.getByVariantId(variant.id))!.quantity; // 10

    const cart = await cartRepo.getOrCreateForUser(testUserId);
    await cartRepo.addItem(cart.id, variant.id, 2);

    const order = await orderService.createFromCart({
      cartId: cart.id,
      userId: testUserId,
    });

    // Stock was decremented from 10 to 8
    expect((await invRepo.getByVariantId(variant.id))!.quantity).toBe(initialStock - 2);

    // First cancel call
    const cancel1 = await orderService.handlePaymentFailure(order.id);
    expect(cancel1.status).toBe('CANCELLED');
    expect((await invRepo.getByVariantId(variant.id))!.quantity).toBe(initialStock); // 10

    // Duplicate concurrent/retry cancel call
    const cancel2 = await orderService.handlePaymentFailure(order.id);
    expect(cancel2.status).toBe('CANCELLED');
    // Stock MUST still be 10 (not 12!)
    expect((await invRepo.getByVariantId(variant.id))!.quantity).toBe(initialStock);
  });
});
