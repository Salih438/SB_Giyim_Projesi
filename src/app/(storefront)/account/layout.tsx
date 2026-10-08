import { createSupabaseServerClient } from '@/lib/supabase/server';
import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaAddressRepository } from '@/lib/repositories/prisma/address.prisma.repository';
import { PrismaProfileRepository } from '@/lib/repositories/prisma/profile.prisma.repository';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AccountHeaderCard } from '@/components/storefront/account/account-header-card';
import { AccountNavRail } from '@/components/storefront/account/account-nav-rail';

export const dynamic = 'force-dynamic';

export default async function CustomerAccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account');
  }

  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const addressRepo = new PrismaAddressRepository(prismaAdmin);
  const profileRepo = new PrismaProfileRepository(prismaAdmin);

  const [orders, addresses, profile] = await Promise.all([
    orderRepo.listByUser(user.id),
    addressRepo.listByUser(user.id),
    profileRepo.getById(user.id),
  ]);

  const fullName = (user.user_metadata?.['full_name'] as string) || '';
  const userRole = profile?.role ?? 'CUSTOMER';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Breadcrumb Bar */}
      <div className="flex items-center gap-2 text-[11px] font-bold text-neutral-400 uppercase tracking-widest">
        <Link href="/" className="hover:text-neutral-950 transition-colors">
          Ana Sayfa
        </Link>
        <span>/</span>
        <span className="text-neutral-950">Müşteri Portalı</span>
      </div>

      {/* Luxury Customer Monogram Avatar & Header Card */}
      <AccountHeaderCard
        email={user.email ?? ''}
        fullName={fullName}
        role={userRole}
        createdAt={user.created_at}
        orderCount={orders.length}
        addressCount={addresses.length}
      />

      {/* Main Responsive 2-Column Shell */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Navigation Rail (Sticky Horizontal on Mobile, Persistent Left Sidebar on Desktop) */}
        <AccountNavRail
          userRole={userRole}
          orderCount={orders.length}
          addressCount={addresses.length}
        />

        {/* Dynamic Child Page Content */}
        <main className="flex-1 w-full min-w-0">{children}</main>
      </div>
    </div>
  );
}
