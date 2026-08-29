'use server';

import { prisma } from '../db';
import { PrismaCouponRepository } from '../repositories/prisma/coupon.prisma.repository';
import { CouponService, type CouponValidationResult } from '../services/coupon.service';
import type { ValidateCouponInput } from '../validations/coupon.validation';

export async function validateCouponAction(
  data: ValidateCouponInput,
): Promise<CouponValidationResult> {
  try {
    const couponRepo = new PrismaCouponRepository(prisma);
    const couponService = new CouponService(couponRepo);

    return await couponService.validateAndCalculateDiscount(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Kupon doğrulanamadı.';
    return {
      valid: false,
      discountAmount: 0,
      finalTotal: data.subtotalAmount,
      error: message,
    };
  }
}
