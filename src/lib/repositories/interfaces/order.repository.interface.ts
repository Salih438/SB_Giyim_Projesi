import type { OrderEntity, OrderStatus } from './types';

/**
 * Interface for Order Data Access
 */
export interface IOrderRepository {
  /**
   * Creates a new order with its snapshot line items.
   */
  create(data: {
    userId: string;
    totalAmount: number;
    discountAmount?: number;
    couponId?: string | null;
    status?: OrderStatus;
    shippingCarrier?: string | null;
    trackingNumber?: string | null;
    items: Array<{
      variantId: string;
      quantity: number;
      unitPrice: number;
    }>;
  }): Promise<OrderEntity>;

  /**
   * Finds an order by its ID, including items and variants.
   */
  getById(id: string): Promise<OrderEntity | null>;

  /**
   * Lists orders for a specific authenticated user.
   */
  listByUser(userId: string): Promise<OrderEntity[]>;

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
}
