import type { IOrderRepository } from '../repositories/interfaces/order.repository.interface';
import type { ICartRepository } from '../repositories/interfaces/cart.repository.interface';
import type { ITransactionManager } from '../repositories/interfaces/transaction.interface';
import type { OrderEntity, OrderStatus } from '../repositories/interfaces/types';
import {
  CartNotFoundError,
  EmptyCartCheckoutError,
  InvalidOrderStatusTransitionError,
  OrderNotFoundError,
  UnauthorizedOrderAccessError,
  VariantNotFoundError,
} from '../errors';
import {
  validate,
  createOrderFromCartSchema,
  getOrderByIdSchema,
  listUserOrdersSchema,
  listAllOrdersSchema,
  updateOrderStatusSchema,
  type CreateOrderFromCartInput,
  type ListAllOrdersInput,
} from '../validations';

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

/**
 * Order Business Logic Service
 * Orchestrates checkout, transactional stock decrements, and order lifecycle.
 */
export class OrderService {
  constructor(
    private readonly orderRepo: IOrderRepository,
    private readonly cartRepo: ICartRepository,
    private readonly txManager: ITransactionManager,
  ) {}

  /**
   * Creates an order from an active customer cart inside an atomic transaction.
   * Enforces stock validation, inventory decrement, price snapshotting, and cart clearing.
   * Rolls back completely if any item fails stock validation.
   */
  async createFromCart(input: CreateOrderFromCartInput): Promise<OrderEntity> {
    const validated = validate(createOrderFromCartSchema, input);

    return this.txManager.run(async (ctx) => {
      const cart = await ctx.carts.getById(validated.cartId);
      if (!cart) {
        throw new CartNotFoundError(validated.cartId);
      }

      if (!cart.items || cart.items.length === 0) {
        throw new EmptyCartCheckoutError();
      }

      const orderLineItems: Array<{
        variantId: string;
        quantity: number;
        unitPrice: number;
      }> = [];

      let itemsSubtotal = 0;

      // 1. Stock Validation, Decrement & Snapshot Phase
      for (const item of cart.items) {
        let unitPrice = item.variant?.product?.basePrice;
        if (unitPrice === undefined) {
          const variant = await ctx.variants.getById(item.variantId);
          if (!variant || !variant.product) {
            throw new VariantNotFoundError(item.variantId);
          }
          unitPrice = variant.product.basePrice;
        }

        // Atomically checks stock and decrements; throws InsufficientStockError if quantity > available
        await ctx.inventory.decrement(item.variantId, item.quantity);

        orderLineItems.push({
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice,
        });

        itemsSubtotal += unitPrice * item.quantity;
      }

      const shippingCost = validated.shippingAmount ?? 0;
      const totalAmount = itemsSubtotal + shippingCost;

      // 2. Order & Snapshot Line Items Creation
      const createdOrder = await ctx.orders.create({
        userId: validated.userId,
        totalAmount,
        status: 'PENDING',
        items: orderLineItems,
      });

      // 3. Cart Clearance
      await ctx.carts.clearCart(validated.cartId);

      return createdOrder;
    });
  }

  /**
   * Idempotent payment success handler (called by webhook or redirect confirmation).
   * Transitions status from PENDING to PROCESSING.
   * If already PROCESSING or beyond, safely returns existing order without duplicate actions.
   */
  async handlePaymentSuccess(orderId: string): Promise<OrderEntity> {
    const existing = await this.orderRepo.getById(orderId);
    if (!existing) {
      throw new OrderNotFoundError(orderId);
    }

    if (existing.status === 'PROCESSING' || existing.status === 'SHIPPED' || existing.status === 'DELIVERED') {
      return existing; // Idempotent return
    }

    return this.updateStatus(orderId, 'PROCESSING');
  }

  /**
   * Payment failure or cancellation handler.
   * Marks order as CANCELLED and restores reserved inventory inside an atomic transaction.
   */
  async handlePaymentFailure(orderId: string): Promise<OrderEntity> {
    const existing = await this.orderRepo.getById(orderId);
    if (!existing) {
      throw new OrderNotFoundError(orderId);
    }

    if (existing.status === 'CANCELLED') {
      return existing; // Already cancelled
    }

    return this.txManager.run(async (ctx) => {
      // 1. Restore Inventory
      if (existing.items && existing.items.length > 0) {
        for (const item of existing.items) {
          await ctx.inventory.increment(item.variantId, item.quantity);
        }
      }

      // 2. Update Status to CANCELLED
      return ctx.orders.updateStatus(orderId, 'CANCELLED');
    });
  }

  /**
   * Retrieves an order by ID, enforcing ownership and role authorization.
   *
   * @param orderId UUID of the order
   * @param caller Authenticated caller context containing verified userId and/or role
   *
   * Throws OrderNotFoundError if the order does not exist.
   * Throws UnauthorizedOrderAccessError if the caller is neither an admin nor the owner.
   */
  async getById(
    orderId: string,
    caller: { userId?: string; role?: 'CUSTOMER' | 'ADMIN' },
  ): Promise<OrderEntity> {
    const validated = validate(getOrderByIdSchema, { orderId });
    const order = await this.orderRepo.getById(validated.orderId);

    if (!order) {
      throw new OrderNotFoundError(orderId);
    }

    const isAuthorized =
      caller.role === 'ADMIN' || (Boolean(caller.userId) && order.userId === caller.userId);

    if (!isAuthorized) {
      throw new UnauthorizedOrderAccessError(orderId);
    }

    return order;
  }


  /**
   * Lists all orders for an authenticated user.
   */
  async listByUser(userId: string): Promise<OrderEntity[]> {
    const validated = validate(listUserOrdersSchema, { userId });
    return this.orderRepo.listByUser(validated.userId);
  }

  /**
   * Lists all orders across the system (for admin management).
   */
  async listAll(filters?: ListAllOrdersInput): Promise<OrderEntity[]> {
    const validated = validate(listAllOrdersSchema, filters ?? {});
    return this.orderRepo.listAll(validated);
  }

  /**
   * Updates order fulfillment status with state machine transition enforcement.
   */
  async updateStatus(orderId: string, status: OrderStatus): Promise<OrderEntity> {
    const validated = validate(updateOrderStatusSchema, { orderId, status });
    const existing = await this.orderRepo.getById(validated.orderId);

    if (!existing) {
      throw new OrderNotFoundError(orderId);
    }

    const currentStatus = existing.status;
    const targetStatus = validated.status as OrderStatus;

    if (currentStatus === targetStatus) {
      return existing;
    }

    const allowed = allowedTransitions[currentStatus] ?? [];
    if (!allowed.includes(targetStatus)) {
      throw new InvalidOrderStatusTransitionError(currentStatus, targetStatus);
    }

    return this.orderRepo.updateStatus(validated.orderId, targetStatus);
  }
}
