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

export type ReviewWithProductEntity = ReviewEntity & {
  product?: {
    id: string;
    name: string;
  };
};

export interface IReviewRepository {
  create(data: CreateReviewData): Promise<ReviewEntity>;
  listByProduct(productId: string): Promise<ReviewEntity[]>;
  listByUser(userId: string): Promise<ReviewEntity[]>;
  listAll(): Promise<ReviewWithProductEntity[]>;
  hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean>;
  delete(id: string): Promise<void>;
  deleteByUser(userId: string): Promise<void>;
}

