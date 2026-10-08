import type { ITransactionContext, ITransactionManager } from '@/lib/repositories/interfaces/transaction.interface';
import { FakeOrderRepository } from './fake.order.repository';
import { FakeInventoryRepository } from './fake.inventory.repository';
import { FakeCartRepository } from './fake.cart.repository';
import { FakeProductRepository } from './fake.product.repository';
import { FakeVariantRepository } from './fake.variant.repository';
import { FakeCategoryRepository } from './fake.category.repository';
import { FakeProfileRepository } from './fake.profile.repository';
import { FakeCouponRepository } from './fake.coupon.repository';

export class FakeTransactionManager implements ITransactionManager {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    public readonly orders: FakeOrderRepository,
    public readonly inventory: FakeInventoryRepository,
    public readonly carts: FakeCartRepository,
    public readonly products: FakeProductRepository,
    public readonly variants: FakeVariantRepository,
    public readonly categories: FakeCategoryRepository = new FakeCategoryRepository(),
    public readonly profiles: FakeProfileRepository = new FakeProfileRepository(),
    public readonly coupons: FakeCouponRepository = new FakeCouponRepository(),
  ) {}

  async run<T>(work: (ctx: ITransactionContext) => Promise<T>): Promise<T> {
    const execute = async (): Promise<T> => {
      // Snapshot state for rollback simulation
      const ordersSnapshot = [...this.orders.orders];
      const orderItemsSnapshot = [...this.orders.orderItems];
      const inventorySnapshot = new Map(this.inventory.inventory);
      const cartsSnapshot = [...this.carts.carts];
      const cartItemsSnapshot = [...this.carts.cartItems];
      const couponsSnapshot = this.coupons.coupons.map((c) => ({ ...c }));
      const usagesSnapshot = [...this.coupons.usages];

      const ctx: ITransactionContext = {
        orders: this.orders,
        inventory: this.inventory,
        carts: this.carts,
        products: this.products,
        variants: this.variants,
        categories: this.categories,
        profiles: this.profiles,
        coupons: this.coupons,
      };

      try {
        return await work(ctx);
      } catch (error) {
        // Rollback state on error
        this.orders.orders = ordersSnapshot;
        this.orders.orderItems = orderItemsSnapshot;
        this.inventory.inventory = inventorySnapshot;
        this.carts.carts = cartsSnapshot;
        this.carts.cartItems = cartItemsSnapshot;
        this.coupons.coupons = couponsSnapshot;
        this.coupons.usages = usagesSnapshot;
        throw error;
      }
    };

    // Serialize transactions through a queue (mimics database row locks)
    const currentRun = this.queue.then(execute, execute);
    this.queue = currentRun.then(
      () => {},
      () => {},
    );
    return currentRun;
  }
}
