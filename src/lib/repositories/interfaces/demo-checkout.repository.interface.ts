import type { ITransactionContext } from './transaction.interface';
export const DEMO_EXPIRATION_BATCH_SIZE = 50;
import type { DemoPaymentScenario, OrderItemEntity, PaymentEntity, PaymentFailureReason, PaymentStatus } from './types';

export interface DemoPaymentUpdate {
  status?: PaymentStatus;
  demoScenario?: DemoPaymentScenario;
  failureReason?: PaymentFailureReason;
  refundId?: string;
  refundedAmount?: number;
}

/** Provides persistence and serialization for checkout attempts in a database transaction. */
export interface IDemoCheckoutRepository {
  lockCart(cartId: string, userId: string): Promise<boolean>;
  lockOrder(orderId: string, userId?: string): Promise<boolean>;
  findAttempt(userId: string, checkoutKey: string): Promise<string | null>;
  findPending(cartId: string, userId: string): Promise<string | null>;
  createPayment(data: { orderId: string; paymentIntentId: string; amount: number; expiresAt: Date }): Promise<void>;
  updatePayment(paymentId: string, update: DemoPaymentUpdate): Promise<PaymentEntity>;
  consumeCartItems(cartId: string, items: OrderItemEntity[]): Promise<void>;
  findExpired(now: Date, legacyCutoff: Date, exclude?: string[]): Promise<string[]>;
}

export type DemoTransactionContext = ITransactionContext & { demoCheckout: IDemoCheckoutRepository };

/** Runs demo checkout work in the same transaction as inventory and order writes. */
export interface IDemoCheckoutTransactionManager {
  runDemo<T>(work: (context: DemoTransactionContext) => Promise<T>): Promise<T>;
}
