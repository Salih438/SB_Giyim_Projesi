import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICouponRepository } from '../interfaces/coupon.repository.interface';
import type { CouponEntity } from '../interfaces/types';
import { CouponLimitReachedError } from '../../errors';

export class PrismaCouponRepository extends BasePrismaRepository implements ICouponRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getById(id: string): Promise<CouponEntity | null> {
    return this.db.coupon.findUnique({
      where: { id },
    });
  }

  async findByCode(code: string): Promise<CouponEntity | null> {
    return this.db.coupon.findFirst({
      where: {
        code: {
          equals: code.trim(),
          mode: 'insensitive',
        },
      },
    });
  }

  async create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity> {
    return this.db.coupon.create({
      data: {
        code: data.code.toUpperCase().trim(),
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount,
        expiresAt: data.expiresAt,
        usageLimit: data.usageLimit,
        isActive: data.isActive,
      },
    });
  }

  /**
   * Atomically increments coupon usage if usage_limit is null or used_count < usage_limit.
   * Throws CouponLimitReachedError if the conditional update matches 0 rows.
   */
  async incrementUsage(id: string): Promise<void> {
    const count = await this.db.$executeRaw`
      UPDATE coupons
      SET used_count = used_count + 1
      WHERE id = ${id} AND (usage_limit IS NULL OR used_count < usage_limit)
    `;

    if (count === 0) {
      const coupon = await this.db.coupon.findUnique({ where: { id } });
      throw new CouponLimitReachedError(coupon?.code ?? id);
    }
  }

  async toggleActive(id: string, isActive: boolean): Promise<CouponEntity> {
    return this.db.coupon.update({
      where: { id },
      data: { isActive },
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.coupon.delete({
      where: { id },
    });
  }

  async listAll(): Promise<CouponEntity[]> {
    return this.db.coupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
