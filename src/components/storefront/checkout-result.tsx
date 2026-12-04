import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readCustomerCheckoutOrder } from '@/lib/services/payment/checkout-order.server';
import { formatPaymentResult } from '@/lib/services/payment/demo-payment-result';

/** Displays a stored payment outcome without applying any order transitions. */
export async function CheckoutResult({ orderId }: { orderId: unknown }) {
  const order = await readCustomerCheckoutOrder(orderId);
  if (!order) notFound();

  const payment = order.payment;
  const pending = order.status === 'PENDING';
  const demo = payment?.provider === 'simulated';
  const heading = payment ? formatPaymentResult(payment) : 'Sipariş durumu';
  return (
    <section className="mx-auto max-w-xl space-y-5 px-4 py-12">
      <h1 className="text-2xl font-semibold">{heading}</h1>
      {demo && <p>Demo siparişi. Kart bilgisi alınmaz ve ücret çekilmez.</p>}
      <div className="flex flex-wrap gap-4">
        <Link className="font-semibold underline" href="/account/orders">Siparişlerime git</Link>
        {demo && pending && (
          <Link className="font-semibold underline" href={`/checkout/simulate?orderId=${encodeURIComponent(order.id)}`}>
            Demo ödemeye dön
          </Link>
        )}
        {order.status === 'CANCELLED' && <Link className="font-semibold underline" href="/checkout">Yeniden dene</Link>}
      </div>
    </section>
  );
}
