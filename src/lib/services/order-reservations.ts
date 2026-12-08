import type { CheckoutSnapshot } from '../repositories/interfaces/order.repository.interface';
import type { ITransactionContext } from '../repositories/interfaces/transaction.interface';
import type { CartItemEntity, OrderEntity, OrderItemEntity } from '../repositories/interfaces/types';
import type { CreateOrderFromCartInput } from '../validations';
import {
  CartNotFoundError, CouponAlreadyUsedError, CouponExpiredError, CouponInactiveError,
  CouponMinAmountNotMetError, CouponNotFoundError, EmptyCartCheckoutError, VariantNotFoundError,
} from '../errors';

const FREE_SHIPPING_THRESHOLD = 50_000;
const STANDARD_SHIPPING = 3_990;
export const EXPRESS_SHIPPING = 5_990;

async function reserveItems(context: ITransactionContext, items: CartItemEntity[]) {
  const snapshots: Pick<OrderItemEntity, 'variantId' | 'quantity' | 'unitPrice'>[] = [];
  for (const item of [...items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
    const variant = item.variant?.product ? item.variant : await context.variants.getById(item.variantId);
    const product = variant?.product;
    if (!product || product.deletedAt || variant?.deletedAt) throw new VariantNotFoundError(item.variantId);
    await context.inventory.decrement(item.variantId, item.quantity, true);
    snapshots.push({ variantId: item.variantId, quantity: item.quantity, unitPrice: product.basePrice });
  }
  return snapshots;
}

async function reserveCoupon(context: ITransactionContext, input: CreateOrderFromCartInput, subtotal: number) {
  if (!input.couponCode) return { couponId: null, discount: 0 };
  const coupon = await context.coupons.findByCode(input.couponCode);
  if (!coupon) throw new CouponNotFoundError(input.couponCode);
  if (!coupon.isActive) throw new CouponInactiveError(coupon.code);
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new CouponExpiredError(coupon.code);
  if (subtotal < coupon.minOrderAmount) {
    throw new CouponMinAmountNotMetError(coupon.code, coupon.minOrderAmount, subtotal);
  }
  if (await context.coupons.hasUserUsed(coupon.id, input.userId)) throw new CouponAlreadyUsedError(coupon.code);

  const amount = coupon.discountType === 'PERCENTAGE'
    ? Math.round(subtotal * coupon.discountValue / 100)
    : coupon.discountValue;
  await context.coupons.incrementUsage(coupon.id);
  return { couponId: coupon.id, discount: Math.max(0, Math.min(amount, subtotal)) };
}

/** Reserves merchandise and promotions and freezes the order amounts within the caller's transaction. */
export async function reserveOrderFromCart(
  context: ITransactionContext,
  input: CreateOrderFromCartInput,
  checkout?: Omit<CheckoutSnapshot, 'shippingAmount'>,
): Promise<OrderEntity> {
  const cart = await context.carts.getById(input.cartId);
  if (!cart || cart.userId !== input.userId) throw new CartNotFoundError(input.cartId);
  if (!cart.items?.length) throw new EmptyCartCheckoutError();

  const items = await reserveItems(context, cart.items);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const { couponId, discount } = await reserveCoupon(context, input, subtotal);
  const discountedSubtotal = subtotal - discount;
  const shippingAmount = input.shippingAmount ?? (discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING);
  const order = await context.orders.create({
    userId: input.userId,
    totalAmount: discountedSubtotal + shippingAmount,
    discountAmount: discount,
    couponId,
    shippingAddressSnapshot: input.shippingAddress ?? null,
    status: 'PENDING',
    checkout: checkout && { ...checkout, shippingAmount },
    items,
  });
  if (couponId) await context.coupons.recordUsage(couponId, input.userId, order.id);
  return order;
}

/** Restores stock in a consistent locking order after a successful state transition. */
export async function restoreOrderInventory(context: ITransactionContext, order: OrderEntity): Promise<void> {
  for (const item of [...(order.items ?? [])].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
    await context.inventory.increment(item.variantId, item.quantity);
  }
}

/** Releases unpaid stock and coupon reservations after the order has been claimed for cancellation. */
export async function releaseOrderReservations(context: ITransactionContext, order: OrderEntity): Promise<void> {
  await restoreOrderInventory(context, order);
  if (!order.couponId) return;
  const deleted = await context.coupons.deleteUsage(order.couponId, order.userId, order.id);
  if (deleted) await context.coupons.decrementUsage(order.couponId);
}
