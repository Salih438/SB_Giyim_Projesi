import type {
  IReviewRepository,
  CreateReviewData,
  ReviewWithProductEntity,
} from '@/lib/repositories/interfaces/review.repository.interface';
import type { ReviewEntity } from '@/lib/repositories/interfaces/types';

export class FakeReviewRepository implements IReviewRepository {
  public reviews: ReviewEntity[] = [];
  public purchasedPairs: Set<string> = new Set(); // "userId:productId"

  async create(data: CreateReviewData): Promise<ReviewEntity> {
    const review: ReviewEntity = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      productId: data.productId,
      userId: data.userId,
      rating: data.rating,
      title: data.title ?? null,
      comment: data.comment,
      isVerifiedPurchase: data.isVerifiedPurchase ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
      images: data.images?.map((url, idx) => ({
        id: `img_${idx}`,
        reviewId: 'temp',
        url,
        createdAt: new Date(),
      })),
    };

    this.reviews.push(review);
    return review;
  }

  async listByProduct(productId: string): Promise<ReviewEntity[]> {
    return this.reviews
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async listAll(): Promise<ReviewWithProductEntity[]> {
    return this.reviews
      .map((r) => ({
        ...r,
        product: { id: r.productId, name: 'Test Product' },
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean> {
    return this.purchasedPairs.has(`${userId}:${productId}`);
  }

  async listByUser(userId: string): Promise<ReviewEntity[]> {
    return this.reviews
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async delete(id: string): Promise<void> {
    this.reviews = this.reviews.filter((r) => r.id !== id);
  }

  async deleteByUser(userId: string): Promise<void> {
    this.reviews = this.reviews.filter((r) => r.userId !== userId);
  }
}
