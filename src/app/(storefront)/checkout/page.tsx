import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { CheckoutForm } from '@/components/storefront/checkout-form';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/checkout');
  }

  const { cartSummary } = await getActiveCartContext();

  if (!cartSummary.cart.items || cartSummary.cart.items.length === 0) {
    redirect('/cart');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Checkout Breadcrumb Header */}
      <div className="border-b border-zinc-800 pb-6 flex items-center justify-between">
        <div>
          <nav className="text-xs text-zinc-500 flex items-center gap-2 mb-2">
            <Link href="/" className="hover:text-zinc-300">
              Ana Sayfa
            </Link>
            <span>/</span>
            <Link href="/cart" className="hover:text-zinc-300">
              Sepetim
            </Link>
            <span>/</span>
            <span className="text-zinc-300 font-semibold">Güvenli Ödeme</span>
          </nav>
          <h1 className="text-3xl font-black text-zinc-100 tracking-tight">Siparişi Tamamla</h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/40 px-3 py-1.5 rounded-full border border-emerald-800/60">
          <span>🔒</span>
          <span className="font-medium">256-Bit SSL Korumalı</span>
        </div>
      </div>

      <CheckoutForm cartSummary={cartSummary} userEmail={user.email ?? ''} />
    </div>
  );
}
