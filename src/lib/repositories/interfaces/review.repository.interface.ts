import type { ReviewEntity } from './types';

export interface CreateReviewData {
  productId: string;
  userId: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedPurchase?: boolean;
  images?: string[];
}

export interface IReviewRepository {
  create(data: CreateReviewData): Promise<ReviewEntity>;
  listByProduct(productId: string): Promise<ReviewEntity[]>;
  hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean>;
  delete(id: string): Promise<void>;
}
