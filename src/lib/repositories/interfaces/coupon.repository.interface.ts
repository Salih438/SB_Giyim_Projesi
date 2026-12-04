import type { CouponEntity } from './types';

export interface ICouponRepository {
  getById(id: string): Promise<CouponEntity | null>;
  findByCode(code: string): Promise<CouponEntity | null>;
  create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity>;
  incrementUsage(id: string): Promise<void>;
  decrementUsage(id: string): Promise<void>;
  recordUsage(couponId: string, userId: string, orderId?: string | null): Promise<void>;
  deleteUsage(couponId: string, userId: string, orderId: string): Promise<number>;
  hasUserUsed(couponId: string, userId: string): Promise<boolean>;
  toggleActive(id: string, isActive: boolean): Promise<CouponEntity>;
  delete(id: string): Promise<void>;
  listAll(): Promise<CouponEntity[]>;
}
