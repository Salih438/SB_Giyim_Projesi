import type { IOrderRepository } from '../repositories/interfaces/order.repository.interface';
import type { ICartRepository } from '../repositories/interfaces/cart.repository.interface';
import type { ITransactionManager } from '../repositories/interfaces/transaction.interface';
import type { IPaymentProvider } from '../payments/interfaces/payment.provider.interface';
import type { PaymentProvider as ISimulatedPaymentProvider } from './payment/PaymentProvider.interface';
import type { OrderEntity, OrderStatus } from '../repositories/interfaces/types';
import {
  CartNotFoundError,
  CouponAlreadyUsedError,
  CouponExpiredError,
  CouponInactiveError,
  CouponMinAmountNotMetError,
  CouponNotFoundError,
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
  PROCESSING: ['SHIPPED', 'CANCELLED', 'REFUNDED'],
  SHIPPED: ['DELIVERED', 'REFUNDED', 'CANCELLED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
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
   * Enforces stock validation, inventory decrement, coupon re-validation & atomic usage reservation,
   * price snapshotting, and cart clearing.
   * Rolls back completely if any item fails stock validation or if coupon limits are exceeded.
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

      // 1. Deterministic Stock Validation, Decrement & Snapshot Phase (prevents PostgreSQL row-lock deadlocks)
      const sortedCartItems = [...cart.items].sort((a, b) => a.variantId.localeCompare(b.variantId));

      for (const item of sortedCartItems) {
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

      // 2. Server-Side Coupon Re-validation & Atomic Usage Increment Phase
      let discountAmount = 0;
      let couponId: string | null = null;

      if (validated.couponCode) {
        const coupon = await ctx.coupons.findByCode(validated.couponCode);
        if (!coupon) {
          throw new CouponNotFoundError(validated.couponCode);
        }

        if (!coupon.isActive) {
          throw new CouponInactiveError(coupon.code);
        }

        if (coupon.expiresAt && coupon.expiresAt < new Date()) {
          throw new CouponExpiredError(coupon.code);
        }

        if (coupon.minOrderAmount > 0 && itemsSubtotal < coupon.minOrderAmount) {
          throw new CouponMinAmountNotMetError(coupon.code, coupon.minOrderAmount, itemsSubtotal);
        }

        // Per-user early check (fast-fail before DB reservation)
        const hasUsed = await ctx.coupons.hasUserUsed(coupon.id, validated.userId);
        if (hasUsed) {
          throw new CouponAlreadyUsedError(coupon.code);
        }

        // Compute discount value server-side
        if (coupon.discountType === 'PERCENTAGE') {
          discountAmount = Math.round((itemsSubtotal * coupon.discountValue) / 100);
        } else if (coupon.discountType === 'FIXED_AMOUNT') {
          discountAmount = Math.min(coupon.discountValue, itemsSubtotal);
        }

        // Clamp discount to not exceed itemsSubtotal
        discountAmount = Math.max(0, Math.min(discountAmount, itemsSubtotal));

        // Atomically reserve usage slot (conditional UPDATE where used_count < usage_limit)
        await ctx.coupons.incrementUsage(coupon.id);
        couponId = coupon.id;
      }

      const discountedSubtotal = Math.max(0, itemsSubtotal - discountAmount);

      // 3. Shipping Calculation (Post-discount subtotal threshold rule)
      let shippingCost = 0;
      if (validated.shippingAmount !== undefined) {
        shippingCost = validated.shippingAmount;
      } else {
        shippingCost = discountedSubtotal >= 50000 ? 0 : 3990; // 500 TL threshold
      }

      const totalAmount = discountedSubtotal + shippingCost;

      // 4. Order & Snapshot Line Items Creation
      const createdOrder = await ctx.orders.create({
        userId: validated.userId,
        totalAmount,
        discountAmount,
        couponId,
        shippingAddressSnapshot: validated.shippingAddress ?? null,
        status: 'PENDING',
        items: orderLineItems,
      });

      // 5. Concurrency Protection: Record per-user coupon redemption in DB
      // The UNIQUE(couponId, userId) constraint blocks any concurrent request by the same user
      if (couponId) {
        await ctx.coupons.recordUsage(couponId, validated.userId, createdOrder.id);
      }

      // 6. Cart Clearance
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
    return this.txManager.run(async (ctx) => {
      // Concurrency-safe atomic conditional transition
      const transitioned = await ctx.orders.transitionStatus(orderId, 'PENDING', 'PROCESSING');
      if (transitioned) {
        return transitioned;
      }

      const existing = await ctx.orders.getById(orderId);
      if (!existing) {
        throw new OrderNotFoundError(orderId);
      }

      // If already PROCESSING, SHIPPED, DELIVERED, return idempotently
      if (
        existing.status === 'PROCESSING' ||
        existing.status === 'SHIPPED' ||
        existing.status === 'DELIVERED'
      ) {
        return existing;
      }

      return existing;
    });
  }

  /**
   * Payment failure or cancellation handler.
   * Concurrency-safe at the database/state-transition level.
   * Atomically transitions PENDING -> CANCELLED.
   * Restores reserved inventory and rolls back coupon usage EXACTLY ONCE.
   */
  async handlePaymentFailure(orderId: string): Promise<OrderEntity> {
    return this.txManager.run(async (ctx) => {
      // 1. Atomically claim the transition from PENDING -> CANCELLED at DB level
      const transitioned = await ctx.orders.transitionStatus(orderId, 'PENDING', 'CANCELLED');
      if (!transitioned) {
        // Order was NOT in PENDING state (already CANCELLED, or already paid/PROCESSING)
        // Concurrency protection: DO NOT increment inventory, DO NOT touch coupons.
        const existing = await ctx.orders.getById(orderId);
        if (!existing) {
          throw new OrderNotFoundError(orderId);
        }
        return existing;
      }

      // 2. Inventory is restored EXACTLY ONCE by the transition winner
      if (transitioned.items && transitioned.items.length > 0) {
        const sortedItems = [...transitioned.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const item of sortedItems) {
          await ctx.inventory.increment(item.variantId, item.quantity);
        }
      }

      // 3. Rollback Coupon: Released ONLY on unpaid cancellation (PENDING -> CANCELLED)
      if (transitioned.couponId) {
        await ctx.coupons.deleteUsage(transitioned.couponId, transitioned.userId);
        await ctx.coupons.decrementUsage(transitioned.couponId);
      }

      return transitioned;
    });
  }

  /**
   * Admin-initiated refund and cancellation flow for paid/processing orders.
   *
   * Two-phase architectural sequence:
   * 1. Check permissions (caller must be ADMIN).
   * 2. Validate current order state (must be PROCESSING, SHIPPED, or DELIVERED).
   * 3. If already CANCELLED or REFUNDED, return idempotently.
   * 4. Call PaymentProvider.refundPayment(paymentIntentId) using Stripe's deterministic idempotencyKey.
   *    If the payment provider throws or fails, the transaction is ABORTED before database state or inventory is touched.
   * 5. In an atomic database transaction:
   *    - Restore reserved inventory for all line items in deterministic sorted order.
   *    - Update order status to CANCELLED.
   */
  async refundAndCancelOrder(
    orderId: string,
    caller: { userId?: string; role?: 'CUSTOMER' | 'ADMIN' },
    paymentProvider?: IPaymentProvider | ISimulatedPaymentProvider,
  ): Promise<OrderEntity> {
    if (caller.role !== 'ADMIN') {
      throw new UnauthorizedOrderAccessError(orderId);
    }

    const order = await this.orderRepo.getById(orderId);
    if (!order) {
      throw new OrderNotFoundError(orderId);
    }

    if (order.status === 'CANCELLED' || order.status === 'REFUNDED') {
      return order; // Idempotent return
    }

    // Only allow refunds on orders that have progressed beyond PENDING
    if (order.status === 'PENDING') {
      // If it's still unpaid/pending, cancel directly without refunding
      return this.handlePaymentFailure(orderId);
    }

    // Phase 1: External Payment Provider Refund
    if (paymentProvider) {
      const paymentRef = order.payment?.paymentIntentId || order.id;
      if (order.payment?.provider === 'simulated' && 'refund' in paymentProvider) {
        await paymentProvider.refund(paymentRef, order.totalAmount);
      } else if ('refundPayment' in paymentProvider) {
        await paymentProvider.refundPayment(paymentRef, order.totalAmount);
      } else {
        throw new Error('A matching payment refund provider is required.');
      }
    }

    // Phase 2: Atomic Database State & Inventory Rollback
    return this.txManager.run(async (ctx) => {
      // 1. Concurrency-safe transition to REFUNDED
      const transitioned = await ctx.orders.transitionStatus(
        orderId,
        ['PROCESSING', 'SHIPPED', 'DELIVERED'],
        'REFUNDED',
      );
      if (!transitioned) {
        const current = await ctx.orders.getById(orderId);
        if (!current) throw new OrderNotFoundError(orderId);
        return current;
      }

      // 2. Restore Inventory in deterministic sorted order
      if (transitioned.items && transitioned.items.length > 0) {
        const sortedItems = [...transitioned.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const item of sortedItems) {
          await ctx.inventory.increment(item.variantId, item.quantity);
        }
      }

      // Note: Paid orders that are refunded DO NOT rollback coupon usage. The promo code was consumed on purchase.
      return transitioned;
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
   * Updates order fulfillment status with state machine transition enforcement and optional tracking info.
   */
  async updateStatus(
    orderId: string,
    status: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity> {
    const validated = validate(updateOrderStatusSchema, {
      orderId,
      status,
      shippingCarrier: trackingInfo?.shippingCarrier,
      trackingNumber: trackingInfo?.trackingNumber,
    });
    const existing = await this.orderRepo.getById(validated.orderId);

    if (!existing) {
      throw new OrderNotFoundError(orderId);
    }

    const currentStatus = existing.status;
    const targetStatus = validated.status as OrderStatus;

    if (currentStatus === targetStatus && !trackingInfo) {
      return existing;
    }

    if (targetStatus === 'CANCELLED') {
      if (currentStatus !== 'PENDING') {
        throw new InvalidOrderStatusTransitionError(currentStatus, targetStatus);
      }
      return this.handlePaymentFailure(validated.orderId);
    }

    if (currentStatus === 'PENDING' && targetStatus === 'PROCESSING') {
      throw new InvalidOrderStatusTransitionError(currentStatus, targetStatus);
    }

    const allowed = allowedTransitions[currentStatus] ?? [];
    if (currentStatus !== targetStatus && !allowed.includes(targetStatus)) {
      throw new InvalidOrderStatusTransitionError(currentStatus, targetStatus);
    }

    return this.txManager.run(async (ctx) => {
      const transitioned = await ctx.orders.transitionStatus(
        validated.orderId,
        currentStatus,
        targetStatus,
        { shippingCarrier: validated.shippingCarrier, trackingNumber: validated.trackingNumber },
      );
      if (transitioned) return transitioned;

      const latest = await ctx.orders.getById(validated.orderId);
      if (!latest) throw new OrderNotFoundError(validated.orderId);
      throw new InvalidOrderStatusTransitionError(latest.status, targetStatus);
    });
  }
}
