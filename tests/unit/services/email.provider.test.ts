import { describe, it, expect } from 'vitest';
import { ResendEmailProvider } from '@/lib/email/resend/resend.email.provider';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

describe('ResendEmailProvider', () => {
  const sampleOrder: OrderEntity = {
    id: 'ord_test_998877',
    userId: 'u123',
    status: 'PROCESSING',
    totalAmount: 149900,
    discountAmount: 0,
    shippingCarrier: 'Yurtiçi Kargo',
    trackingNumber: '123456789012',
    createdAt: new Date(),
    updatedAt: new Date(),
    items: [
      {
        id: 'oi_1',
        orderId: 'ord_test_998877',
        variantId: 'var_1',
        quantity: 2,
        unitPrice: 74950,
        variant: {
          id: 'var_1',
          productId: 'p1',
          color: 'Siyah',
          size: 'M',
          sku: 'OXF-BLK-M',
          product: {
            id: 'p1',
            name: 'Oxford Gömlek',
            basePrice: 74950,
            categoryId: 'cat_1',
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null,
            description: 'Klasik pamuklu gömlek',
          },
        },
      },
    ],
  };

  it('generates and mock-dispatches order confirmation email without error', async () => {
    const provider = new ResendEmailProvider(); // empty apiKey triggers mock dispatch
    const result = await provider.sendOrderConfirmation({
      to: 'customer@example.com',
      order: sampleOrder,
      customerName: 'Ahmet Yılmaz',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toMatch(/^msg_mock_/);
  });

  it('generates and mock-dispatches shipping update email with carrier tracking URL', async () => {
    const provider = new ResendEmailProvider();
    const result = await provider.sendShippingUpdate({
      to: 'customer@example.com',
      order: sampleOrder,
      carrier: 'Yurtiçi Kargo',
      trackingNumber: '123456789012',
      customerName: 'Ahmet Yılmaz',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toMatch(/^msg_mock_/);
  });

  it('generates and mock-dispatches password reset email', async () => {
    const provider = new ResendEmailProvider();
    const result = await provider.sendPasswordReset({
      to: 'customer@example.com',
      resetUrl: 'https://sbgiyim.com/reset-password?code=xyz123',
      customerName: 'Ahmet Yılmaz',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toMatch(/^msg_mock_/);
  });

  it('generates and mock-dispatches order cancellation email', async () => {
    const provider = new ResendEmailProvider();
    const result = await provider.sendOrderCancellation({
      to: 'customer@example.com',
      order: sampleOrder,
      customerName: 'Ahmet Yılmaz',
      reason: 'Zaman aşımı',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toMatch(/^msg_mock_/);
  });

  it('generates and mock-dispatches order refund email', async () => {
    const provider = new ResendEmailProvider();
    const result = await provider.sendOrderRefund({
      to: 'customer@example.com',
      order: sampleOrder,
      refundAmount: sampleOrder.totalAmount,
      customerName: 'Ahmet Yılmaz',
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toMatch(/^msg_mock_/);
  });
});
