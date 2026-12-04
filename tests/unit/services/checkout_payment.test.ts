import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { OrderService } from '@/lib/services/order.service';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import { FakePaymentProvider } from '../fakes/fake.payment.provider';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';
import { InsufficientStockError } from '@/lib/errors';

describe('Phase 5 — Checkout & Payment Integration', () => {
  let orderRepo: FakeOrderRepository;
  let cartRepo: FakeCartRepository;
  let inventoryRepo: FakeInventoryRepository;
  let productRepo: FakeProductRepository;
  let variantRepo: FakeVariantRepository;
  let txManager: FakeTransactionManager;
  let orderService: OrderService;
  let fakePaymentProvider: FakePaymentProvider;

  const testUserId = '123e4567-e89b-12d3-a456-426614174000';

  beforeEach(() => {
    orderRepo = new FakeOrderRepository();
    cartRepo = new FakeCartRepository();
    inventoryRepo = new FakeInventoryRepository();
    productRepo = new FakeProductRepository();
    variantRepo = new FakeVariantRepository();
    txManager = new FakeTransactionManager(orderRepo, inventoryRepo, cartRepo, productRepo, variantRepo);
    orderService = new OrderService(orderRepo, cartRepo, txManager);
    fakePaymentProvider = new FakePaymentProvider();
  });

  describe('Atomic Checkout & Inventory Reservation', () => {
    it('creates order, deducts stock, snapshots prices, and clears cart inside transaction', async () => {
      const variant = await variantRepo.create({
        productId: 'prod_1',
        color: 'Siyah',
        size: 'M',
        sku: 'SKU_BLK_M',
      });
      variant.product = {
        id: 'prod_1',
        name: 'Oversize Hoodie',
        description: null,
        basePrice: 45000, // 450 TL
        categoryId: 'cat_hoodies',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };

      // Set initial stock = 10
      await inventoryRepo.upsertStock(variant.id, 10);

      // Create cart with 2 units
      const cart = await cartRepo.getOrCreateForUser(testUserId);
      await cartRepo.addItem(cart.id, variant.id, 2);

      const order = await orderService.createFromCart({
        cartId: cart.id,
        userId: testUserId,
        shippingAmount: 3990, // 39.90 TL
      });

      expect(order.id).toBeDefined();
      expect(order.status).toBe('PENDING');
      expect(order.totalAmount).toBe(93990); // 2 * 45000 + 3990 = 939.90 TL
      expect(order.items).toHaveLength(1);
      expect(order.items![0]!.unitPrice).toBe(45000);
      expect(order.items![0]!.quantity).toBe(2);

      // Verify stock was decremented from 10 to 8
      const remainingInv = await inventoryRepo.getByVariantId(variant.id);
      expect(remainingInv?.quantity).toBe(8);

      // Verify cart was cleared
      const remainingCartItems = await cartRepo.getItems(cart.id);
      expect(remainingCartItems).toHaveLength(0);
    });

    it('rejects order and rolls back inventory if stock is insufficient', async () => {
      const variant = await variantRepo.create({
        productId: 'prod_2',
        color: 'Beyaz',
        size: 'L',
        sku: 'SKU_WHT_L',
      });
      variant.product = {
        id: 'prod_2',
        name: 'Basic T-Shirt',
        description: null,
        basePrice: 20000,
        categoryId: 'cat_tshirts',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };

      // Only 1 in stock
      await inventoryRepo.upsertStock(variant.id, 1);

      const cart = await cartRepo.getOrCreateForUser(testUserId);
      // Try to checkout with 3
      await cartRepo.addItem(cart.id, variant.id, 3);

      await expect(
        orderService.createFromCart({
          cartId: cart.id,
          userId: testUserId,
        }),
      ).rejects.toThrow(InsufficientStockError);

      // Inventory remains 1
      const remainingInv = await inventoryRepo.getByVariantId(variant.id);
      expect(remainingInv?.quantity).toBe(1);

      // Order was NOT created
      expect(orderRepo.orders).toHaveLength(0);
    });
  });

  describe('Webhook Handling & Idempotency', () => {
    it('transitions order from PENDING to PROCESSING on payment success', async () => {
      const order = await orderRepo.create({
        userId: testUserId,
        totalAmount: 50000,
        status: 'PENDING',
        items: [],
      });

      const updated = await orderService.handlePaymentSuccess(order.id);
      expect(updated.status).toBe('PROCESSING');
    });

    it('handles duplicate payment success calls idempotently without error', async () => {
      const order = await orderRepo.create({
        userId: testUserId,
        totalAmount: 50000,
        status: 'PROCESSING',
        items: [],
      });

      const updated = await orderService.handlePaymentSuccess(order.id);
      expect(updated.status).toBe('PROCESSING');
      expect(orderRepo.orders[0]?.status).toBe('PROCESSING');
    });

    it('cancels order and restores stock on payment failure', async () => {
      const variant = await variantRepo.create({
        productId: 'prod_3',
        color: 'Mavi',
        size: 'S',
        sku: 'SKU_BLU_S',
      });
      // Initial stock = 5
      await inventoryRepo.upsertStock(variant.id, 5);

      const order = await orderRepo.create({
        userId: testUserId,
        totalAmount: 25000,
        status: 'PENDING',
        items: [
          {
            variantId: variant.id,
            quantity: 3,
            unitPrice: 25000,
          },
        ],
      });

      // Stock was previously decremented to 5 during createFromCart
      // Now cancel order
      const cancelled = await orderService.handlePaymentFailure(order.id);
      expect(cancelled.status).toBe('CANCELLED');

      // Stock restored: 5 + 3 = 8
      const restoredInv = await inventoryRepo.getByVariantId(variant.id);
      expect(restoredInv?.quantity).toBe(8);
    });
  });

  describe('Payment Provider Abstraction', () => {
    beforeEach(() => {
      vi.stubEnv('PAYMENT_MODE', 'stripe');
      vi.stubEnv('STRIPE_SECRET_KEY', undefined);
      vi.stubEnv('STRIPE_WEBHOOK_SECRET', undefined);
    });

    afterEach(() => vi.unstubAllEnvs());

    it('initiates payment session via generic IPaymentProvider interface', async () => {
      const result = await fakePaymentProvider.initiatePayment({
        orderId: 'order_test_123',
        amount: 45000,
        currency: 'try',
        customerEmail: 'customer@example.com',
        successUrl: 'http://localhost:3000/checkout/success?orderId=order_test_123',
        cancelUrl: 'http://localhost:3000/checkout/cancel?orderId=order_test_123',
      });

      expect(result.paymentId).toContain('order_test_123');
      expect(result.checkoutUrl).toBeDefined();
      expect(fakePaymentProvider.initiatedPayments).toHaveLength(1);
    });

    it('StripePaymentProvider constructs mock session in offline mode', async () => {
      const stripeProvider = new StripePaymentProvider();
      const res = await stripeProvider.initiatePayment({
        orderId: 'order_stripe_mock_1',
        amount: 75000,
        successUrl: 'http://localhost:3000/checkout/success?orderId=order_stripe_mock_1',
        cancelUrl: 'http://localhost:3000/checkout/cancel?orderId=order_stripe_mock_1',
      });

      expect(res.paymentId).toContain('order_stripe_mock_1');
      expect(res.checkoutUrl).toContain('mock_payment=true');
    });

    it('verifies webhook signature or rejects invalid signature', async () => {
      const payload = JSON.stringify({
        id: 'evt_123',
        type: 'checkout.session.completed',
        orderId: 'order_test_999',
      });

      // Valid signature
      const event = await fakePaymentProvider.verifyWebhookSignature(payload, 'valid_test_signature');
      expect(event.type).toBe('checkout.session.completed');
      expect(event.orderId).toBe('order_test_999');

      // Invalid signature
      await expect(
        fakePaymentProvider.verifyWebhookSignature(payload, 'invalid_signature'),
      ).rejects.toThrow('Invalid webhook signature');
    });

    it('StripePaymentProvider extracts authoritative amount and currency for checkout.session.completed', async () => {
      const stripeProvider = new StripePaymentProvider();
      const payload = JSON.stringify({
        id: 'evt_session_123',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            client_reference_id: 'order_session_test',
            amount_total: 89900,
            currency: 'TRY',
            payment_intent: 'pi_session_456',
          },
        },
      });

      const event = await stripeProvider.verifyWebhookSignature(payload, '');
      expect(event.type).toBe('checkout.session.completed');
      expect(event.orderId).toBe('order_session_test');
      expect(event.amount).toBe(89900);
      expect(event.currency).toBe('try');
      expect(event.paymentIntentId).toBe('pi_session_456');
    });

    it('StripePaymentProvider extracts authoritative amount and currency for payment_intent.succeeded', async () => {
      const stripeProvider = new StripePaymentProvider();
      const payload = JSON.stringify({
        id: 'evt_pi_123',
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_test_789',
            metadata: { orderId: 'order_pi_test' },
            amount: 125000,
            amount_received: 125000,
            currency: 'TRY',
          },
        },
      });

      const event = await stripeProvider.verifyWebhookSignature(payload, '');
      expect(event.type).toBe('payment_intent.succeeded');
      expect(event.orderId).toBe('order_pi_test');
      expect(event.amount).toBe(125000);
      expect(event.currency).toBe('try');
      expect(event.paymentIntentId).toBe('pi_test_789');
    });
  });
});
