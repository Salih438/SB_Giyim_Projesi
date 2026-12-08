import { getAccountAddressCount, getAccountOrderCount, getStorefrontProfile, requireAccountUser } from '@/lib/services/customer-account.server';
import Link from 'next/link';
import { AccountHeaderCard } from '@/components/storefront/account/account-header-card';
import { AccountNavRail } from '@/components/storefront/account/account-nav-rail';

export const dynamic = 'force-dynamic';

export default async function CustomerAccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAccountUser('/account');
  const [orderCount, addressCount, profile] = await Promise.all([
    getAccountOrderCount(user.id),
    getAccountAddressCount(user.id),
    getStorefrontProfile(user.id),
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
        orderCount={orderCount}
        addressCount={addressCount}
      />

      {/* Main Responsive 2-Column Shell */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Navigation Rail (Sticky Horizontal on Mobile, Persistent Left Sidebar on Desktop) */}
        <AccountNavRail
          userRole={userRole}
          orderCount={orderCount}
          addressCount={addressCount}
        />

        {/* Dynamic Child Page Content */}
        <section aria-label="Hesap içeriği" className="flex-1 w-full min-w-0">{children}</section>
      </div>
    </div>
  );
}
