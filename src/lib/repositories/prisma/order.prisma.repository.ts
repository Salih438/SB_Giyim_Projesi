import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IOrderRepository } from '../interfaces/order.repository.interface';
import type { OrderEntity, OrderItemEntity, OrderStatus } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

type OrderWithItems = Prisma.OrderGetPayload<{
  include: {
    items: {
      include: {
        variant: {
          include: {
            product: {
              include: { images: true };
            };
          };
        };
      };
    };
  };
}>;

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
export class PrismaOrderRepository extends BasePrismaRepository implements IOrderRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async create(data: {
    userId: string;
    totalAmount: number;
    discountAmount?: number;
    couponId?: string | null;
    status?: OrderStatus;
    items: Array<{
      variantId: string;
      quantity: number;
      unitPrice: number;
    }>;
  }): Promise<OrderEntity> {
    const order: OrderWithItems = await this.db.order.create({
      data: {
        userId: data.userId,
        totalAmount: data.totalAmount,
        discountAmount: data.discountAmount ?? 0,
        couponId: data.couponId ?? null,
        status: data.status ?? 'PENDING',
        items: {
          create: data.items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        },
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { images: true },
                },
              },
            },
          },
        },
      },
    });

    return this.mapOrderToEntity(order);
  }

  async getById(id: string): Promise<OrderEntity | null> {
    const order: OrderWithItems | null = await this.db.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { images: true },
                },
              },
            },
          },
        },
      },
    });

    if (!order) return null;
    return this.mapOrderToEntity(order);
  }

  async listByUser(userId: string): Promise<OrderEntity[]> {
    const orders: OrderWithItems[] = await this.db.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { images: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o: OrderWithItems): OrderEntity => this.mapOrderToEntity(o));
  }

  async listAll(filters?: { status?: OrderStatus }): Promise<OrderEntity[]> {
    const where: Prisma.OrderWhereInput = {};
    if (filters?.status) {
      where.status = filters.status;
    }

    const orders: OrderWithItems[] = await this.db.order.findMany({
      where,
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { images: true },
                },
              },
            },
          },
        },
      },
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
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { images: true },
                },
              },
            },
          },
        },
      },
    });

    return this.mapOrderToEntity(updated);
  }

  private mapOrderToEntity(order: OrderWithItems & { shippingCarrier?: string | null; trackingNumber?: string | null; discountAmount?: number; couponId?: string | null }): OrderEntity {
    return {
      id: order.id,
      userId: order.userId,
      status: order.status as OrderStatus,
      totalAmount: order.totalAmount,
      discountAmount: order.discountAmount ?? 0,
      couponId: order.couponId ?? null,
      shippingCarrier: order.shippingCarrier ?? null,
      trackingNumber: order.trackingNumber ?? null,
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

