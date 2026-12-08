// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockSignInWithPassword: vi.fn(),
  mockGetUser: vi.fn(),
  mockProfileGetById: vi.fn(),
  mockCouponValidate: vi.fn().mockResolvedValue({
    valid: true,
    discountAmount: 1000,
    finalTotal: 9000,
  }),
  mockCreateReview: vi.fn().mockResolvedValue({ id: 'rev_123' }),
}));

// 1. Mock Next.js navigation and cache
vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

// 2. Mock Supabase Server Client
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue({
    auth: {
      signInWithPassword: mocks.mockSignInWithPassword,
      getUser: mocks.mockGetUser,
      signOut: vi.fn(),
    },
  }),
}));

// 3. Mock Database and Repositories
vi.mock('@/lib/db', () => ({
  prismaAdmin: {},
}));

vi.mock('@/lib/repositories/prisma/profile.prisma.repository', () => ({
  PrismaProfileRepository: vi.fn().mockImplementation(() => ({
    getById: mocks.mockProfileGetById,
  })),
}));

vi.mock('@/lib/repositories/prisma/coupon.prisma.repository', () => ({
  PrismaCouponRepository: vi.fn().mockImplementation(() => ({})),
}));
vi.mock('@/lib/services/coupon.service', () => ({
  CouponService: vi.fn().mockImplementation(() => ({
    validateAndCalculateDiscount: mocks.mockCouponValidate,
  })),
}));

vi.mock('@/lib/repositories/prisma/review.prisma.repository', () => ({
  PrismaReviewRepository: vi.fn().mockImplementation(() => ({})),
}));
vi.mock('@/lib/services/review.service', () => ({
  ReviewService: vi.fn().mockImplementation(() => ({
    createReview: mocks.mockCreateReview,
  })),
}));

import { adminLoginAction } from '@/lib/actions/admin.auth.actions';
import { validateCouponAction } from '@/lib/actions/storefront.coupon.actions';
import { submitProductReviewAction } from '@/lib/actions/storefront.review.actions';

describe('Security: Server Actions Rate Limiting Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('adminLoginAction rate limit guard', () => {
    it('allows 5 attempts and blocks the 6th attempt with rate limit error', async () => {
      const email = `admin_${Date.now()}@sbgiyim.com`;
      mocks.mockSignInWithPassword.mockResolvedValue({
        data: { user: null },
        error: { message: 'Invalid login credentials' },
      });

      // 5 attempts allowed to hit Supabase
      for (let i = 0; i < 5; i++) {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', 'wrong-pass');
        const res = await adminLoginAction(formData);
        expect(res.success).toBe(false);
        expect(res.error).toBe('E-posta veya şifre hatalı.');
      }
      expect(mocks.mockSignInWithPassword).toHaveBeenCalledTimes(5);

      // 6th attempt must be intercepted by rate limiter BEFORE hitting Supabase
      const formData6 = new FormData();
      formData6.append('email', email);
      formData6.append('password', 'wrong-pass');
      const rateLimitedRes = await adminLoginAction(formData6);

      expect(rateLimitedRes.success).toBe(false);
      expect(rateLimitedRes.error).toContain('Çok fazla başarısız giriş denemesi');
      // Supabase signInWithPassword must NOT be called on 6th attempt
      expect(mocks.mockSignInWithPassword).toHaveBeenCalledTimes(5);
    });
  });

  describe('validateCouponAction rate limit guard', () => {
    it('allows 10 coupon checks and blocks the 11th attempt with rate limit error', async () => {
      const code = `PROMO_${Date.now()}`;

      for (let i = 0; i < 10; i++) {
        const res = await validateCouponAction({ code, subtotalAmount: 10000 });
        expect(res.valid).toBe(true);
      }
      expect(mocks.mockCouponValidate).toHaveBeenCalledTimes(10);

      // 11th attempt must be blocked
      const rateLimitedRes = await validateCouponAction({ code, subtotalAmount: 10000 });
      expect(rateLimitedRes.valid).toBe(false);
      expect(rateLimitedRes.error).toContain('Çok fazla kupon denemesi yapıldı');
      expect(mocks.mockCouponValidate).toHaveBeenCalledTimes(10);
    });
  });

  describe('submitProductReviewAction rate limit guard', () => {
    it('allows 5 review submissions and blocks the 6th attempt with rate limit error', async () => {
      const userId = `user_spammer_${Date.now()}`;
      mocks.mockGetUser.mockResolvedValue({
        data: { user: { id: userId, email: 'spammer@example.com' } },
      });

      const reviewInput = {
        productId: 'prod_123',
        rating: 5,
        title: 'Harika',
        comment: 'Çok beğendim kaliteli kumaş.',
      };

      for (let i = 0; i < 5; i++) {
        const res = await submitProductReviewAction(reviewInput);
        expect(res.success).toBe(true);
      }
      expect(mocks.mockCreateReview).toHaveBeenCalledTimes(5);

      // 6th attempt must be blocked
      const rateLimitedRes = await submitProductReviewAction(reviewInput);
      expect(rateLimitedRes.success).toBe(false);
      expect(rateLimitedRes.error).toContain('Çok fazla değerlendirme gönderildi');
      // ReviewService.createReview must NOT be called on 6th attempt
      expect(mocks.mockCreateReview).toHaveBeenCalledTimes(5);
    });
  });
});
