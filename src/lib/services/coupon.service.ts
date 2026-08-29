import type { ICouponRepository } from '../repositories/interfaces/coupon.repository.interface';
import type { CouponEntity } from '../repositories/interfaces/types';
import {
  validateCouponSchema,
  createCouponSchema,
  type ValidateCouponInput,
  type CreateCouponInput,
} from '../validations/coupon.validation';
import { validate } from '../validations';

export class CouponValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CouponValidationError';
  }
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: CouponEntity;
  discountAmount: number; // in kuruş
  finalTotal: number; // in kuruş
  error?: string;
}

/**
 * Coupon & Promotion Business Logic Service
 */
export class CouponService {
  constructor(private readonly couponRepo: ICouponRepository) {}

  /**
   * Validates a coupon code against a purchase subtotal and computes the discount amount.
   */
  async validateAndCalculateDiscount(input: ValidateCouponInput): Promise<CouponValidationResult> {
    const validated = validate(validateCouponSchema, input);
    const coupon = await this.couponRepo.findByCode(validated.code);

    if (!coupon || !coupon.isActive) {
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: validated.subtotalAmount,
        error: 'Geçersiz veya süresi dolmuş indirim kuponu.',
      };
    }

    // Expiry check
    if (coupon.expiresAt && new Date() > new Date(coupon.expiresAt)) {
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: validated.subtotalAmount,
        error: 'Bu kupon kodunun kullanım süresi dolmuştur.',
      };
    }

    // Usage limit check
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: validated.subtotalAmount,
        error: 'Bu kupon maksimum kullanım limitine ulaşmıştır.',
      };
    }

    // Minimum order amount check
    if (validated.subtotalAmount < coupon.minOrderAmount) {
      const minTL = (coupon.minOrderAmount / 100).toLocaleString('tr-TR', {
        style: 'currency',
        currency: 'TRY',
      });
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: validated.subtotalAmount,
        error: `Bu kupon en az ${minTL} tutarındaki sepetlerde geçerlidir.`,
      };
    }

    // Calculate discount
    let discountAmount = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discountAmount = Math.round((validated.subtotalAmount * coupon.discountValue) / 100);
    } else {
      discountAmount = coupon.discountValue;
    }

    // Clamp discount so total does not drop below 0
    discountAmount = Math.min(discountAmount, validated.subtotalAmount);
    const finalTotal = Math.max(0, validated.subtotalAmount - discountAmount);

    return {
      valid: true,
      coupon,
      discountAmount,
      finalTotal,
    };
  }

  /**
   * Creates a new promotional coupon.
   */
  async createCoupon(input: CreateCouponInput): Promise<CouponEntity> {
    const validated = validate(createCouponSchema, input);
    return this.couponRepo.create({
      code: validated.code,
      discountType: validated.discountType,
      discountValue: validated.discountValue,
      minOrderAmount: validated.minOrderAmount ?? 0,
      expiresAt: validated.expiresAt ?? null,
      usageLimit: validated.usageLimit ?? null,
      isActive: validated.isActive ?? true,
    });
  }

  /**
   * Lists all coupons for the admin panel.
   */
  async listAllCoupons(): Promise<CouponEntity[]> {
    return this.couponRepo.listAll();
  }

  /**
   * Toggles coupon active status.
   */
  async toggleCouponActive(id: string, isActive: boolean): Promise<CouponEntity> {
    return this.couponRepo.toggleActive(id, isActive);
  }

  /**
   * Deletes a coupon.
   */
  async deleteCoupon(id: string): Promise<void> {
    await this.couponRepo.delete(id);
  }
}
