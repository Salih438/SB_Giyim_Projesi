import { NextRequest, NextResponse } from 'next/server';
import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';

export const dynamic = 'force-dynamic';

/**
 * Vercel Cron Endpoint: Auto-expires stale PENDING orders.
 *
 * Scans for orders with status PENDING older than 30 minutes.
 * Atomically marks them CANCELLED, releases reserved stock,
 * and rolls back coupon usage at the database level.
 */
export async function GET(req: NextRequest) {
  try {
    const cronSecret = process.env['CRON_SECRET'];
    const authHeader = req.headers.get('authorization');

    // Strict Fail-Closed Security Guard: CRON_SECRET is mandatory and must match
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized: Valid CRON_SECRET is required' }, { status: 401 });
    }

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    // 30-minute expiration window for checkout abandonment
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    const expiredPendingOrders = await orderRepo.getPendingExpired(cutoff);

    let cancelledCount = 0;
    const errors: Array<{ orderId: string; error: string }> = [];

    for (const order of expiredPendingOrders) {
      try {
        const result = await orderService.handlePaymentFailure(order.id);
        if (result.status === 'CANCELLED') {
          cancelledCount++;
          console.log(`[Cron:ExpireOrders] Cancelled stale pending order: ${order.id}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[Cron:ExpireOrders] Error expiring order ${order.id}:`, msg);
        errors.push({ orderId: order.id, error: msg });
      }
    }

    return NextResponse.json({
      success: true,
      scannedCount: expiredPendingOrders.length,
      cancelledCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Cron handler error';
    console.error('[Cron:ExpireOrders] Fatal error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
