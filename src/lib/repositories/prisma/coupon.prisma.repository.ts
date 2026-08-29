import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICouponRepository } from '../interfaces/coupon.repository.interface';
import type { CouponEntity } from '../interfaces/types';

export class PrismaCouponRepository extends BasePrismaRepository implements ICouponRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getById(id: string): Promise<CouponEntity | null> {
    const couponTable = (this.db as unknown as {
      coupon: {
        findUnique: (args: unknown) => Promise<CouponEntity | null>;
      };
    }).coupon;

    return couponTable.findUnique({
      where: { id },
    });
  }

  async findByCode(code: string): Promise<CouponEntity | null> {
    const couponTable = (this.db as unknown as {
      coupon: {
        findFirst: (args: unknown) => Promise<CouponEntity | null>;
      };
    }).coupon;

    const coupon = await couponTable.findFirst({
      where: {
        code: {
          equals: code.trim(),
          mode: 'insensitive',
        },
      },
    });

    return coupon;
  }

  async create(data: Omit<CouponEntity, 'id' | 'createdAt' | 'updatedAt' | 'usedCount'>): Promise<CouponEntity> {
    const couponTable = (this.db as unknown as {
      coupon: {
        create: (args: unknown) => Promise<CouponEntity>;
      };
    }).coupon;

    const created = await couponTable.create({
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

    return created;
  }

  async incrementUsage(id: string): Promise<void> {
    const couponTable = (this.db as unknown as {
      coupon: {
        update: (args: unknown) => Promise<unknown>;
      };
    }).coupon;

    await couponTable.update({
      where: { id },
      data: {
        usedCount: { increment: 1 },
      },
    });
  }

  async toggleActive(id: string, isActive: boolean): Promise<CouponEntity> {
    const couponTable = (this.db as unknown as {
      coupon: {
        update: (args: unknown) => Promise<CouponEntity>;
      };
    }).coupon;

    return couponTable.update({
      where: { id },
      data: { isActive },
    });
  }

  async delete(id: string): Promise<void> {
    const couponTable = (this.db as unknown as {
      coupon: {
        delete: (args: unknown) => Promise<unknown>;
      };
    }).coupon;

    await couponTable.delete({
      where: { id },
    });
  }

  async listAll(): Promise<CouponEntity[]> {
    const couponTable = (this.db as unknown as {
      coupon: {
        findMany: (args: unknown) => Promise<CouponEntity[]>;
      };
    }).coupon;

    return couponTable.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
