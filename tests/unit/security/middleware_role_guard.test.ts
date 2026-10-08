// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn().mockImplementation(() => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  })),
}));

import { middleware } from '@/middleware';

describe('Edge Middleware Role & Route Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated user from /admin to /admin/login', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });

    const req = new NextRequest('http://localhost:3000/admin/orders');
    const res = await middleware(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toContain('/admin/login');
  });

  it('redirects authenticated CUSTOMER from /admin to homepage /', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'cust_123', email: 'customer@example.com' } },
      error: null,
    });

    mockFrom.mockReturnValueOnce({
      select: vi.fn().mockReturnValueOnce({
        eq: vi.fn().mockReturnValueOnce({
          single: vi.fn().mockResolvedValueOnce({
            data: { role: 'CUSTOMER' },
            error: null,
          }),
        }),
      }),
    });

    const req = new NextRequest('http://localhost:3000/admin/orders');
    const res = await middleware(req);

    expect(res.status).toBe(307);
    const location = res.headers.get('location');
    expect(location).toBe('http://localhost:3000/');
  });

  it('allows authenticated ADMIN to proceed to /admin', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'admin_123', email: 'admin@sbgiyim.com' } },
      error: null,
    });

    mockFrom.mockReturnValueOnce({
      select: vi.fn().mockReturnValueOnce({
        eq: vi.fn().mockReturnValueOnce({
          single: vi.fn().mockResolvedValueOnce({
            data: { role: 'ADMIN' },
            error: null,
          }),
        }),
      }),
    });

    const req = new NextRequest('http://localhost:3000/admin/orders');
    const res = await middleware(req);

    // Status 200 / next() pass-through
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('redirects unauthenticated user from /account to /login', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });

    const req = new NextRequest('http://localhost:3000/account/orders');
    const res = await middleware(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toContain('/login');
  });
});
