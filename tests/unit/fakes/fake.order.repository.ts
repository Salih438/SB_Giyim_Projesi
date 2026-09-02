import type { IOrderRepository } from '@/lib/repositories/interfaces/order.repository.interface';
import type { OrderEntity, OrderItemEntity, OrderStatus } from '@/lib/repositories/interfaces/types';

export class FakeOrderRepository implements IOrderRepository {
  public orders: OrderEntity[] = [];
  public orderItems: OrderItemEntity[] = [];

  async create(data: {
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
  }): Promise<OrderEntity> {
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const items: OrderItemEntity[] = data.items.map((item) => ({
      id: `oi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    }));

    this.orderItems.push(...items);

    const order: OrderEntity = {
      id: orderId,
      userId: data.userId,
      status: data.status ?? 'PENDING',
      totalAmount: data.totalAmount,
      discountAmount: data.discountAmount ?? 0,
      couponId: data.couponId ?? null,
      shippingCarrier: data.shippingCarrier ?? null,
      trackingNumber: data.trackingNumber ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items,
    };

    this.orders.push(order);
    return order;
  }

  async getById(id: string): Promise<OrderEntity | null> {
    const order = this.orders.find((o) => o.id === id);
    if (!order) return null;
    return {
      ...order,
      items: this.orderItems.filter((i) => i.orderId === order.id),
    };
  }

  async listByUser(userId: string): Promise<OrderEntity[]> {
    return this.orders
      .filter((o) => o.userId === userId)
      .map((o) => ({
        ...o,
        items: this.orderItems.filter((i) => i.orderId === o.id),
      }));
  }

  async listAll(filters?: { status?: OrderStatus }): Promise<OrderEntity[]> {
    let result = [...this.orders];
    if (filters?.status) {
      result = result.filter((o) => o.status === filters.status);
    }
    return result.map((o) => ({
      ...o,
      items: this.orderItems.filter((i) => i.orderId === o.id),
    }));
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity> {
    const idx = this.orders.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Order not found');
    this.orders[idx]!.status = status;
    if (trackingInfo?.shippingCarrier !== undefined) {
      this.orders[idx]!.shippingCarrier = trackingInfo.shippingCarrier;
    }
    if (trackingInfo?.trackingNumber !== undefined) {
      this.orders[idx]!.trackingNumber = trackingInfo.trackingNumber;
    }
    this.orders[idx]!.updatedAt = new Date();
    return {
      ...this.orders[idx]!,
      items: this.orderItems.filter((i) => i.orderId === id),
    };
  }
}
