import { prismaAdmin } from '@/lib/db';
import { PrismaAddressRepository } from '@/lib/repositories/prisma/address.prisma.repository';
import { AddressService } from '@/lib/services/address.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AddressManager } from '@/components/storefront/address-manager';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CustomerAddressesPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/addresses');
  }

  const addressRepo = new PrismaAddressRepository(prismaAdmin);
  const addressService = new AddressService(addressRepo);

  const addresses = await addressService.listUserAddresses(user.id);

  return (
    <div className="space-y-6 text-neutral-900">
      <div>
        <h2 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
          Kayıtlı Adreslerim ({addresses.length})
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Teslimat ve fatura adreslerinizi ekleyin, düzenleyin veya varsayılan adresinizi belirleyin.
        </p>
      </div>

      <AddressManager addresses={addresses} />
    </div>
  );
}
