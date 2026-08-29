'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface AccountNavRailProps {
  userRole?: 'CUSTOMER' | 'ADMIN';
  orderCount?: number;
  addressCount?: number;
}

export function AccountNavRail({ userRole, orderCount }: AccountNavRailProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    });
  };

  const navItems = [
    {
      label: 'Genel Bakış',
      href: '/account',
      icon: '👤',
      exact: true,
    },
    {
      label: 'Siparişlerim',
      href: '/account/orders',
      icon: '📦',
      badge: orderCount !== undefined && orderCount > 0 ? orderCount : undefined,
    },
    {
      label: 'Adreslerim',
      href: '/account/addresses',
      icon: '📍',
    },
    {
      label: 'Favorilerim',
      href: '/favorites',
      icon: '♡',
    },
    {
      label: 'Profil & Beden Tercihleri',
      href: '/account/profile',
      icon: '✨',
    },
    {
      label: 'Gizlilik & KVKK',
      href: '/account/privacy',
      icon: '🔒',
    },
  ];

  return (
    <>
      {/* Mobile Sticky Horizontal Segmented Tab Rail (< lg) */}
      <div className="lg:hidden w-full overflow-x-auto overscroll-x-contain scrollbar-none pb-2 -mx-4 px-4 border-b border-[#EAE7E1] mb-6 flex items-center gap-2 touch-pan-x">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 active:scale-95 ${
                isActive
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'bg-[#FBF9F6] text-neutral-700 hover:text-neutral-950 border border-[#EAE7E1]'
              }`}
            >

              <span>{item.icon}</span>
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono ${
                    isActive ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Desktop Persistent Left Sidebar (>= lg) */}
      <aside className="hidden lg:block w-64 flex-shrink-0 space-y-6">
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-4 space-y-1 shadow-xs">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            Hesap Yönetimi
          </div>

          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-neutral-950 text-white shadow-sm font-bold'
                    : 'text-neutral-700 hover:text-neutral-950 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isActive ? 'bg-white text-neutral-950' : 'bg-neutral-200 text-neutral-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {userRole === 'ADMIN' && (
            <div className="pt-3 mt-3 border-t border-[#EAE7E1]">
              <Link
                href="/admin"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-neutral-900 bg-amber-50/80 hover:bg-amber-100/80 transition-colors border border-amber-200"
              >
                <span>👑</span>
                <span>Yönetici Paneli</span>
              </Link>
            </div>
          )}

          <div className="pt-3 mt-3 border-t border-[#EAE7E1]">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isPending}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 text-left"
            >
              <span>🚪</span>
              <span>{isPending ? 'Çıkış yapılıyor...' : 'Oturumu Kapat'}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
