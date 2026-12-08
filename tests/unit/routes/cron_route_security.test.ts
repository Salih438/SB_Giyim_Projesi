import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/cron/expire-pending-orders/route';

const { findExpired, expire, prune } = vi.hoisted(() => ({ findExpired: vi.fn(), expire: vi.fn(), prune: vi.fn() }));
vi.mock('@/lib/services/payment/demo-checkout.server', () => ({
  createDemoCheckoutService: () => ({ findExpired, expire }),
}));
vi.mock('@/lib/security/rate-limiter', () => ({ pruneExpiredRateLimits: prune }));

const fixtureSecret = 'fixture-cron-secret';
const requestFor = (authorization?: string) => new NextRequest('http://localhost/api/cron/expire-pending-orders', {
  headers: authorization ? { authorization } : undefined,
});

describe('Cron Route Security & Fail-Closed Guard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('PAYMENT_MODE', 'demo');
    vi.stubEnv('CRON_SECRET', fixtureSecret);
    prune.mockResolvedValue(true);
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each([
    [undefined, `Bearer ${fixtureSecret}`],
    [fixtureSecret, undefined],
    [fixtureSecret, 'Bearer wrong-fixture'],
  ])('rejects an incomplete or invalid cron authorization', async (secret, authorization) => {
    vi.stubEnv('CRON_SECRET', secret);
    const res = await GET(requestFor(authorization));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: 'Unauthorized' });
    expect(findExpired).not.toHaveBeenCalled();
    expect(expire).not.toHaveBeenCalled();
    expect(prune).not.toHaveBeenCalled();
  });

  it('scans and expires due orders when the authorization matches', async () => {
    findExpired.mockResolvedValueOnce(['stale_order_1', 'stale_order_2']);
    expire.mockResolvedValue(true);
    const res = await GET(requestFor(`Bearer ${fixtureSecret}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, scannedCount: 2, cancelledCount: 2, failedCount: 0, backlog: false, rateLimitsPruned: true });
    expect(findExpired).toHaveBeenCalledTimes(1);
    expect(expire.mock.calls).toEqual([['stale_order_1'], ['stale_order_2']]);
  });

  it('counts only orders cancelled by this run and reports isolated failures', async () => {
    findExpired.mockResolvedValueOnce(['already_closed', 'failed', 'cancelled']);
    expire.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('fixture failure')).mockResolvedValueOnce(true);
    const res = await GET(requestFor(`Bearer ${fixtureSecret}`));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ success: false, scannedCount: 3, cancelledCount: 1, failedCount: 1, backlog: false, rateLimitsPruned: true });
    expect(expire.mock.calls).toEqual([['already_closed'], ['failed'], ['cancelled']]);
  });

  it('continues beyond a full batch and does not repeat orders in the same run', async () => {
    const batch = Array.from({ length: 50 }, (_, index) => `fixture-${index}`);
    findExpired.mockResolvedValueOnce(batch).mockResolvedValueOnce(['next-order']);
    expire.mockResolvedValue(true);
    const res = await GET(requestFor(`Bearer ${fixtureSecret}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ scannedCount: 51, cancelledCount: 51, backlog: false });
    expect(findExpired.mock.calls).toEqual([[[]], [batch]]);
  });
});
