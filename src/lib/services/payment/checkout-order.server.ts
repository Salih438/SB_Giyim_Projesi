import { prismaAdmin } from '../../db';
import { OrderNotFoundError, UnauthorizedOrderAccessError } from '../../errors';
import { PrismaCartRepository } from '../../repositories/prisma/cart.prisma.repository';
import { PrismaOrderRepository } from '../../repositories/prisma/order.prisma.repository';
import { PrismaTransactionManager } from '../../repositories/prisma/transaction.prisma.manager';
import { createSupabaseServerClient } from '../../supabase/server';
import { getOrderByIdSchema } from '../../validations';
import { OrderService } from '../order.service';

/** Reads a checkout result for the authenticated order owner without mutating the cart or order. */
export async function readCustomerCheckoutOrder(orderId: unknown) {
  const parsed = getOrderByIdSchema.safeParse({ orderId });
  if (!parsed.success) return null;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;

  const service = new OrderService(
    new PrismaOrderRepository(prismaAdmin), new PrismaCartRepository(prismaAdmin), new PrismaTransactionManager(prismaAdmin),
  );
  try {
    return await service.getById(parsed.data.orderId, { userId: user.id });
  } catch (error: unknown) {
    console.info('[Checkout] Order result unavailable', error instanceof Error ? error.name : 'Unknown error');
    if (error instanceof OrderNotFoundError || error instanceof UnauthorizedOrderAccessError) return null;
    throw error;
  }
}
