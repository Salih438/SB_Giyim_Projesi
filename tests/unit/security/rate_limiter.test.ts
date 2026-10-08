import { describe, it, expect, beforeEach, vi } from 'vitest';
import { checkRateLimitAsync, checkRateLimit } from '@/lib/security/rate-limiter';
import { validateCouponAction } from '@/lib/actions/storefront.coupon.actions';

// Mock dependencies for validateCouponAction
vi.mock('@/lib/db', () => ({
  prismaAdmin: {},
}));

vi.mock('@/lib/repositories/prisma/coupon.prisma.repository', () => ({
  PrismaCouponRepository: vi.fn().mockImplementation(() => ({})),
}));

const mockValidateAndCalculate = vi.fn().mockResolvedValue({
  valid: true,
  discountAmount: 10,
  finalTotal: 90,
});

vi.mock('@/lib/services/coupon.service', () => ({
  CouponService: vi.fn().mockImplementation(() => ({
    validateAndCalculateDiscount: mockValidateAndCalculate,
  })),
}));

describe('Security: Rate Limiter & Action Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Core Sliding Window Rate Limiter', () => {
    it('allows requests within limit and rejects requests exceeding limit', async () => {
      const key = `test_limit_${Date.now()}_${Math.random()}`;
      const limit = 3;
      const windowMs = 60000;

      // First 3 requests should pass
      for (let i = 0; i < limit; i++) {
        const result = await checkRateLimitAsync(key, limit, windowMs);
        expect(result.success).toBe(true);
        expect(result.remaining).toBe(limit - (i + 1));
      }

      // 4th request must be rejected
      const rejectedResult = await checkRateLimitAsync(key, limit, windowMs);
      expect(rejectedResult.success).toBe(false);
      expect(rejectedResult.remaining).toBe(0);
      expect(rejectedResult.reset).toBeGreaterThan(0);
    });

    it('isolates different keys independently', () => {
      const keyA = `user_a_${Date.now()}`;
      const keyB = `user_b_${Date.now()}`;

      // Fill keyA to limit
      for (let i = 0; i < 2; i++) {
        checkRateLimit(keyA, 2, 60000);
      }
      expect(checkRateLimit(keyA, 2, 60000).success).toBe(false);

      // keyB should still be completely fresh
      const resultB = checkRateLimit(keyB, 2, 60000);
      expect(resultB.success).toBe(true);
      expect(resultB.remaining).toBe(1);
    });
  });

  describe('validateCouponAction Rate Limiting', () => {
    it('blocks coupon enumeration after 10 attempts for the same code', async () => {
      const code = `TESTCODE_${Date.now()}`;

      // 10 attempts
      for (let i = 0; i < 10; i++) {
        const res = await validateCouponAction({ code, subtotalAmount: 100 });
        expect(res.valid).toBe(true);
      }
      expect(mockValidateAndCalculate).toHaveBeenCalledTimes(10);

      // 11th attempt must fail-closed with rate limit error
      const rateLimitedRes = await validateCouponAction({ code, subtotalAmount: 100 });
      expect(rateLimitedRes.valid).toBe(false);
      expect(rateLimitedRes.error).toContain('Çok fazla kupon denemesi yapıldı');
      // Should not have called CouponService on 11th attempt
      expect(mockValidateAndCalculate).toHaveBeenCalledTimes(10);
    });
  });
});
