'use server';

import { requireAdminUser } from '../auth/admin-guard';
import { prisma } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '../repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../services/order.service';
import { revalidatePath } from 'next/cache';
import type { OrderStatus } from '../repositories/interfaces/types';

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const orderRepo = new PrismaOrderRepository(prisma);
    const cartRepo = new PrismaCartRepository(prisma);
    const txManager = new PrismaTransactionManager(prisma);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    const updated = await orderService.updateStatus(orderId, status);

    revalidatePath('/admin/orders');
    revalidatePath('/admin');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update order status';
    return { success: false, error: message };
  }
}
