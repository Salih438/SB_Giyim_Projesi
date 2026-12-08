import type { OrderEntity, OrderStatus, ShippingAddressSnapshot, ShippingMethod } from './types';

export interface CheckoutSnapshot {
  checkoutCartId: string;
  checkoutKey: string;
  checkoutAcceptedAt: Date;
  checkoutConsentVersion: string;
  shippingMethod: ShippingMethod;
  shippingAmount: number;
}

export interface CreateOrderRecord {
  userId: string;
  totalAmount: number;
  discountAmount?: number;
  couponId?: string | null;
  shippingAddressSnapshot?: ShippingAddressSnapshot | null;
  status?: OrderStatus;
  shippingCarrier?: string | null;
  trackingNumber?: string | null;
  checkout?: CheckoutSnapshot;
  items: Array<{ variantId: string; quantity: number; unitPrice: number }>;
}

export interface CustomerOrderPage {
  take: number;
  skip?: number;
}

export interface ICustomerOrderReader {
  listByUser(userId: string, page?: CustomerOrderPage): Promise<OrderEntity[]>;
  countByUser(userId: string): Promise<number>;
}

/**
 * Interface for Order Data Access
 */
export interface IOrderRepository {
  /**
   * Creates a new order with its snapshot line items and shipping address.
   */
  create(data: CreateOrderRecord): Promise<OrderEntity>;

  /**
   * Finds an order by its ID, including items and variants.
   */
  getById(id: string): Promise<OrderEntity | null>;

  /**
   * Lists orders for a specific authenticated user.
   */
  listByUser(userId: string, page?: CustomerOrderPage): Promise<OrderEntity[]>;

  /**
   * Lists all orders across the system (for admin management).
   */
  listAll(filters?: { status?: OrderStatus }): Promise<OrderEntity[]>;

  /**
   * Updates the lifecycle status and optional tracking metadata of an order.
   */
  updateStatus(
    id: string,
    status: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity>;

  /**
   * Concurrency-safe atomic conditional status transition.
   * Updates status from `fromStatus` (single or array of valid predecessors) to `toStatus`.
   * Returns the updated OrderEntity if condition matched, or null if the order was not in fromStatus.
   */
  transitionStatus(
    id: string,
    fromStatus: OrderStatus | OrderStatus[],
    toStatus: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity | null>;

  /**
   * Lists all PENDING orders created before the given cutoff date.
   */
  getPendingExpired(olderThan: Date): Promise<OrderEntity[]>;
}
