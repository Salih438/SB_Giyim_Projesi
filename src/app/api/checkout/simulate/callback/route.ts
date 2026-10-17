import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prismaAdmin } from '@/lib/db';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const callbackSchema = z.object({
  orderId: z.string().min(1).max(100),
  paymentId: z.string().startsWith('sim_').max(100),
  outcome: z.enum(['success', 'insufficient_funds']),
}).strict();

/** Applies a simulated gateway result once, restoring reservations on decline. */
export async function POST(request: Request): Promise<NextResponse> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > 10_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  const rawBody = await request.text();
  if (rawBody.length > 10_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(rawBody); } catch { body = null; }
  const parsed = callbackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payment result' }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { orderId, paymentId, outcome } = parsed.data;
  try {
    const result = await prismaAdmin.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { orderId }, include: { order: { include: { items: true } } } });
      if (!payment || payment.order.userId !== user.id || payment.provider !== 'simulated' || payment.paymentIntentId !== paymentId) return null;
      if (payment.status !== 'PENDING' || payment.order.status !== 'PENDING') return { status: payment.status };
      const nextOrderStatus = outcome === 'success' ? 'PROCESSING' : 'CANCELLED';
      const claimed = await tx.order.updateMany({ where: { id: orderId, userId: user.id, status: 'PENDING' }, data: { status: nextOrderStatus } });
      if (claimed.count !== 1) {
        const current = await tx.payment.findUnique({ where: { orderId }, select: { status: true } });
        return { status: current?.status ?? 'UNKNOWN' };
      }
      if (outcome === 'success') {
        const updated = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'SUCCEEDED' } });
        if (updated.count !== 1) throw new Error('Payment state changed during confirmation');
        return { status: 'SUCCEEDED' };
      }
      const updated = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED' } });
      if (updated.count !== 1) throw new Error('Payment state changed during failure handling');
      for (const item of [...payment.order.items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
        await tx.inventory.update({ where: { variantId: item.variantId }, data: { quantity: { increment: item.quantity } } });
      }
      if (payment.order.couponId) {
        const released = await tx.couponUsage.deleteMany({ where: { couponId: payment.order.couponId, userId: payment.order.userId, orderId } });
        if (released.count > 0) await tx.coupon.updateMany({ where: { id: payment.order.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
      }
      return { status: 'FAILED' };
    });
    if (!result) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Simulated payment callback failed', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Payment result could not be applied' }, { status: 500 });
  }
}
