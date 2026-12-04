import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICouponRepository } from '../interfaces/coupon.repository.interface';
import type { CouponEntity } from '../interfaces/types';
import { CouponLimitReachedError, CouponAlreadyUsedError } from '../../errors';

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

  /**
   * Atomically decrements coupon usage count, clamped to 0.
   */
  async decrementUsage(id: string): Promise<void> {
    await this.db.$executeRaw`
      UPDATE coupons
      SET used_count = GREATEST(0, used_count - 1)
      WHERE id = ${id}
    `;
  }

  /**
   * Records a user's coupon redemption in the coupon_usages table.
   * Enforces single redemption per user via UNIQUE(coupon_id, user_id).
   * Throws CouponAlreadyUsedError if unique constraint violation occurs.
   */
  async recordUsage(couponId: string, userId: string, orderId?: string | null): Promise<void> {
    try {
      await this.db.couponUsage.create({
        data: {
          couponId,
          userId,
          orderId: orderId ?? null,
        },
      });
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code: string }).code === 'P2002'
      ) {
        const coupon = await this.getById(couponId);
        throw new CouponAlreadyUsedError(coupon?.code ?? couponId);
      }
      throw err;
    }
  }

  /**
   * Removes only the coupon redemption reserved by the cancelled order.
   */
  async deleteUsage(couponId: string, userId: string, orderId: string): Promise<number> {
    const deleted = await this.db.couponUsage.deleteMany({
      where: {
        couponId,
        userId,
        orderId,
      },
    });
    return deleted.count;
  }

  /**
   * Fast pre-check to verify if a user has already redeemed a coupon.
   */
  async hasUserUsed(couponId: string, userId: string): Promise<boolean> {
    const count = await this.db.couponUsage.count({
      where: {
        couponId,
        userId,
      },
    });
    return count > 0;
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
