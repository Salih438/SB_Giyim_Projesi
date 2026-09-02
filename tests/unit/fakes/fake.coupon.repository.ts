import type { ICouponRepository } from '@/lib/repositories/interfaces/coupon.repository.interface';
import type { CouponEntity } from '@/lib/repositories/interfaces/types';

export class FakeCouponRepository implements ICouponRepository {
  public coupons: CouponEntity[] = [];

  async getById(id: string): Promise<CouponEntity | null> {
    return this.coupons.find((c) => c.id === id) || null;
  }

  async findByCode(code: string): Promise<CouponEntity | null> {
    return (
      this.coupons.find((c) => c.code.toLowerCase() === code.trim().toLowerCase()) || null
    );
  }

  async create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity> {
    const coupon: CouponEntity = {
      id: `cpn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      code: data.code.toUpperCase(),
      discountType: data.discountType,
      discountValue: data.discountValue,
      minOrderAmount: data.minOrderAmount,
      expiresAt: data.expiresAt,
      usageLimit: data.usageLimit,
      usedCount: 0,
      isActive: data.isActive,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.coupons.push(coupon);
    return coupon;
  }

  async incrementUsage(id: string): Promise<void> {
    const coupon = this.coupons.find((c) => c.id === id);
    if (!coupon) {
      throw new Error(`Coupon not found: ${id}`);
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      const { CouponLimitReachedError } = await import('@/lib/errors');
      throw new CouponLimitReachedError(coupon.code);
    }
    coupon.usedCount += 1;
  }

  async toggleActive(id: string, isActive: boolean): Promise<CouponEntity> {
    const coupon = this.coupons.find((c) => c.id === id);
    if (!coupon) throw new Error('Coupon not found');
    coupon.isActive = isActive;
    return coupon;
  }

  async delete(id: string): Promise<void> {
    this.coupons = this.coupons.filter((c) => c.id !== id);
  }

  async listAll(): Promise<CouponEntity[]> {
    return [...this.coupons];
  }
}
