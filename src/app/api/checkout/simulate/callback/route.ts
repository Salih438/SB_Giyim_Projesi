import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createDemoCheckoutService } from '@/lib/services/payment/demo-checkout.server';
import { demoOutcomeSchema } from '@/lib/services/payment/demo-payment-result';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { getOrderByIdSchema } from '@/lib/validations/order.validation';

const MAX_CALLBACK_BODY_LENGTH = 10_000;
const callbackSchema = getOrderByIdSchema.extend({
  paymentId: z.string().startsWith('sim_').max(100).optional(),
  outcome: demoOutcomeSchema,
}).strict();

/** Applies the authenticated customer's simulation choice to their own order. */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isDemoPaymentMode()) return NextResponse.json({ error: 'Demo ödeme kullanılamıyor.' }, { status: 404 });
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Giriş yapmanız gerekiyor.' }, { status: 401 });

    if (Number(request.headers.get('content-length')) > MAX_CALLBACK_BODY_LENGTH) {
      return NextResponse.json({ error: 'İstek çok büyük.' }, { status: 413 });
    }
    const body = await request.text();
    if (body.length > MAX_CALLBACK_BODY_LENGTH) return NextResponse.json({ error: 'İstek çok büyük.' }, { status: 413 });
    const parsed = callbackSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return NextResponse.json({ error: 'Geçersiz ödeme seçimi.' }, { status: 400 });

    const result = await createDemoCheckoutService().applyOutcome({ ...parsed.data, userId: user.id });
    if (!result) return NextResponse.json({ error: 'Demo sipariş bulunamadı.' }, { status: 404 });
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('[Demo callback] Could not process result', error instanceof Error ? error.name : 'Unknown error');
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
    return NextResponse.json({ error: 'Ödeme sonucu kaydedilemedi.' }, { status: 500 });
  }
}
