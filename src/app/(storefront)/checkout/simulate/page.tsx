import { notFound } from 'next/navigation';
import { DemoPaymentPanel } from '@/components/storefront/demo-payment-panel';
import { readCustomerCheckoutOrder } from '@/lib/services/payment/checkout-order.server';
import { getDemoPaymentResult } from '@/lib/services/payment/demo-payment-result';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';

/** Shows the saved demo status for the signed-in owner. */
export default async function SimulatePaymentPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  if (!isDemoPaymentMode()) notFound();
  const order = await readCustomerCheckoutOrder((await searchParams).orderId);
  const result = order && getDemoPaymentResult(order);
  if (!result) notFound();
  return <DemoPaymentPanel key={result.orderId} initialResult={result} />;
}
