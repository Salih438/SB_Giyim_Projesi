import { describe, it, expect, beforeEach } from 'vitest';
import { OrderService } from '@/lib/services/order.service';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import {
  EmptyCartCheckoutError,
  InsufficientStockError,
  InvalidOrderStatusTransitionError,
  OrderNotFoundError,
  UnauthorizedOrderAccessError,
} from '@/lib/errors';

describe('OrderService', () => {
  let orderRepo: FakeOrderRepository;
  let cartRepo: FakeCartRepository;
  let inventoryRepo: FakeInventoryRepository;
  let productRepo: FakeProductRepository;
  let variantRepo: FakeVariantRepository;
  let txManager: FakeTransactionManager;
  let service: OrderService;

  const validUserId = '123e4567-e89b-12d3-a456-426614174000';

  beforeEach(() => {
    orderRepo = new FakeOrderRepository();
    cartRepo = new FakeCartRepository();
    inventoryRepo = new FakeInventoryRepository();
    productRepo = new FakeProductRepository();
    variantRepo = new FakeVariantRepository();
    txManager = new FakeTransactionManager(
      orderRepo,
      inventoryRepo,
      cartRepo,
      productRepo,
      variantRepo,
    );

    service = new OrderService(orderRepo, cartRepo, txManager);
  });

  describe('createFromCart', () => {
    it('creates order, snapshots prices, decrements stock, and clears cart on happy path', async () => {
      // 1. Setup product, variants and inventory
      const product = await productRepo.create({
        name: 'Linen Shirt',
        basePrice: 55000, // 550 TL
        categoryId: 'cat_shirts',
      });

      const variant = await variantRepo.create({
        productId: product.id,
        color: 'Beige',
        size: 'M',
        sku: 'LIN-BEJ-M',
      });
      variant.product = product;

      await inventoryRepo.upsertStock(variant.id, 10);

      // 2. Setup user cart with item
      const cart = await cartRepo.getOrCreateForUser(validUserId);
      await cartRepo.addItem(cart.id, variant.id, 2);

      // 3. Execute checkout
      const order = await service.createFromCart({
        cartId: cart.id,
        userId: validUserId,
      });

      // 4. Assertions
      expect(order.id).toBeDefined();
      expect(order.userId).toBe(validUserId);
      expect(order.status).toBe('PENDING');
      expect(order.totalAmount).toBe(110000); // 2 * 55000 = 110000 kuruş
      expect(order.items).toHaveLength(1);
      expect(order.items?.[0]?.unitPrice).toBe(55000);
      expect(order.items?.[0]?.quantity).toBe(2);

      // Stock was decremented from 10 to 8
      const stock = await inventoryRepo.getByVariantId(variant.id);
      expect(stock?.quantity).toBe(8);

      // Cart was cleared
      const remainingItems = await cartRepo.getItems(cart.id);
      expect(remainingItems).toHaveLength(0);
    });

    it('rolls back transaction cleanly when any item has insufficient stock', async () => {
      // 1. Setup two products
      const p1 = await productRepo.create({ name: 'Item 1', basePrice: 10000, categoryId: 'c1' });
      const v1 = await variantRepo.create({ productId: p1.id, color: 'Red', size: 'S', sku: 'SKU_1' });
      v1.product = p1;
      await inventoryRepo.upsertStock(v1.id, 10); // Sufficient stock

      const p2 = await productRepo.create({ name: 'Item 2', basePrice: 20000, categoryId: 'c1' });
      const v2 = await variantRepo.create({ productId: p2.id, color: 'Blue', size: 'M', sku: 'SKU_2' });
      v2.product = p2;
      await inventoryRepo.upsertStock(v2.id, 1); // Insufficient stock (only 1 available, cart requests 3)

      // 2. Setup user cart with both items
      const cart = await cartRepo.getOrCreateForUser(validUserId);
      await cartRepo.addItem(cart.id, v1.id, 2);
      await cartRepo.addItem(cart.id, v2.id, 3);

      // 3. Execute checkout -> expect InsufficientStockError
      await expect(
        service.createFromCart({
          cartId: cart.id,
          userId: validUserId,
        }),
      ).rejects.toThrow(InsufficientStockError);

      // 4. Verify Rollback: Item 1 stock was NOT decremented
      const stockV1 = await inventoryRepo.getByVariantId(v1.id);
      expect(stockV1?.quantity).toBe(10);

      // Cart was NOT cleared
      const itemsInCart = await cartRepo.getItems(cart.id);
      expect(itemsInCart).toHaveLength(2);

      // No order was created
      expect(orderRepo.orders).toHaveLength(0);
    });

    it('throws EmptyCartCheckoutError when attempting to checkout an empty cart', async () => {
      const emptyCart = await cartRepo.getOrCreateForUser(validUserId);

      await expect(
        service.createFromCart({
          cartId: emptyCart.id,
          userId: validUserId,
        }),
      ).rejects.toThrow(EmptyCartCheckoutError);
    });
  });

  describe('listAll and updateStatus', () => {
    it('lists all orders and filters by status', async () => {
      await orderRepo.create({ userId: validUserId, totalAmount: 1000, status: 'PENDING', items: [] });
      await orderRepo.create({ userId: validUserId, totalAmount: 2000, status: 'PROCESSING', items: [] });

      const all = await service.listAll();
      expect(all).toHaveLength(2);

      const pending = await service.listAll({ status: 'PENDING' });
      expect(pending).toHaveLength(1);
      expect(pending[0]!.status).toBe('PENDING');
    });

    it('allows valid sequential status transitions', async () => {
      const created = await orderRepo.create({
        userId: validUserId,
        totalAmount: 1000,
        status: 'PROCESSING',
        items: [],
      });

      // The payment callback owns PENDING -> PROCESSING; admin actions only advance fulfillment.
      const shipped = await service.updateStatus(created.id, 'SHIPPED');
      expect(shipped.status).toBe('SHIPPED');

      // SHIPPED -> DELIVERED
      const delivered = await service.updateStatus(created.id, 'DELIVERED');
      expect(delivered.status).toBe('DELIVERED');
    });

    it('does not allow admin status updates to mark an unpaid order as processing', async () => {
      const pending = await orderRepo.create({ userId: validUserId, totalAmount: 1000, status: 'PENDING', items: [] });
      await expect(service.updateStatus(pending.id, 'PROCESSING')).rejects.toThrow(InvalidOrderStatusTransitionError);
      expect((await orderRepo.getById(pending.id))?.status).toBe('PENDING');
    });

    it('releases a pending order reservation exactly once when an admin cancels it', async () => {
      const product = await productRepo.create({ name: 'Reserve Test', basePrice: 10000, categoryId: 'cat_test' });
      const variant = await variantRepo.create({ productId: product.id, color: 'Black', size: 'M', sku: 'RESERVE-M' });
      variant.product = product;
      await inventoryRepo.upsertStock(variant.id, 5);
      const cart = await cartRepo.getOrCreateForUser(validUserId);
      await cartRepo.addItem(cart.id, variant.id, 2);
      const order = await service.createFromCart({ cartId: cart.id, userId: validUserId });

      const cancelled = await service.updateStatus(order.id, 'CANCELLED');

      expect(cancelled.status).toBe('CANCELLED');
      expect((await inventoryRepo.getByVariantId(variant.id))?.quantity).toBe(5);
    });

    it('rejects direct cancellation of a paid order so the refund flow must be used', async () => {
      const paidOrder = await orderRepo.create({ userId: validUserId, totalAmount: 1000, status: 'PROCESSING', items: [] });

      await expect(service.updateStatus(paidOrder.id, 'CANCELLED')).rejects.toThrow(InvalidOrderStatusTransitionError);
      expect((await orderRepo.getById(paidOrder.id))?.status).toBe('PROCESSING');
    });

    it('rejects invalid state transition from CANCELLED to PENDING', async () => {
      const created = await orderRepo.create({
        userId: validUserId,
        totalAmount: 1000,
        status: 'CANCELLED',
        items: [],
      });

      await expect(service.updateStatus(created.id, 'PENDING')).rejects.toThrow(
        InvalidOrderStatusTransitionError,
      );
    });

    it('rejects invalid state transition from DELIVERED to PROCESSING', async () => {
      const created = await orderRepo.create({
        userId: validUserId,
        totalAmount: 1000,
        status: 'DELIVERED',
        items: [],
      });

      await expect(service.updateStatus(created.id, 'PROCESSING')).rejects.toThrow(
        InvalidOrderStatusTransitionError,
      );
    });

    it('throws OrderNotFoundError when updating non-existent order', async () => {
      await expect(service.updateStatus('fake-id', 'PROCESSING')).rejects.toThrow(OrderNotFoundError);
    });
  });

  describe('getById — ownership enforcement', () => {
    const ownerUserId = '123e4567-e89b-12d3-a456-426614174000';
    const otherUserId = '999e4567-e89b-12d3-a456-426614174999';

    it('allows the order owner to retrieve their own order', async () => {
      const created = await orderRepo.create({
        userId: ownerUserId,
        totalAmount: 5000,
        status: 'PENDING',
        items: [],
      });

      const result = await service.getById(created.id, { userId: ownerUserId });
      expect(result.id).toBe(created.id);
      expect(result.userId).toBe(ownerUserId);
    });

    it('throws UnauthorizedOrderAccessError when a different user requests the order', async () => {
      const created = await orderRepo.create({
        userId: ownerUserId,
        totalAmount: 5000,
        status: 'PENDING',
        items: [],
      });

      await expect(service.getById(created.id, { userId: otherUserId })).rejects.toThrow(
        UnauthorizedOrderAccessError,
      );
    });

    it('allows admin role caller to bypass ownership and retrieve any order', async () => {
      const created = await orderRepo.create({
        userId: ownerUserId,
        totalAmount: 5000,
        status: 'PENDING',
        items: [],
      });

      const result = await service.getById(created.id, { role: 'ADMIN' });
      expect(result.id).toBe(created.id);
    });

    it('throws OrderNotFoundError when the order does not exist regardless of requester', async () => {
      await expect(service.getById('non-existent-id', { userId: ownerUserId })).rejects.toThrow(
        OrderNotFoundError,
      );
    });
  });

  describe('concurrency & deadlock prevention', () => {
    it('processes items in deterministic lexicographical order to prevent database deadlocks', async () => {
      const product = await productRepo.create({
        name: 'T-Shirt Collection',
        basePrice: 25000,
        categoryId: 'cat_tshirts',
      });

      const varZ = await variantRepo.create({ productId: product.id, color: 'Zebra', size: 'M', sku: 'Z-1' });
      varZ.product = product;
      await inventoryRepo.upsertStock(varZ.id, 10);

      const varA = await variantRepo.create({ productId: product.id, color: 'Amber', size: 'M', sku: 'A-1' });
      varA.product = product;
      await inventoryRepo.upsertStock(varA.id, 10);

      const varM = await variantRepo.create({ productId: product.id, color: 'Mint', size: 'M', sku: 'M-1' });
      varM.product = product;
      await inventoryRepo.upsertStock(varM.id, 10);

      // Cart with unsorted variant order: Z, M, A
      const cart = await cartRepo.getOrCreateForUser(validUserId);
      await cartRepo.addItem(cart.id, varZ.id, 1);
      await cartRepo.addItem(cart.id, varM.id, 2);
      await cartRepo.addItem(cart.id, varA.id, 3);

      const decrementOrder: string[] = [];
      const originalDecrement = inventoryRepo.decrement.bind(inventoryRepo);
      inventoryRepo.decrement = async (variantId: string, qty: number) => {
        decrementOrder.push(variantId);
        return originalDecrement(variantId, qty);
      };

      await service.createFromCart({
        userId: validUserId,
        cartId: cart.id,
      });

      // Verify that inventory decrement occurred in strictly sorted variantId order
      const expectedSortedOrder = [varZ.id, varM.id, varA.id].sort((a, b) => a.localeCompare(b));
      expect(decrementOrder).toEqual(expectedSortedOrder);
    });
  });

});
