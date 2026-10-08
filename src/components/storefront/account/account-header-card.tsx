'use client';

import { useWishlist } from '@/lib/hooks/use-wishlist';

interface AccountHeaderCardProps {
  email: string;
  fullName?: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt?: string | Date;
  orderCount: number;
  addressCount: number;
}

export function AccountHeaderCard({
  email,
  fullName,
  role,
  createdAt,
  orderCount,
  addressCount,
}: AccountHeaderCardProps) {
  const { wishlistCount } = useWishlist();

  const displayName = fullName?.trim() || email.split('@')[0] || 'Değerli Müşterimiz';
  
  // Extract initials (e.g., "Salih Bey" -> "SB")
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || 'SB';

  const memberSince = createdAt
    ? new Date(createdAt).toLocaleDateString('tr-TR', {
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        {/* Avatar & Identity */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-neutral-950 text-white font-serif font-bold text-xl sm:text-2xl flex items-center justify-center shadow-sm flex-shrink-0">
            {initials}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-950 tracking-tight">
                {displayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-900 text-white shadow-xs">
                {role === 'ADMIN' ? '👑 Yönetici' : '✦ VIP Üye'}
              </span>
            </div>

            <p className="text-xs text-neutral-500 font-mono">{email}</p>
            {memberSince && (
              <p className="text-[11px] text-neutral-400">Üyelik: {memberSince}</p>
            )}
          </div>
        </div>

        {/* Quick Metric Pills */}
        <div className="grid grid-cols-3 gap-3 sm:flex sm:items-center">
          <div className="bg-white border border-stone-brand rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">
              Siparişler
            </span>
            <span className="font-mono text-base font-bold text-neutral-950">{orderCount}</span>
          </div>

          <div className="bg-white border border-stone-brand rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">
              Adresler
            </span>
            <span className="font-mono text-base font-bold text-neutral-950">{addressCount}</span>
          </div>

          <div className="bg-white border border-stone-brand rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">
              Favoriler
            </span>
            <span className="font-mono text-base font-bold text-neutral-950">{wishlistCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
