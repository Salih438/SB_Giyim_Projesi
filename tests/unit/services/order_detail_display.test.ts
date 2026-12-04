import { describe, expect, it } from 'vitest';
import { describeOrderDetail } from '@/lib/services/payment/order-detail-display';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

const order: OrderEntity = {
  id: 'legacy-order',
  userId: 'customer',
  status: 'PROCESSING',
  totalAmount: 25000,
  discountAmount: 0,
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

describe('order detail display', () => {
  it('explicitly reports missing historical shipping and payment records', () => {
    expect(describeOrderDetail(order)).toMatchObject({
      shippingLabel: 'Yöntem kaydedilmemiş · Bedel kaydedilmemiş',
      paymentLabel: 'Ödeme kaydı yok',
    });
  });

  it('labels a persisted zero shipping charge as free', () => {
    expect(describeOrderDetail({ ...order, shippingMethod: 'STANDARD', shippingAmount: 0 }).shippingLabel)
      .toBe('Standart · Ücretsiz');
  });
});
