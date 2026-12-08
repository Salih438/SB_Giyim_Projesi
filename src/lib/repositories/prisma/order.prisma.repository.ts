import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { CreateOrderRecord, CustomerOrderPage, ICustomerOrderReader, IOrderRepository } from '../interfaces/order.repository.interface';
import type { OrderEntity, OrderItemEntity, OrderStatus, ShippingAddressSnapshot } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

const orderDetails = {
  payment: true,
  items: { include: { variant: { include: { product: { include: { images: true } } } } } },
} satisfies Prisma.OrderInclude;

type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderDetails }>;

type OrderItemWithVariant = Prisma.OrderItemGetPayload<{
  include: {
    variant: {
      include: {
        product: {
          include: { images: true };
        };
      };
    };
  };
}>;

/**
 * Prisma implementation of IOrderRepository
 */
export class PrismaOrderRepository extends BasePrismaRepository implements IOrderRepository, ICustomerOrderReader {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async create(data: CreateOrderRecord): Promise<OrderEntity> {
    const order: OrderWithItems = await this.db.order.create({
      data: {
        userId: data.userId,
        totalAmount: data.totalAmount,
        discountAmount: data.discountAmount ?? 0,
        couponId: data.couponId ?? null,
        shippingAddressSnapshot: data.shippingAddressSnapshot
          ? (data.shippingAddressSnapshot as unknown as Prisma.InputJsonValue)
          : undefined,
        status: data.status ?? 'PENDING',
        ...data.checkout,
        items: {
          create: data.items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        },
      },
      include: orderDetails,
    });

    return this.mapOrderToEntity(order);
  }

  async getById(id: string): Promise<OrderEntity | null> {
    const order: OrderWithItems | null = await this.db.order.findUnique({
      where: { id },
      include: orderDetails,
    });

    if (!order) return null;
    return this.mapOrderToEntity(order);
  }

  /** Lists the owner's orders in a stable order, with optional database pagination. */
  async listByUser(userId: string, page?: CustomerOrderPage): Promise<OrderEntity[]> {
    const orders: OrderWithItems[] = await this.db.order.findMany({
      where: { userId },
      include: orderDetails,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...page,
    });

    return orders.map((o: OrderWithItems): OrderEntity => this.mapOrderToEntity(o));
  }

  /** Counts orders for a single authenticated customer. */
  countByUser(userId: string): Promise<number> {
    return this.db.order.count({ where: { userId } });
  }

  async listAll(filters?: { status?: OrderStatus }): Promise<OrderEntity[]> {
    const where: Prisma.OrderWhereInput = {};
    if (filters?.status) {
      where.status = filters.status;
    }

    const orders: OrderWithItems[] = await this.db.order.findMany({
      where,
      include: orderDetails,
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o: OrderWithItems): OrderEntity => this.mapOrderToEntity(o));
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity> {
    const updated: OrderWithItems = await this.db.order.update({
      where: { id },
      data: {
        status,
        ...(trackingInfo?.shippingCarrier !== undefined && { shippingCarrier: trackingInfo.shippingCarrier }),
        ...(trackingInfo?.trackingNumber !== undefined && { trackingNumber: trackingInfo.trackingNumber }),
      },
      include: orderDetails,
    });

    return this.mapOrderToEntity(updated);
  }

  async transitionStatus(
    id: string,
    fromStatus: OrderStatus | OrderStatus[],
    toStatus: OrderStatus,
    trackingInfo?: { shippingCarrier?: string | null; trackingNumber?: string | null },
  ): Promise<OrderEntity | null> {
    const fromStatuses = Array.isArray(fromStatus) ? fromStatus : [fromStatus];

    const result = await this.db.order.updateMany({
      where: {
        id,
        status: { in: fromStatuses as Prisma.EnumOrderStatusFilter['in'] },
      },
      data: {
        status: toStatus,
        ...(trackingInfo?.shippingCarrier !== undefined && { shippingCarrier: trackingInfo.shippingCarrier }),
        ...(trackingInfo?.trackingNumber !== undefined && { trackingNumber: trackingInfo.trackingNumber }),
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.getById(id);
  }

  async getPendingExpired(olderThan: Date): Promise<OrderEntity[]> {
    const orders: OrderWithItems[] = await this.db.order.findMany({
      where: {
        status: 'PENDING',
        createdAt: { lte: olderThan },
      },
      include: orderDetails,
      orderBy: { createdAt: 'asc' },
    });

    return orders.map((o) => this.mapOrderToEntity(o));
  }

  private mapOrderToEntity(order: OrderWithItems & { shippingCarrier?: string | null; trackingNumber?: string | null; discountAmount?: number; couponId?: string | null; shippingAddressSnapshot?: unknown }): OrderEntity {
    return {
      id: order.id,
      userId: order.userId,
      status: order.status as OrderStatus,
      totalAmount: order.totalAmount,
      discountAmount: order.discountAmount ?? 0,
      couponId: order.couponId ?? null,
      shippingMethod: order.shippingMethod ?? null,
      shippingAmount: order.shippingAmount ?? null,
      shippingAddressSnapshot: (order.shippingAddressSnapshot as unknown as ShippingAddressSnapshot) ?? null,
      shippingCarrier: order.shippingCarrier ?? null,
      trackingNumber: order.trackingNumber ?? null,
      checkoutCartId: order.checkoutCartId,
      payment: order.payment,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items?.map((item: OrderItemWithVariant): OrderItemEntity => ({
        id: item.id,
        orderId: item.orderId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        variant: item.variant
          ? {
              id: item.variant.id,
              productId: item.variant.productId,
              color: item.variant.color,
              size: item.variant.size,
              sku: item.variant.sku,
              product: item.variant.product
                ? {
                    id: item.variant.product.id,
                    name: item.variant.product.name,
                    description: item.variant.product.description,
                    basePrice: item.variant.product.basePrice,
                    categoryId: item.variant.product.categoryId,
                    createdAt: item.variant.product.createdAt,
                    updatedAt: item.variant.product.updatedAt,
                    deletedAt: item.variant.product.deletedAt,
                    images: item.variant.product.images?.map((img) => ({
                      id: img.id,
                      productId: img.productId,
                      variantId: img.variantId,
                      url: img.url,
                      altText: img.altText,
                      displayOrder: img.displayOrder,
                      isPrimary: img.isPrimary,
                      createdAt: img.createdAt,
                    })),
                  }
                : undefined,
            }
          : undefined,
      })),
    };
  }
}

