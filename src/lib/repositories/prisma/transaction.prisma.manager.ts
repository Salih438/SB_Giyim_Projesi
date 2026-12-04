import type { PrismaClient } from '@prisma/client';
import type { ITransactionContext, ITransactionManager } from '../interfaces/transaction.interface';
import { PrismaOrderRepository } from './order.prisma.repository';
import { PrismaInventoryRepository } from './inventory.prisma.repository';
import { PrismaCartRepository } from './cart.prisma.repository';
import { PrismaProductRepository } from './product.prisma.repository';
import { PrismaVariantRepository } from './variant.prisma.repository';
import { PrismaCategoryRepository } from './category.prisma.repository';
import { PrismaProfileRepository } from './profile.prisma.repository';
import { PrismaCouponRepository } from './coupon.prisma.repository';
import { PrismaDemoCheckoutRepository } from './demo-checkout.prisma.repository';
import type { DemoTransactionContext, IDemoCheckoutTransactionManager } from '../interfaces/demo-checkout.repository.interface';

/**
 * Prisma implementation of ITransactionManager
 * Configured with resilient timeout thresholds for cloud-hosted Postgres instances.
 */
export class PrismaTransactionManager implements ITransactionManager, IDemoCheckoutTransactionManager {
  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(work: (ctx: ITransactionContext) => Promise<T>): Promise<T> {
    return this.runDemo(work);
  }

  /** Includes the checkout persistence methods in a shared Prisma transaction. */
  async runDemo<T>(work: (ctx: DemoTransactionContext) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        const ctx: DemoTransactionContext = {
          orders: new PrismaOrderRepository(tx),
          inventory: new PrismaInventoryRepository(tx),
          carts: new PrismaCartRepository(tx),
          products: new PrismaProductRepository(tx),
          variants: new PrismaVariantRepository(tx),
          categories: new PrismaCategoryRepository(tx),
          profiles: new PrismaProfileRepository(tx),
          coupons: new PrismaCouponRepository(tx),
          demoCheckout: new PrismaDemoCheckoutRepository(tx),
        };

        return work(ctx);
      },
      {
        maxWait: 10000, // 10s max wait for connection
        timeout: 20000, // 20s execution timeout for remote DB transactions
      },
    );
  }
}
