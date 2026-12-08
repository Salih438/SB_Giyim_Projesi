import { getAccountOrderCount, getAccountSummary, requireAccountUser } from '@/lib/services/customer-account.server';
import Link from 'next/link';
import { AccountPasswordForm } from '@/components/storefront/account-password-form';
import { CustomerOrdersView } from '@/components/storefront/account/customer-orders-view';

export const dynamic = 'force-dynamic';

export default async function CustomerAccountPage() {
  const user = await requireAccountUser('/account');
  const [{ recentOrders, defaultAddress }, orderCount] = await Promise.all([
    getAccountSummary(user.id),
    getAccountOrderCount(user.id),
  ]);

  return (
    <div className="space-y-8 text-neutral-900">
      {/* Quick Action Banner Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Default Delivery Address Summary */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-6 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              {defaultAddress && !defaultAddress.isDefault ? 'Son Teslimat Adresi' : 'Varsayılan Teslimat Adresi'}
            </span>
            <Link
              href="/account/addresses"
              className="text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
            >
              Yönet →
            </Link>
          </div>

          {defaultAddress ? (
            <div className="space-y-1 text-xs">
              <div className="font-bold text-neutral-950 flex items-center gap-2">
                <span>📍 {defaultAddress.title}</span>
                {defaultAddress.isDefault && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-neutral-950 text-white">
                    Varsayılan
                  </span>
                )}
              </div>
              <p className="text-neutral-700 font-medium">{defaultAddress.fullName} • {defaultAddress.phone}</p>
              <p className="text-neutral-500 line-clamp-2">{defaultAddress.fullAddress}</p>
              <p className="text-neutral-400 font-semibold">{defaultAddress.district} / {defaultAddress.city}</p>
            </div>
          ) : (
            <div className="text-xs text-neutral-500 py-2">
              Kayıtlı teslimat adresiniz bulunmuyor.{' '}
              <Link href="/account/addresses" className="font-bold text-neutral-950 underline">
                Yeni Adres Ekle
              </Link>
            </div>
          )}
        </div>

        {/* Fashion Sizing & VIP Club Summary */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-6 space-y-3 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Stil & Beden Profili
              </span>
              <Link
                href="/account/profile"
                className="text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
              >
                Düzenle →
              </Link>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              Kaydettiğiniz beden ölçüleri ({user.user_metadata?.['top_size'] || 'Üst: Belirtilmedi'} • {user.user_metadata?.['bottom_size'] ? `Alt: ${user.user_metadata['bottom_size']}` : 'Alt: Belirtilmedi'}), alışverişlerinizde size özel filtrelenir.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/favorites"
              className="inline-flex items-center gap-2 text-xs font-bold text-neutral-950 hover:underline"
            >
              <span>♡ Favori Listenizi Görüntüleyin</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between border-b border-stone-brand pb-3">
          <h2 className="font-serif text-xl font-bold text-neutral-950">Son Siparişlerim</h2>
          {orderCount > recentOrders.length && (
            <Link
              href="/account/orders"
              className="text-xs font-bold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
            >
              Tümünü Gör ({orderCount}) →
            </Link>
          )}
        </div>

        <CustomerOrdersView orders={recentOrders} />
      </div>

      {/* Security & Password */}
      <div className="pt-4 border-t border-stone-brand">
        <AccountPasswordForm />
      </div>
    </div>
  );
}
