import { describe, it, expect, beforeEach } from 'vitest';
import { FakeOrderRepository } from '../fakes/fake.order.repository';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../fakes/fake.inventory.repository';
import { FakeProductRepository } from '../fakes/fake.product.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { FakeTransactionManager } from '../fakes/fake.transaction.manager';
import { OrderService } from '@/lib/services/order.service';

describe('Shipping Tracking & Order Fulfillment', () => {
  let orderRepo: FakeOrderRepository;
  let cartRepo: FakeCartRepository;
  let invRepo: FakeInventoryRepository;
  let prodRepo: FakeProductRepository;
  let varRepo: FakeVariantRepository;
  let txManager: FakeTransactionManager;
  let orderService: OrderService;
  const userId = 'a0000000-0000-0000-0000-000000000001';

  beforeEach(() => {
    orderRepo = new FakeOrderRepository();
    cartRepo = new FakeCartRepository();
    invRepo = new FakeInventoryRepository();
    prodRepo = new FakeProductRepository();
    varRepo = new FakeVariantRepository();
    txManager = new FakeTransactionManager(orderRepo, invRepo, cartRepo, prodRepo, varRepo);
    orderService = new OrderService(orderRepo, cartRepo, txManager);
  });

  it('updates order status to SHIPPED and attaches carrier and tracking number', async () => {
    const order = await orderRepo.create({
      userId,
      totalAmount: 10000,
      status: 'PROCESSING',
      items: [{ variantId: 'v1', quantity: 1, unitPrice: 10000 }],
    });

    const updated = await orderService.updateStatus(order.id, 'SHIPPED', {
      shippingCarrier: 'Yurtiçi Kargo',
      trackingNumber: '123456789012',
    });

    expect(updated.status).toBe('SHIPPED');
    expect(updated.shippingCarrier).toBe('Yurtiçi Kargo');
    expect(updated.trackingNumber).toBe('123456789012');
  });

  it('persists carrier and tracking details in subsequent queries', async () => {
    const order = await orderRepo.create({
      userId,
      totalAmount: 15000,
      status: 'PROCESSING',
      items: [{ variantId: 'v2', quantity: 2, unitPrice: 7500 }],
    });

    await orderService.updateStatus(order.id, 'SHIPPED', {
      shippingCarrier: 'HepsiJet',
      trackingNumber: 'HJ99887766',
    });

    const queried = await orderService.getById(order.id, { userId });
    expect(queried.shippingCarrier).toBe('HepsiJet');
    expect(queried.trackingNumber).toBe('HJ99887766');
  });
});
