import type { DemoPaymentUpdate, IDemoCheckoutRepository } from '../interfaces/demo-checkout.repository.interface';
import { DEMO_EXPIRATION_BATCH_SIZE } from '../interfaces/demo-checkout.repository.interface';
import type { OrderItemEntity } from '../interfaces/types';
import { BasePrismaRepository } from './base.prisma.repository';

/** Stores simulated payment attempts and locks their owning records for state transitions. */
export class PrismaDemoCheckoutRepository extends BasePrismaRepository implements IDemoCheckoutRepository {
  async lockCart(cartId: string, userId: string): Promise<boolean> {
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM public.carts WHERE id = ${cartId} AND user_id = ${userId}::uuid FOR NO KEY UPDATE
    `;
    return rows.length === 1;
  }

  async lockOrder(orderId: string, userId?: string): Promise<boolean> {
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM public.orders WHERE id = ${orderId}
        AND (${userId ?? null}::uuid IS NULL OR user_id = ${userId ?? null}::uuid) FOR UPDATE
    `;
    return rows.length === 1;
  }

  async findAttempt(userId: string, checkoutKey: string): Promise<string | null> {
    const order = await this.db.order.findUnique({
      where: { userId_checkoutKey: { userId, checkoutKey } },
      select: { id: true },
    });
    return order?.id ?? null;
  }

  async findPending(cartId: string, userId: string): Promise<string | null> {
    const order = await this.db.order.findFirst({
      where: { checkoutCartId: cartId, userId, status: 'PENDING' },
      select: { id: true },
    });
    return order?.id ?? null;
  }

  async createPayment(data: { orderId: string; paymentIntentId: string; amount: number; expiresAt: Date }): Promise<void> {
    await this.db.payment.create({ data: { ...data, provider: 'simulated', status: 'PENDING' } });
  }

  async updatePayment(paymentId: string, update: DemoPaymentUpdate) {
    return this.db.payment.update({ where: { id: paymentId }, data: update });
  }

  async consumeCartItems(cartId: string, items: OrderItemEntity[]): Promise<void> {
    for (const item of [...items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
      const [line] = await this.db.$queryRaw<{ id: string; quantity: number }[]>`
        SELECT id, quantity FROM public.cart_items
        WHERE cart_id = ${cartId} AND variant_id = ${item.variantId} FOR UPDATE
      `;
      if (!line) continue;
      const remaining = line.quantity - item.quantity;
      if (remaining > 0) {
        await this.db.cartItem.update({ where: { id: line.id }, data: { quantity: remaining } });
      } else {
        await this.db.cartItem.delete({ where: { id: line.id } });
      }
    }
  }

  async findExpired(now: Date, legacyCutoff: Date, exclude: string[] = []): Promise<string[]> {
    const rows = await this.db.order.findMany({
      where: {
        id: { notIn: exclude },
        status: 'PENDING',
        payment: { is: { provider: 'simulated', status: { in: ['PENDING', 'REQUIRES_ACTION'] } } },
        OR: [
          { payment: { is: { expiresAt: { lte: now } } } },
          {
            createdAt: { lte: legacyCutoff },
            payment: { is: { expiresAt: null } },
          },
        ],
      },
      select: { id: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: DEMO_EXPIRATION_BATCH_SIZE,
    });
    return rows.map(({ id }) => id);
  }
}
