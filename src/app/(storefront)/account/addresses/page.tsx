import { prisma } from '@/lib/db';
import { PrismaAddressRepository } from '@/lib/repositories/prisma/address.prisma.repository';
import { AddressService } from '@/lib/services/address.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AddressManager } from '@/components/storefront/address-manager';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function CustomerAddressesPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/addresses');
  }

  const addressRepo = new PrismaAddressRepository(prisma);
  const addressService = new AddressService(addressRepo);

  const addresses = await addressService.listUserAddresses(user.id);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-neutral-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EAE7E1] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Kayıtlı Adreslerim</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Teslimat ve fatura adreslerinizi ekleyin veya güncelleyin.
          </p>
        </div>

        <Link
          href="/account"
          className="px-4 py-2 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
        >
          ← Hesabıma Dön
        </Link>
      </div>

      <AddressManager addresses={addresses} />
    </div>
  );
}
