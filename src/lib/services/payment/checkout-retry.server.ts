import { prismaAdmin } from '../../db';
import { PrismaCouponRepository } from '../../repositories/prisma/coupon.prisma.repository';
import { shippingAddressSchema } from '../../validations/order.validation';
import { CouponService } from '../coupon.service';
import { readCustomerCheckoutOrder } from './checkout-order.server';

/** Recovers the signed-in customer's failed cart attempt and revalidates the current coupon. */
export async function readCheckoutRetry(orderId: unknown, cartId: string, subtotalAmount: number) {
  if (orderId == null) return null;
  const order = await readCustomerCheckoutOrder(orderId);
  if (order?.status !== 'CANCELLED' || order.checkoutCartId !== cartId || order.payment?.provider !== 'simulated') return null;
  const address = shippingAddressSchema.safeParse(order.shippingAddressSnapshot);
  const repository = new PrismaCouponRepository(prismaAdmin);
  const coupon = order.couponId ? await repository.getById(order.couponId) : null;
  const used = coupon && await repository.hasUserUsed(coupon.id, order.userId);
  const validation = coupon && !used
    ? await new CouponService(repository).validateAndCalculateDiscount({ code: coupon.code, subtotalAmount })
    : null;
  return {
    address: address.success ? address.data : null,
    deliveryMethod: order.shippingMethod === 'EXPRESS' ? 'express' as const : 'standard' as const,
    couponCode: coupon?.code ?? '',
    coupon: validation?.valid ? validation.coupon ?? null : null,
    discountAmount: validation?.valid ? validation.discountAmount : 0,
    couponError: order.couponId && !validation?.valid
      ? validation?.error ?? 'Önceki kupon artık kullanılamıyor.'
      : null,
  };
}
