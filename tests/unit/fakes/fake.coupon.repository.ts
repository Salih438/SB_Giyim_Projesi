import type { ICouponRepository } from '@/lib/repositories/interfaces/coupon.repository.interface';
import type { CouponEntity } from '@/lib/repositories/interfaces/types';

export class FakeCouponRepository implements ICouponRepository {
  public coupons: CouponEntity[] = [];
  public usages: Array<{ id: string; couponId: string; userId: string; orderId?: string | null; createdAt: Date }> = [];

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

  async decrementUsage(id: string): Promise<void> {
    const coupon = this.coupons.find((c) => c.id === id);
    if (coupon) {
      coupon.usedCount = Math.max(0, coupon.usedCount - 1);
    }
  }

  async recordUsage(couponId: string, userId: string, orderId?: string | null): Promise<void> {
    const existing = this.usages.find((u) => u.couponId === couponId && u.userId === userId);
    if (existing) {
      const { CouponAlreadyUsedError } = await import('@/lib/errors');
      const coupon = await this.getById(couponId);
      throw new CouponAlreadyUsedError(coupon?.code ?? couponId);
    }

    this.usages.push({
      id: `usg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      couponId,
      userId,
      orderId: orderId ?? null,
      createdAt: new Date(),
    });
  }

  async deleteUsage(couponId: string, userId: string, orderId: string): Promise<number> {
    const count = this.usages.length;
    this.usages = this.usages.filter((usage) =>
      !(usage.couponId === couponId && usage.userId === userId && usage.orderId === orderId));
    return count - this.usages.length;
  }

  async hasUserUsed(couponId: string, userId: string): Promise<boolean> {
    return this.usages.some((u) => u.couponId === couponId && u.userId === userId);
  }

  async toggleActive(id: string, isActive: boolean): Promise<CouponEntity> {
    const coupon = this.coupons.find((c) => c.id === id);
    if (!coupon) throw new Error('Coupon not found');
    coupon.isActive = isActive;
    return coupon;
  }

  async delete(id: string): Promise<void> {
    this.coupons = this.coupons.filter((c) => c.id !== id);
    this.usages = this.usages.filter((u) => u.couponId !== id);
  }

  async listAll(): Promise<CouponEntity[]> {
    return [...this.coupons];
  }
}
