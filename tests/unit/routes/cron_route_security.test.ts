import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetPendingExpired = vi.fn();
const mockHandlePaymentFailure = vi.fn();

vi.mock('@/lib/db', () => ({
  prismaAdmin: {},
}));

vi.mock('@/lib/repositories/prisma/order.prisma.repository', () => ({
  PrismaOrderRepository: vi.fn().mockImplementation(() => ({
    getPendingExpired: mockGetPendingExpired,
  })),
}));

vi.mock('@/lib/repositories/prisma/cart.prisma.repository', () => ({
  PrismaCartRepository: vi.fn().mockImplementation(() => ({})),
}));

vi.mock('@/lib/repositories/prisma/transaction.prisma.manager', () => ({
  PrismaTransactionManager: vi.fn().mockImplementation(() => ({})),
}));

vi.mock('@/lib/services/order.service', () => ({
  OrderService: vi.fn().mockImplementation(() => ({
    handlePaymentFailure: mockHandlePaymentFailure,
  })),
}));

import { GET } from '@/app/api/cron/expire-pending-orders/route';

describe('Cron Route Security & Fail-Closed Guard', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('strictly rejects with 401 Unauthorized when CRON_SECRET is not configured (fail-closed)', async () => {
    delete process.env['CRON_SECRET'];

    const req = new NextRequest('http://localhost:3000/api/cron/expire-pending-orders', {
      method: 'GET',
    });

    const res = await GET(req);
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.error).toContain('Unauthorized');
  });

  it('rejects with 401 when CRON_SECRET is set but authorization header is missing', async () => {
    process.env['CRON_SECRET'] = 'test-cron-secret-12345';

    const req = new NextRequest('http://localhost:3000/api/cron/expire-pending-orders', {
      method: 'GET',
    });

    const res = await GET(req);
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.error).toContain('Unauthorized');
  });

  it('rejects with 401 when authorization header contains invalid bearer token', async () => {
    process.env['CRON_SECRET'] = 'test-cron-secret-12345';

    const req = new NextRequest('http://localhost:3000/api/cron/expire-pending-orders', {
      method: 'GET',
      headers: {
        authorization: 'Bearer wrong-forged-token',
      },
    });

    const res = await GET(req);
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.error).toContain('Unauthorized');
  });

  it('accepts and executes successfully with HTTP 200 when authorization header matches valid CRON_SECRET', async () => {
    const validSecret = 'valid-super-secure-cron-secret-2026';
    process.env['CRON_SECRET'] = validSecret;

    mockGetPendingExpired.mockResolvedValueOnce([
      { id: 'stale_order_1' },
      { id: 'stale_order_2' },
    ]);

    mockHandlePaymentFailure
      .mockResolvedValueOnce({ id: 'stale_order_1', status: 'CANCELLED' })
      .mockResolvedValueOnce({ id: 'stale_order_2', status: 'CANCELLED' });

    const req = new NextRequest('http://localhost:3000/api/cron/expire-pending-orders', {
      method: 'GET',
      headers: {
        authorization: `Bearer ${validSecret}`,
      },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.scannedCount).toBe(2);
    expect(body.cancelledCount).toBe(2);
    expect(mockGetPendingExpired).toHaveBeenCalledTimes(1);
    expect(mockHandlePaymentFailure).toHaveBeenCalledTimes(2);
  });
});
