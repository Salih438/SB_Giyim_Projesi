import { CheckoutResult } from '@/components/storefront/checkout-result';

/** Shows the saved result after leaving checkout. */
export default async function CheckoutCancelPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  return <CheckoutResult orderId={(await searchParams).orderId} />;
}
