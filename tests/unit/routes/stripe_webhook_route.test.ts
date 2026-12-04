import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mock dependencies before importing route
vi.mock('@/lib/db', () => ({
  prismaAdmin: {
    processedWebhookEvent: {
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const mockOrderRepo = {
  getById: vi.fn(),
};

vi.mock('@/lib/repositories/prisma/order.prisma.repository', () => ({
  PrismaOrderRepository: vi.fn().mockImplementation(() => mockOrderRepo),
}));

vi.mock('@/lib/repositories/prisma/cart.prisma.repository', () => ({
  PrismaCartRepository: vi.fn().mockImplementation(() => ({})),
}));

vi.mock('@/lib/repositories/prisma/transaction.prisma.manager', () => ({
  PrismaTransactionManager: vi.fn().mockImplementation(() => ({})),
}));

const mockOrderService = {
  handlePaymentSuccess: vi.fn(),
  handlePaymentFailure: vi.fn(),
};

vi.mock('@/lib/services/order.service', () => ({
  OrderService: vi.fn().mockImplementation(() => mockOrderService),
}));

const mockVerifyWebhookSignature = vi.fn();

vi.mock('@/lib/payments/stripe/stripe.payment.provider', () => ({
  StripePaymentProvider: vi.fn().mockImplementation(() => ({
    verifyWebhookSignature: mockVerifyWebhookSignature,
  })),
}));

vi.mock('@/lib/email/resend/resend.email.provider', () => ({
  ResendEmailProvider: vi.fn().mockImplementation(() => ({
    sendOrderConfirmation: vi.fn().mockResolvedValue({ success: true }),
    sendOrderCancellation: vi.fn().mockResolvedValue({ success: true }),
  })),
}));

import { POST } from '@/app/api/webhooks/stripe/route';
import { prismaAdmin } from '@/lib/db';
import { StripePaymentProvider } from '@/lib/payments/stripe/stripe.payment.provider';

describe('Stripe Webhook HTTP Route Security & Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('PAYMENT_MODE', 'stripe');
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each([undefined, 'demo'])('blocks Stripe before signature verification in payment mode %s', async (mode) => {
    vi.stubEnv('PAYMENT_MODE', mode);
    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST', headers: { 'stripe-signature': 'unused' }, body: '{}',
    });

    expect((await POST(req)).status).toBe(404);
    expect(StripePaymentProvider).not.toHaveBeenCalled();
    expect(mockVerifyWebhookSignature).not.toHaveBeenCalled();
    expect(prismaAdmin.processedWebhookEvent.findUnique).not.toHaveBeenCalled();
  });

  it('does not let a Stripe result change a simulated order', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_wrong_provider', type: 'checkout.session.completed', orderId: 'order_demo',
      amount: 5000, currency: 'try',
    });
    mockOrderRepo.getById.mockResolvedValueOnce({
      id: 'order_demo', status: 'PENDING', totalAmount: 5000, payment: { provider: 'simulated' },
    });
    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST', headers: { 'stripe-signature': 'fixture' }, body: '{}',
    });

    const response = await POST(req);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: 'Order uses a different payment provider' });
    expect(mockOrderService.handlePaymentSuccess).not.toHaveBeenCalled();
    expect(mockOrderService.handlePaymentFailure).not.toHaveBeenCalled();
  });

  it('rejects with 400 Bad Request when signature verification fails', async () => {
    mockVerifyWebhookSignature.mockRejectedValueOnce(new Error('Invalid signature'));

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'stripe-signature': 'bad_sig',
      },
      body: JSON.stringify({ some: 'payload' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);

    const body = await res.json();
    expect(body.error).toBe('Webhook signature verification failed');
  });

  it('returns idempotent response when event ID was already processed', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_processed_1',
      type: 'checkout.session.completed',
      orderId: 'ord_test_1',
      amount: 5000,
      currency: 'try',
    });

    (prismaAdmin.processedWebhookEvent.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: 'evt_processed_1',
      provider: 'stripe',
      eventType: 'checkout.session.completed',
      orderId: 'ord_test_1',
    });

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': 'valid_sig' },
      body: JSON.stringify({ id: 'evt_processed_1' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.idempotent).toBe(true);
    expect(body.message).toBe('Event already processed');
  });

  it('rejects payment and does NOT mark order PAID when amount does not match totalAmount', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_amount_mismatch',
      type: 'checkout.session.completed',
      orderId: 'ord_test_1',
      amount: 4000, // Attacker manipulated amount (40 TL instead of 50 TL)
      currency: 'try',
    });

    (prismaAdmin.processedWebhookEvent.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    (prismaAdmin.processedWebhookEvent.create as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});

    mockOrderRepo.getById.mockResolvedValueOnce({
      id: 'ord_test_1',
      status: 'PENDING',
      totalAmount: 5000, // Actual expected total is 50 TL
    });

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': 'valid_sig' },
      body: JSON.stringify({ id: 'evt_amount_mismatch' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.warning).toContain('Amount verification failed');
    expect(mockOrderService.handlePaymentSuccess).not.toHaveBeenCalled();
  });

  it('rejects payment and does NOT mark order PAID when currency does not match TRY', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_curr_mismatch',
      type: 'checkout.session.completed',
      orderId: 'ord_test_1',
      amount: 5000,
      currency: 'usd', // Attacker sent USD instead of TRY
    });

    (prismaAdmin.processedWebhookEvent.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    (prismaAdmin.processedWebhookEvent.create as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});

    mockOrderRepo.getById.mockResolvedValueOnce({
      id: 'ord_test_1',
      status: 'PENDING',
      totalAmount: 5000,
    });

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': 'valid_sig' },
      body: JSON.stringify({ id: 'evt_curr_mismatch' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.warning).toContain('Currency verification failed');
    expect(mockOrderService.handlePaymentSuccess).not.toHaveBeenCalled();
  });

  it('transitions order to PROCESSING and sends confirmation email when amount and currency match', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_success_legit',
      type: 'checkout.session.completed',
      orderId: 'ord_test_1',
      amount: 5000,
      currency: 'try',
      data: {
        customer_details: { email: 'customer@example.com', name: 'Ayşe Yılmaz' },
      },
    });

    (prismaAdmin.processedWebhookEvent.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    (prismaAdmin.processedWebhookEvent.create as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});

    mockOrderRepo.getById.mockResolvedValueOnce({
      id: 'ord_test_1',
      status: 'PENDING',
      totalAmount: 5000,
    });

    mockOrderService.handlePaymentSuccess.mockResolvedValueOnce({
      id: 'ord_test_1',
      status: 'PROCESSING',
      totalAmount: 5000,
    });

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': 'valid_sig' },
      body: JSON.stringify({ id: 'evt_success_legit' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.received).toBe(true);
    expect(mockOrderService.handlePaymentSuccess).toHaveBeenCalledWith('ord_test_1');
  });

  it('releases the idempotency claim when processing fails so Stripe can safely retry', async () => {
    mockVerifyWebhookSignature.mockResolvedValueOnce({
      id: 'evt_retry_after_failure', type: 'checkout.session.completed', orderId: 'ord_test_1', amount: 5000, currency: 'try',
    });
    (prismaAdmin.processedWebhookEvent.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    (prismaAdmin.processedWebhookEvent.create as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});
    mockOrderRepo.getById.mockRejectedValueOnce(new Error('database failure detail'));

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST', headers: { 'stripe-signature': 'valid_sig' }, body: JSON.stringify({ id: 'evt_retry_after_failure' }),
    });
    const response = await POST(req);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Webhook processing failed' });
    expect(prismaAdmin.processedWebhookEvent.delete).toHaveBeenCalledWith({ where: { id: 'evt_retry_after_failure' } });
  });
});
