'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { getActiveCartContext } from '../cart/cart-session';
import { checkoutFormSchema } from '../validations';
import { checkRateLimitAsync, RATE_LIMIT_UNAVAILABLE } from '../security/rate-limiter';
import { CheckoutInProgressError, CouponAlreadyUsedError, EmptyCartCheckoutError, InsufficientStockError, VariantNotFoundError } from '../errors';
import { createDemoCheckoutService } from '../services/payment/demo-checkout.server';
import { isDemoPaymentMode } from '../services/payment/payment-mode';
import { checkoutDocumentsAvailable } from '../services/storefront-content.server';

const CHECKOUT_ATTEMPT_LIMIT = 10;
const CHECKOUT_LIMIT_WINDOW_MS = 60_000;

export interface CheckoutActionResult {
  success: boolean;
  checkoutUrl?: string;
  orderId?: string;
  error?: string;
}

/** Opens or resumes a validated, explicitly approved demo checkout. */
export async function createCheckoutSessionAction(input: unknown): Promise<CheckoutActionResult> {
  if (!isDemoPaymentMode()) return { success: false, error: 'Demo ödeme şu anda kullanılamıyor.' };
  const parsed = checkoutFormSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Sipariş bilgilerini kontrol edin.' };
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return { success: false, error: 'Siparişinizi oluşturmak için giriş yapın.' };
    if (!(await checkoutDocumentsAvailable())) {
      return { success: false, error: 'Onay belgeleri şu anda açılamıyor. Lütfen daha sonra tekrar deneyin.' };
    }

    const limited = await checkRateLimitAsync(`checkout:${user.id}`, CHECKOUT_ATTEMPT_LIMIT, CHECKOUT_LIMIT_WINDOW_MS);
    if (!limited.success) return { success: false, error: limited.unavailable ? RATE_LIMIT_UNAVAILABLE : `${limited.reset} saniye sonra tekrar deneyin.` };

    const { cart } = await getActiveCartContext();
    if (cart.userId !== user.id) return { success: false, error: 'Sepetiniz bulunamadı.' };
    const orderId = await createDemoCheckoutService().start({ ...parsed.data, cartId: cart.id, userId: user.id });
    return { success: true, orderId, checkoutUrl: `/checkout/simulate?orderId=${encodeURIComponent(orderId)}` };
  } catch (error: unknown) {
    console.error('[Checkout] Could not open demo attempt', error instanceof Error ? error.name : 'Unknown error');
    if (error instanceof EmptyCartCheckoutError) return { success: false, error: 'Sepetiniz boş.' };
    if (error instanceof VariantNotFoundError) return { success: false, error: 'Sepetinizde artık satışta olmayan bir ürün var. Devam etmek için bu ürünü sepetten çıkarın.' };
    if (error instanceof InsufficientStockError) return { success: false, error: 'Bazı ürünlerin stoğu değişti. Sepetinizi kontrol edin.' };
    if (error instanceof CouponAlreadyUsedError) return { success: false, error: 'Bu kupon daha önce kullanılmış.' };
    if (error instanceof CheckoutInProgressError) return { success: false, error: error.message };
    return { success: false, error: 'Demo sipariş başlatılamadı. Sepetinizi ve kuponunuzu kontrol edin.' };
  }
}
