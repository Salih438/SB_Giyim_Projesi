import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IReviewRepository, CreateReviewData, ReviewWithProductEntity } from '../interfaces/review.repository.interface';
import type { ReviewEntity } from '../interfaces/types';

export class PrismaReviewRepository extends BasePrismaRepository implements IReviewRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async create(data: CreateReviewData): Promise<ReviewEntity> {
    const reviewTable = (this.db as unknown as {
      review: {
        create: (args: unknown) => Promise<ReviewEntity>;
      };
    }).review;

    const created = await reviewTable.create({
      data: {
        productId: data.productId,
        userId: data.userId,
        rating: data.rating,
        title: data.title ?? null,
        comment: data.comment,
        isVerifiedPurchase: data.isVerifiedPurchase ?? false,
        ...(data.images && data.images.length > 0 && {
          images: {
            create: data.images.map((url) => ({ url })),
          },
        }),
      },
      include: {
        profile: true,
        images: true,
      },
    });

    return created;
  }

  async listByProduct(productId: string): Promise<ReviewEntity[]> {
    const reviewTable = (this.db as unknown as {
      review: {
        findMany: (args: unknown) => Promise<ReviewEntity[]>;
      };
    }).review;

    const reviews = await reviewTable.findMany({
      where: { productId },
      include: {
        profile: true,
        images: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return reviews;
  }

  async listAll(): Promise<ReviewWithProductEntity[]> {
    const reviewTable = (this.db as unknown as {
      review: {
        findMany: (args: unknown) => Promise<ReviewWithProductEntity[]>;
      };
    }).review;

    const reviews = await reviewTable.findMany({
      include: {
        profile: true,
        images: true,
        product: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reviews;
  }

  async hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean> {
    const orderItemTable = (this.db as unknown as {
      orderItem: {
        findFirst: (args: unknown) => Promise<unknown>;
      };
    }).orderItem;

    const purchased = await orderItemTable.findFirst({
      where: {
        order: {
          userId,
          status: { in: ['PROCESSING', 'SHIPPED', 'DELIVERED'] },
        },
        variant: {
          productId,
        },
      },
    });

    return Boolean(purchased);
  }

  async listByUser(userId: string): Promise<ReviewEntity[]> {
    const reviewTable = (this.db as unknown as {
      review: {
        findMany: (args: unknown) => Promise<ReviewEntity[]>;
      };
    }).review;

    const reviews = await reviewTable.findMany({
      where: { userId },
      include: {
        images: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return reviews;
  }

  async delete(id: string): Promise<void> {
    const reviewTable = (this.db as unknown as {
      review: {
        delete: (args: { where: { id: string } }) => Promise<unknown>;
      };
    }).review;

    await reviewTable.delete({
      where: { id },
    });
  }

  async deleteByUser(userId: string): Promise<void> {
    const reviewTable = (this.db as unknown as {
      review: {
        deleteMany: (args: { where: { userId: string } }) => Promise<unknown>;
      };
    }).review;

    await reviewTable.deleteMany({
      where: { userId },
    });
  }
}
