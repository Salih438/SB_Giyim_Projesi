import { describe, it, expect, beforeEach } from 'vitest';
import { FakeReviewRepository } from '../fakes/fake.review.repository';
import { ReviewService } from '@/lib/services/review.service';

describe('ReviewService', () => {
  let repo: FakeReviewRepository;
  let service: ReviewService;
  const userA = 'a0000000-0000-0000-0000-000000000001';
  const userB = 'b0000000-0000-0000-0000-000000000002';
  const productId = 'prod_oxford_shirt';

  beforeEach(() => {
    repo = new FakeReviewRepository();
    service = new ReviewService(repo);
  });

  it('creates a review with verified purchase badge when user previously bought the product', async () => {
    repo.purchasedPairs.add(`${userA}:${productId}`);

    const review = await service.createReview(userA, {
      productId,
      rating: 5,
      title: 'Mükemmel Kalite',
      comment: 'Kumaş dokusu ve dikişleri çok kaliteli, tam beden.',
    });

    expect(review.id).toBeDefined();
    expect(review.isVerifiedPurchase).toBe(true);
    expect(review.rating).toBe(5);
  });

  it('marks review as non-verified purchase if user did not purchase', async () => {
    const review = await service.createReview(userB, {
      productId,
      rating: 4,
      comment: 'Hediye olarak almayı düşünüyorum.',
    });

    expect(review.isVerifiedPurchase).toBe(false);
  });

  it('calculates average ratings and distribution correctly', async () => {
    await service.createReview(userA, {
      productId,
      rating: 5,
      comment: 'Harika 5 yildiz',
    });
    await service.createReview(userB, {
      productId,
      rating: 4,
      comment: 'Guzel 4 yildiz',
    });

    const summary = await service.getProductReviewsSummary(productId);
    expect(summary.totalReviews).toBe(2);
    expect(summary.averageRating).toBe(4.5);
    expect(summary.ratingDistribution[5]).toBe(1);
    expect(summary.ratingDistribution[4]).toBe(1);
    expect(summary.ratingDistribution[1]).toBe(0);
  });

  it('lists all reviews across products and deletes a review', async () => {
    const r1 = await service.createReview(userA, {
      productId,
      rating: 5,
      comment: 'Yorum 1',
    });
    await service.createReview(userB, {
      productId: 'other_product',
      rating: 3,
      comment: 'Yorum 2',
    });

    const all = await service.listAllReviews();
    expect(all.length).toBe(2);

    await service.deleteReview(r1.id);
    const afterDelete = await service.listAllReviews();
    expect(afterDelete.length).toBe(1);
  });
});

