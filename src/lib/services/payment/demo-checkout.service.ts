import { CartNotFoundError, CheckoutInProgressError, InvalidOrderStatusTransitionError, OrderNotFoundError, UnauthorizedOrderAccessError } from '../../errors';
import type { DemoPaymentUpdate, DemoTransactionContext, IDemoCheckoutTransactionManager } from '../../repositories/interfaces/demo-checkout.repository.interface';
import type { OrderEntity, PaymentEntity, UserRole } from '../../repositories/interfaces/types';
import { startDemoCheckoutSchema, validate, type StartDemoCheckoutInput } from '../../validations';
import { EXPRESS_SHIPPING, releaseOrderReservations, reserveOrderFromCart, restoreOrderInventory } from '../order-reservations';
import type { PaymentProvider } from './PaymentProvider.interface';
import { getDemoPaymentResult, type DemoOutcome, type DemoPaymentResult } from './demo-payment-result';

const CHECKOUT_TTL_MS = 30 * 60 * 1000;
export const DEMO_CONSENT_VERSION = 'demo-v1';
const refundableStatuses = ['PROCESSING', 'SHIPPED', 'DELIVERED'] as const;
const pendingOutcomes: Partial<Record<DemoOutcome, DemoPaymentUpdate>> = {
  success: { status: 'SUCCEEDED', demoScenario: 'SUCCESS' },
  declined: { status: 'FAILED', demoScenario: 'DECLINED', failureReason: 'DECLINED' },
  insufficient_funds: { status: 'FAILED', demoScenario: 'INSUFFICIENT_FUNDS', failureReason: 'INSUFFICIENT_FUNDS' },
  three_d_secure: { status: 'REQUIRES_ACTION', demoScenario: 'THREE_D_SECURE' },
  abandoned: { demoScenario: 'ABANDONED' },
};
const challengeOutcomes: Partial<Record<DemoOutcome, DemoPaymentUpdate>> = {
  challenge_approved: { status: 'SUCCEEDED' },
  challenge_rejected: { status: 'FAILED', failureReason: 'CHALLENGE_REJECTED' },
  challenge_timeout: { status: 'EXPIRED', failureReason: 'CHALLENGE_TIMEOUT' },
};

function isOpen(payment: PaymentEntity): boolean {
  return payment.status === 'PENDING' || payment.status === 'REQUIRES_ACTION';
}

function isExpired(order: OrderEntity, now: Date): boolean {
  const expiresAt = order.payment?.expiresAt?.getTime() ?? (order.createdAt.getTime() + CHECKOUT_TTL_MS);
  return expiresAt <= now.getTime();
}

function expirationResult(payment: PaymentEntity): DemoPaymentUpdate {
  return {
    status: 'EXPIRED',
    failureReason: payment.status === 'REQUIRES_ACTION' ? 'CHALLENGE_TIMEOUT' : 'ABANDONED',
  };
}

/** Coordinates simulated payments, reservation release, and deterministic retries. */
export class DemoCheckoutService {
  constructor(
    private readonly transactions: IDemoCheckoutTransactionManager,
    private readonly paymentProvider: Pick<PaymentProvider, 'createPaymentIntent' | 'refund'>,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Opens or resumes the one active checkout for the signed-in user's cart. */
  async start(input: StartDemoCheckoutInput): Promise<string> {
    const checkout = validate(startDemoCheckoutSchema, input);
    const { cartId, userId, checkoutKey } = checkout;
    return this.transactions.runDemo(async (context) => {
      if (!(await context.demoCheckout.lockCart(cartId, userId))) throw new CartNotFoundError(cartId);
      const prior = await context.demoCheckout.findAttempt(userId, checkoutKey);
      if (prior) return prior;
      if (await context.demoCheckout.findPending(cartId, userId)) throw new CheckoutInProgressError();
      return this.createAttempt(context, checkout);
    });
  }

  private async createAttempt(context: DemoTransactionContext, input: StartDemoCheckoutInput): Promise<string> {
    const now = this.clock();
    const express = input.deliveryMethod === 'express';
    const order = await reserveOrderFromCart(context, {
      cartId: input.cartId, userId: input.userId, shippingAddress: input.shippingAddress,
      couponCode: input.couponCode, shippingAmount: express ? EXPRESS_SHIPPING : undefined,
    }, {
      checkoutCartId: input.cartId, checkoutKey: input.checkoutKey, checkoutAcceptedAt: now,
      checkoutConsentVersion: DEMO_CONSENT_VERSION, shippingMethod: express ? 'EXPRESS' : 'STANDARD',
    });
    const intent = await this.paymentProvider.createPaymentIntent(order.id, order.totalAmount);
    await context.demoCheckout.createPayment({
      orderId: order.id, paymentIntentId: intent.paymentId, amount: order.totalAmount,
      expiresAt: new Date(now.getTime() + CHECKOUT_TTL_MS),
    });
    return order.id;
  }

  /** Applies a customer's choice and returns the stored result for both new and repeated requests. */
  async applyOutcome(input: { orderId: string; userId: string; outcome: DemoOutcome; paymentId?: string }): Promise<DemoPaymentResult | null> {
    return this.transactions.runDemo(async (context) => {
      const order = await this.findLockedOrder(context, input.orderId, input.userId);
      if (!order?.payment || order.payment.provider !== 'simulated') return null;
      if (input.paymentId && input.paymentId !== order.payment.paymentIntentId) return null;
      if (order.status !== 'PENDING') return getDemoPaymentResult(order);
      const update = this.selectOutcome(order, order.payment, input.outcome);
      if (!update) return getDemoPaymentResult(order);
      const updated = await this.applyPendingUpdate(context, order, update);
      return getDemoPaymentResult(updated);
    });
  }

  private selectOutcome(order: OrderEntity, payment: PaymentEntity, outcome: DemoOutcome): DemoPaymentUpdate | undefined {
    if (!isOpen(payment)) return;
    if (isExpired(order, this.clock())) return expirationResult(payment);
    if (payment.demoScenario === 'ABANDONED') return;
    return (payment.status === 'REQUIRES_ACTION' ? challengeOutcomes : pendingOutcomes)[outcome];
  }

  /** Returns a bounded batch of open simulated payments eligible for expiry. */
  async findExpired(exclude?: string[]): Promise<string[]> {
    const now = this.clock();
    return this.transactions.runDemo(({ demoCheckout }) =>
      demoCheckout.findExpired(now, new Date(now.getTime() - CHECKOUT_TTL_MS), exclude));
  }

  /** Expires a pending attempt and returns whether this call released the reservation. */
  async expire(orderId: string): Promise<boolean> {
    return this.transactions.runDemo(async (context) => {
      const order = await this.findLockedOrder(context, orderId);
      if (!order || order.status !== 'PENDING' || order.payment?.provider !== 'simulated'
        || !isOpen(order.payment) || !isExpired(order, this.clock())) return false;
      const updated = await this.applyPendingUpdate(context, order, expirationResult(order.payment));
      return updated.status === 'CANCELLED';
    });
  }

  /** Cancels an unpaid checkout without turning a concurrent success into a refund. */
  async cancelPending(orderId: string, role: UserRole): Promise<OrderEntity> {
    if (role !== 'ADMIN') throw new UnauthorizedOrderAccessError(orderId);
    return this.transactions.runDemo(async (context) => {
      const order = await this.findLockedOrder(context, orderId);
      if (!order || order.payment?.provider !== 'simulated') throw new OrderNotFoundError(orderId);
      return this.cancelUnpaid(context, order, order.payment);
    });
  }

  /** Records a full, simulated admin refund exactly once for a paid demo order. */
  async refund(orderId: string, role: UserRole): Promise<OrderEntity> {
    if (role !== 'ADMIN') throw new UnauthorizedOrderAccessError(orderId);
    return this.transactions.runDemo(async (context) => {
      const order = await this.findLockedOrder(context, orderId);
      if (!order || order.payment?.provider !== 'simulated') throw new OrderNotFoundError(orderId);
      if (order.status === 'REFUNDED') return order;
      return this.refundPaidOrder(context, order, order.payment);
    });
  }

  private async cancelUnpaid(context: DemoTransactionContext, order: OrderEntity, payment: PaymentEntity) {
    if (order.status === 'CANCELLED') return order;
    if (order.status !== 'PENDING' || !isOpen(payment)) {
      throw new InvalidOrderStatusTransitionError(order.status, 'CANCELLED');
    }
    const update: DemoPaymentUpdate = isExpired(order, this.clock())
      ? expirationResult(payment)
      : { status: 'FAILED', failureReason: 'CANCELLED' };
    return this.applyPendingUpdate(context, order, update);
  }

  private async refundPaidOrder(context: DemoTransactionContext, order: OrderEntity, payment: PaymentEntity) {
    if (payment.status !== 'SUCCEEDED' || !payment.paymentIntentId) {
      throw new InvalidOrderStatusTransitionError(order.status, 'REFUNDED');
    }
    const updated = await context.orders.transitionStatus(order.id, [...refundableStatuses], 'REFUNDED');
    if (!updated) throw new InvalidOrderStatusTransitionError(order.status, 'REFUNDED');
    const { refundId } = await this.paymentProvider.refund(payment.paymentIntentId, payment.amount);
    await restoreOrderInventory(context, order);
    updated.payment = await context.demoCheckout.updatePayment(payment.id, {
      status: 'REFUNDED', refundId, refundedAmount: payment.amount,
    });
    return updated;
  }

  private async applyPendingUpdate(context: DemoTransactionContext, order: OrderEntity, update: DemoPaymentUpdate) {
    const next = update.status === 'SUCCEEDED' ? 'PROCESSING'
      : update.status === 'FAILED' || update.status === 'EXPIRED' ? 'CANCELLED' : null;
    const updated = next ? await context.orders.transitionStatus(order.id, 'PENDING', next) : order;
    if (!updated) return order;
    if (next === 'CANCELLED') await releaseOrderReservations(context, order);
    if (next === 'PROCESSING' && order.checkoutCartId) {
      await context.demoCheckout.consumeCartItems(order.checkoutCartId, order.items ?? []);
    }
    if (order.payment) updated.payment = await context.demoCheckout.updatePayment(order.payment.id, update);
    return updated;
  }

  private async findLockedOrder(context: DemoTransactionContext, orderId: string, userId?: string) {
    if (!(await context.demoCheckout.lockOrder(orderId, userId))) return null;
    const order = await context.orders.getById(orderId);
    return order && (!userId || order.userId === userId) ? order : null;
  }
}
