import type { ICartRepository } from './cart.repository.interface';
import type { ICategoryRepository } from './category.repository.interface';
import type { IInventoryRepository } from './inventory.repository.interface';
import type { IOrderRepository } from './order.repository.interface';
import type { IProductRepository } from './product.repository.interface';
import type { IProfileRepository } from './profile.repository.interface';
import type { IVariantRepository } from './variant.repository.interface';

import type { ICouponRepository } from './coupon.repository.interface';

/**
 * Context provided inside an atomic database transaction.
 * Allows coordinating multiple repository operations safely.
 */
export interface ITransactionContext {
  orders: IOrderRepository;
  inventory: IInventoryRepository;
  carts: ICartRepository;
  products: IProductRepository;
  variants: IVariantRepository;
  categories: ICategoryRepository;
  profiles: IProfileRepository;
  coupons: ICouponRepository;
}

/**
 * Transaction Manager Interface
 * Abstracts atomic transaction execution for the business service layer.
 */
export interface ITransactionManager {
  /**
   * Executes the provided callback within an isolated transaction.
   * If any step throws, the entire transaction rolls back.
   */
  run<T>(work: (ctx: ITransactionContext) => Promise<T>): Promise<T>;
}
