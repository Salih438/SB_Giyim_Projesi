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
    status?: OrderStatus;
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
   * Updates the lifecycle status of an order.
   */
  updateStatus(id: string, status: OrderStatus): Promise<OrderEntity>;
}
