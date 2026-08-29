import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { prisma } from '@/lib/db';
import { PrismaAddressRepository } from '@/lib/repositories/prisma/address.prisma.repository';
import { AddressService } from '@/lib/services/address.service';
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

  const addressRepo = new PrismaAddressRepository(prisma);
  const addressService = new AddressService(addressRepo);
  const savedAddresses = await addressService.listUserAddresses(user.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Checkout Breadcrumb Header */}
      <div className="border-b border-[#EAE7E1] pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <nav className="text-[11px] text-neutral-500 font-bold uppercase tracking-widest flex items-center gap-2 mb-2">
            <Link href="/" className="hover:text-neutral-950 transition-colors">
              Ana Sayfa
            </Link>
            <span>/</span>
            <Link href="/cart" className="hover:text-neutral-950 transition-colors">
              Sepetim
            </Link>
            <span>/</span>
            <span className="text-neutral-950">Güvenli Ödeme</span>
          </nav>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Siparişi Tamamla</h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-neutral-800 bg-[#FBF9F6] px-4 py-2 rounded-full border border-[#EAE7E1]">
          <span>🔒</span>
          <span className="font-semibold">256-Bit SSL Şifreleme</span>
        </div>
      </div>

      <CheckoutForm
        cartSummary={cartSummary}
        userEmail={user.email ?? ''}
        savedAddresses={savedAddresses}
      />
    </div>
  );
}
