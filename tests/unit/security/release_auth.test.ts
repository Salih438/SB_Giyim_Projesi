// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/auth/callback/route';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { customerForgotPasswordAction, customerRegisterAction } from '@/lib/actions/storefront.auth.actions';
import { checkRateLimitAsync, rateLimitBucketKey } from '@/lib/security/rate-limiter';

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  exchangeCodeForSession: vi.fn(),
  mergeCart: vi.fn(),
  query: vi.fn(),
  requestHost: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ prismaAdmin: { $queryRaw: mocks.query } }));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseServerClient: async () => ({ auth: mocks }) }));
vi.mock('@/lib/cart/cart-session', () => ({ getActiveCartContext: mocks.mergeCart }));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: mocks.requestHost() ?? '' }) }));

const preview = 'sb-giyim-branch-example.vercel.app';

function registration() {
  const form = new FormData();
  form.set('email', 'confirmation@example.com');
  form.set('password', 'local-test-password');
  form.set('confirmPassword', 'local-test-password');
  return form;
}

describe('Release authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_URL', preview);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://production.example/');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://canonical.example/');
    mocks.requestHost.mockReturnValue(preview);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('uses the preview deployment for registration and password reset', async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    expect(await customerRegisterAction(registration())).toMatchObject({ success: true, requireVerification: true });
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({
      options: { emailRedirectTo: `https://${preview}/auth/callback?next=/account/orders` },
    }));
    expect(await customerForgotPasswordAction(registration())).toMatchObject({ success: true });
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith('confirmation@example.com', {
      redirectTo: `https://${preview}/auth/callback?next=/account/reset-password`,
    });
  });

  it('preserves the preview origin on callback and emits a generic message for expired links', async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
    const callback = await GET(new NextRequest(`https://${preview}/auth/callback?code=fixture&next=/account/reset-password`));
    expect(callback.headers.get('location')).toBe(`https://${preview}/account/reset-password`);
    expect(mocks.mergeCart).toHaveBeenCalled();

    const expired = await GET(new NextRequest(`https://${preview}/auth/callback?error=expired`));
    const target = new URL(expired.headers.get('location')!);
    expect(target.origin).toBe(`https://${preview}`);
    expect(target.pathname).toBe('/login');
    expect(target.searchParams.get('error')).toBe('Doğrulama bağlantısı geçersiz veya süresi dolmuş.');
  });

  it('returns to the trusted branch alias when it owns the browser session', async () => {
    const branch = 'sb-giyim-git-release-example.vercel.app';
    vi.stubEnv('VERCEL_BRANCH_URL', branch);
    mocks.requestHost.mockReturnValue(branch);
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    await customerForgotPasswordAction(registration());
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith('confirmation@example.com', {
      redirectTo: `https://${branch}/auth/callback?next=/account/reset-password`,
    });
  });

  it('keeps a production-built preview out of robots and sitemap', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
    await expect(sitemap()).resolves.toEqual([]);
  });

  it('does not send registration or recovery links to production when preview is missing its origin', async () => {
    vi.stubEnv('VERCEL_URL', undefined);
    vi.stubEnv('VERCEL_BRANCH_URL', undefined);
    expect(await customerRegisterAction(registration())).toMatchObject({ success: false });
    expect(await customerForgotPasswordAction(registration())).toMatchObject({ success: false });
    expect(mocks.signUp).not.toHaveBeenCalled();
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it('uses a hashed shared budget and fails closed for protected production actions', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const identifier = 'register:confirmation@example.com';
    mocks.query.mockResolvedValueOnce([{ count: 6, reset: 20 }]);
    expect(await checkRateLimitAsync(identifier, 5)).toEqual({ success: false, limit: 5, remaining: 0, reset: 20 });
    expect(mocks.query.mock.calls[0]?.slice(1)).toContain(rateLimitBucketKey(identifier));
    expect(mocks.query.mock.calls[0]?.slice(1)).not.toContain(identifier);

    const logger = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.query.mockRejectedValue(new Error('Fixture shared store unavailable'));
    expect(await customerRegisterAction(registration())).toMatchObject({ success: false, error: expect.stringContaining('kullanılamıyor') });
    expect(await customerForgotPasswordAction(registration())).toMatchObject({ success: false, error: expect.stringContaining('kullanılamıyor') });
    expect(mocks.signUp).not.toHaveBeenCalled();
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(logger.mock.calls).toEqual(Array.from({ length: 2 }, () => ['[RateLimiter] Shared request budget unavailable']));
  });
});
