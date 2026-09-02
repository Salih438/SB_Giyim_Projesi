import type { IReviewRepository, ReviewWithProductEntity } from '../repositories/interfaces/review.repository.interface';
import type { ReviewEntity } from '../repositories/interfaces/types';
import { createReviewSchema, type CreateReviewInput } from '../validations/review.validation';
import { validate } from '../validations';

export interface ProductReviewSummary {
  reviews: ReviewEntity[];
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<number, number>; // 1: count, 2: count, etc.
}

/**
 * Review Business Logic Service
 * Handles customer product reviews, verified purchase detection, and rating aggregations.
 */
export class ReviewService {
  constructor(private readonly reviewRepo: IReviewRepository) {}

  /**
   * Submits a customer review for a product, automatically verifying purchase history.
   */
  async createReview(userId: string, input: CreateReviewInput): Promise<ReviewEntity> {
    const validated = validate(createReviewSchema, input);

    // Verify whether the user actually purchased this product
    const isVerifiedPurchase = await this.reviewRepo.hasUserPurchasedProduct(
      userId,
      validated.productId,
    );

    return this.reviewRepo.create({
      productId: validated.productId,
      userId,
      rating: validated.rating,
      title: validated.title,
      comment: validated.comment,
      isVerifiedPurchase,
      images: validated.images,
    });
  }

  /**
   * Retrieves all reviews and computed rating metrics for a product.
   */
  async getProductReviewsSummary(productId: string): Promise<ProductReviewSummary> {
    const reviews = await this.reviewRepo.listByProduct(productId);

    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalScore = 0;

    for (const r of reviews) {
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
      distribution[rounded] = (distribution[rounded] ?? 0) + 1;
      totalScore += r.rating;
    }

    const averageRating = reviews.length > 0 ? parseFloat((totalScore / reviews.length).toFixed(1)) : 0;

    return {
      reviews,
      averageRating,
      totalReviews: reviews.length,
      ratingDistribution: distribution,
    };
  }

  /**
   * Lists all reviews across the store for admin moderation.
   */
  async listAllReviews(): Promise<ReviewWithProductEntity[]> {
    return this.reviewRepo.listAll();
  }

  /**
   * Lists all reviews submitted by a specific user.
   */
  async listUserReviews(userId: string): Promise<ReviewEntity[]> {
    return this.reviewRepo.listByUser(userId);
  }

  /**
   * Deletes a customer review.
   */
  async deleteReview(id: string): Promise<void> {
    await this.reviewRepo.delete(id);
  }

  /**
   * Deletes all reviews submitted by a user (e.g. for GDPR/KVKK erasure).
   */
  async deleteUserReviews(userId: string): Promise<void> {
    await this.reviewRepo.deleteByUser(userId);
  }
}
