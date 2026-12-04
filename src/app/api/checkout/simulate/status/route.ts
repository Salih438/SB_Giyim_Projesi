import { readCustomerCheckoutOrder } from '@/lib/services/payment/checkout-order.server';
import { getDemoPaymentResult } from '@/lib/services/payment/demo-payment-result';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';

/** Reads the current simulated payment status for the authenticated order owner. */
export async function GET(request: Request) {
  if (!isDemoPaymentMode()) return new Response(null, { status: 404 });
  const order = await readCustomerCheckoutOrder(new URL(request.url).searchParams.get('orderId'));
  const result = order && getDemoPaymentResult(order);
  if (!result) return new Response(null, { status: 404 });
  return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
}
