import { CheckoutResult } from '@/components/storefront/checkout-result';

/** Reads the persisted result linked from a completed checkout. */
export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  return <CheckoutResult orderId={(await searchParams).orderId} />;
}
