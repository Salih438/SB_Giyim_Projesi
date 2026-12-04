import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { prismaAdmin } from '@/lib/db';
import { PrismaAddressRepository } from '@/lib/repositories/prisma/address.prisma.repository';
import { AddressService } from '@/lib/services/address.service';
import { CheckoutForm } from '@/components/storefront/checkout-form';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { LockIcon } from '@/components/ui/icons';
import { checkoutDocumentsAvailable } from '@/lib/services/storefront-content.server';
import { readCheckoutRetry } from '@/lib/services/payment/checkout-retry.server';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ retry?: string }> }) {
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

  const addressRepo = new PrismaAddressRepository(prismaAdmin);
  const addressService = new AddressService(addressRepo);
  const { retry } = await searchParams;
  const [savedAddresses, documentsAvailable, retryDraft] = await Promise.all([
    addressService.listUserAddresses(user.id),
    checkoutDocumentsAvailable(),
    readCheckoutRetry(retry, cartSummary.cart.id, cartSummary.subtotal),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Checkout Breadcrumb Header */}
      <div className="border-b border-stone-brand pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <nav aria-label="breadcrumb" className="text-[11px] text-neutral-500 font-bold uppercase tracking-widest mb-2">
            <ol className="flex items-center gap-2">
              <li className="inline-flex items-center">
                <Link href="/" className="hover:text-neutral-950 transition-colors">
                  Ana Sayfa
                </Link>
              </li>
              <li aria-hidden="true" className="select-none text-neutral-300">/</li>
              <li className="inline-flex items-center">
                <Link href="/cart" className="hover:text-neutral-950 transition-colors">
                  Sepetim
                </Link>
              </li>
              <li aria-hidden="true" className="select-none text-neutral-300">/</li>
              <li className="inline-flex items-center" aria-current="page">
                <span className="text-neutral-950">Demo Ödeme</span>
              </li>
            </ol>
          </nav>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Siparişi Tamamla</h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-neutral-800 bg-cream px-4 py-2 rounded-full border border-stone-brand">
          <LockIcon className="w-3.5 h-3.5 text-neutral-800" />
          <span className="font-semibold">Demo · Kart bilgisi alınmaz</span>
        </div>
      </div>

      <CheckoutForm
        key={retryDraft ? retry : undefined}
        cartSummary={cartSummary}
        userEmail={user.email ?? ''}
        savedAddresses={savedAddresses}
        documentsAvailable={documentsAvailable}
        retryDraft={retryDraft}
      />
    </div>
  );
}
