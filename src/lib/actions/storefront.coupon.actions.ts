'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { prismaAdmin } from '../db';
import { PrismaCouponRepository } from '../repositories/prisma/coupon.prisma.repository';
import { CouponService, type CouponValidationResult } from '../services/coupon.service';
import type { ValidateCouponInput } from '../validations/coupon.validation';
import { checkRateLimitAsync, RATE_LIMIT_UNAVAILABLE } from '../security/rate-limiter';

export async function validateCouponAction(
  data: ValidateCouponInput,
): Promise<CouponValidationResult> {
  try {
    // Rate Limiting: max 10 coupon validation attempts per minute
    const normalizedCode = (data.code ?? '').trim().toUpperCase();
    const rateCheck = await checkRateLimitAsync(`coupon_val:${normalizedCode}`, 10, 60000);
    if (!rateCheck.success) {
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: data.subtotalAmount,
        error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla kupon denemesi yapıldı. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
      };
    }

    const couponRepo = new PrismaCouponRepository(prismaAdmin);
    const couponService = new CouponService(couponRepo);

    return await couponService.validateAndCalculateDiscount(data);
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Kupon doğrulanamadı.');
    return {
      valid: false,
      discountAmount: 0,
      finalTotal: data.subtotalAmount,
      error: message,
    };
  }
}
