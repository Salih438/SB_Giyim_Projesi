import type { OrderEntity } from '../../repositories/interfaces/types';
import { formatPaymentResult } from './demo-payment-result';

const lira = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });

/** Formats persisted order amounts and labels, including orders before shipping snapshots. */
export function describeOrderDetail(order: OrderEntity) {
  const payment = order.payment;
  const provider = payment?.provider === 'simulated' ? 'Demo' : payment?.provider === 'stripe' ? 'Stripe' : payment?.provider;
  const paymentLabel = payment
    ? [provider, formatPaymentResult(payment)].filter(Boolean).join(' · ')
    : 'Ödeme kaydı yok';
  const shippingMethod = order.shippingMethod === 'EXPRESS' ? 'Ekspres'
    : order.shippingMethod === 'STANDARD' ? 'Standart' : 'Yöntem kaydedilmemiş';
  const shippingAmount = order.shippingAmount == null ? 'Bedel kaydedilmemiş'
    : order.shippingAmount === 0 ? 'Ücretsiz' : lira.format(order.shippingAmount / 100);
  const subtotal = order.items?.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) ?? 0;
  return {
    paymentLabel,
    shippingLabel: `${shippingMethod} · ${shippingAmount}`,
    subtotal: lira.format(subtotal / 100),
    discount: lira.format(-order.discountAmount / 100),
    total: lira.format(order.totalAmount / 100),
  };
}
