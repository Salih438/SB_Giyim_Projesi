import { z } from 'zod';
import type { DemoPaymentScenario, OrderEntity, OrderStatus, PaymentFailureReason, PaymentStatus } from '../../repositories/interfaces/types';

export const demoOutcomeSchema = z.enum([
  'success', 'declined', 'insufficient_funds', 'three_d_secure', 'abandoned',
  'challenge_approved', 'challenge_rejected', 'challenge_timeout',
]);
export type DemoOutcome = z.infer<typeof demoOutcomeSchema>;

export interface DemoPaymentResult {
  orderId: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  scenario: DemoPaymentScenario | null;
  failureReason: PaymentFailureReason | null;
}

/** Returns the status fields safe to use in a customer's simulated checkout. */
export function getDemoPaymentResult(order: OrderEntity): DemoPaymentResult | null {
  const payment = order.payment;
  if (payment?.provider !== 'simulated') return null;
  return {
    orderId: order.id,
    orderStatus: order.status,
    paymentStatus: payment.status,
    scenario: payment.demoScenario ?? null,
    failureReason: payment.failureReason ?? null,
  };
}

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PENDING: 'Ödeme bekleniyor',
  REQUIRES_ACTION: '3D Secure onayı bekleniyor',
  SUCCEEDED: 'Ödeme başarılı',
  FAILED: 'Ödeme reddedildi',
  EXPIRED: 'Ödeme süresi doldu',
  REFUNDED: 'Ödeme iade edildi',
};

const failureLabels: Record<PaymentFailureReason, string> = {
  DECLINED: 'Ödeme reddedildi',
  INSUFFICIENT_FUNDS: 'Yetersiz bakiye',
  CHALLENGE_REJECTED: '3D Secure onayı reddedildi',
  CHALLENGE_TIMEOUT: '3D Secure süresi doldu',
  ABANDONED: 'Ödeme süresi doldu',
  CANCELLED: 'Ödeme iptal edildi',
};

/** Formats the stored payment status consistently across customer and admin screens. */
export function formatPaymentResult(payment: { status: PaymentStatus; failureReason?: PaymentFailureReason | null }): string {
  return payment.failureReason ? failureLabels[payment.failureReason] : paymentStatusLabels[payment.status];
}
