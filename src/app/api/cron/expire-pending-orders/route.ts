import { NextResponse, type NextRequest } from 'next/server';
import { createDemoCheckoutService } from '@/lib/services/payment/demo-checkout.server';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';

export const dynamic = 'force-dynamic';

/** Expires unpaid demo orders and reports incomplete processing so it can be monitored. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isDemoPaymentMode()) return NextResponse.json({ error: 'Demo checkout is disabled' }, { status: 404 });

  try {
    const checkout = createDemoCheckoutService();
    const orderIds = await checkout.findExpired();
    let cancelledCount = 0;
    let failedCount = 0;
    for (const orderId of orderIds) {
      try {
        if (await checkout.expire(orderId)) cancelledCount++;
      } catch (error: unknown) {
        failedCount++;
        console.error('[Cron:ExpireOrders] Could not expire demo order', { orderId, error: error instanceof Error ? error.name : 'Unknown error' });
      }
    }
    const summary = { success: failedCount === 0, scannedCount: orderIds.length, cancelledCount, failedCount };
    console.info('[Cron:ExpireOrders] Demo checkout expiry', summary);
    return NextResponse.json(summary, { status: summary.success ? 200 : 500 });
  } catch (error: unknown) {
    console.error('[Cron:ExpireOrders] Could not list demo orders', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Unable to process expired orders' }, { status: 500 });
  }
}
