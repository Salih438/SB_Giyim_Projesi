import { NextResponse, type NextRequest } from 'next/server';
import { createDemoCheckoutService } from '@/lib/services/payment/demo-checkout.server';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { DEMO_EXPIRATION_BATCH_SIZE } from '@/lib/repositories/interfaces/demo-checkout.repository.interface';
import { pruneExpiredRateLimits } from '@/lib/security/rate-limiter';

export const dynamic = 'force-dynamic';
const MAX_BATCHES = 4;

async function expireDueOrders() {
  const checkout = createDemoCheckoutService();
  const seen: string[] = [];
  let cancelledCount = 0;
  let failedCount = 0;
  let lastBatchSize = 0;
  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const orderIds = await checkout.findExpired([...seen]);
    lastBatchSize = orderIds.length;
    for (const orderId of orderIds) {
      try {
        if (await checkout.expire(orderId)) cancelledCount++;
      } catch {
        failedCount++;
        console.error('[Cron:ExpireOrders] Could not expire demo order', { orderId });
      }
    }
    seen.push(...orderIds);
    if (lastBatchSize < DEMO_EXPIRATION_BATCH_SIZE) break;
  }
  const backlog = lastBatchSize === DEMO_EXPIRATION_BATCH_SIZE && (await checkout.findExpired(seen)).length > 0;
  return { scannedCount: seen.length, cancelledCount, failedCount, backlog };
}

/** Expires unpaid demo orders and reports incomplete processing so it can be monitored. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isDemoPaymentMode()) return NextResponse.json({ error: 'Demo checkout is disabled' }, { status: 404 });

  try {
    const [expiry, rateLimitsPruned] = await Promise.all([expireDueOrders(), pruneExpiredRateLimits()]);
    const summary = { success: expiry.failedCount === 0 && !expiry.backlog && rateLimitsPruned, ...expiry, rateLimitsPruned };
    console.info('[Cron:ExpireOrders] Demo checkout expiry', summary);
    return NextResponse.json(summary, { status: summary.success ? 200 : 500 });
  } catch (error: unknown) {
    console.error('[Cron:ExpireOrders] Could not list demo orders', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Unable to process expired orders' }, { status: 500 });
  }
}
