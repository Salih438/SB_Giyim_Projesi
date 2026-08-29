import type { CouponEntity } from './types';

export interface ICouponRepository {
  findByCode(code: string): Promise<CouponEntity | null>;
  create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity>;
  incrementUsage(id: string): Promise<void>;
  listAll(): Promise<CouponEntity[]>;
}
