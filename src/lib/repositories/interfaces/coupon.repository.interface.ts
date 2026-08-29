import type { CouponEntity } from './types';

export interface ICouponRepository {
  getById(id: string): Promise<CouponEntity | null>;
  findByCode(code: string): Promise<CouponEntity | null>;
  create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity>;
  incrementUsage(id: string): Promise<void>;
  toggleActive(id: string, isActive: boolean): Promise<CouponEntity>;
  delete(id: string): Promise<void>;
  listAll(): Promise<CouponEntity[]>;
}
